"""GDB Python extension, loaded only inside a non-root job."""
import gdb
import json
import os

def command(text):
    return gdb.execute(text, from_tty=False, to_string=True)


def value(v, depth=0):
    t = v.type.strip_typedefs()
    if t.code == gdb.TYPE_CODE_ARRAY and depth < 2:
        a,b=t.range()
        if b-a<24:
            return [value(v[i], depth+1) for i in range(a,b+1)]
    if t.code == gdb.TYPE_CODE_PTR:
        return hex(int(v))
    if t.code in (gdb.TYPE_CODE_INT, gdb.TYPE_CODE_BOOL):
        n=int(v)
        return n if abs(n)<2**53 else str(n)
    return v.format_string(raw=True, max_elements=10)[:120]


def sample(f):
    locals_={}
    try:
        block=f.block()
        while block and not block.is_static and not block.is_global:
            for symbol in block:
                if (symbol.is_argument or symbol.is_variable) and symbol.name not in locals_ and len(locals_)<24:
                    try:
                        locals_[symbol.name]=value(f.read_var(symbol))
                        addr=f.read_var(symbol).address
                        if addr is not None:
                            locals_["&"+symbol.name]=hex(int(addr))
                    except (RuntimeError,gdb.error,ValueError,TypeError):
                        locals_[symbol.name]="<unavailable>"
            block=block.superblock
    except (RuntimeError,gdb.error):
        pass
    return [f.name() or "?", locals_]


def run():
    line=1
    last=0
    count=0
    def emit(frames,kind,msg):
        nonlocal last,count
        with open("tape","rb") as out:
            out.seek(last)
            delta=out.read(8193)
            last += len(delta)
        if last>8192:
            raise RuntimeError("Output limit reached")
        data=json.dumps([line,frames,delta.decode(errors="replace"),kind,msg])
        count+=len(data)
        if count>450000:
            raise RuntimeError("Native trace too large")
        # Protocol uses a dedicated file, separated from debugger diagnostics.
        with open("observations","a") as fd:
            print(data,file=fd)
    command("set pagination off")
    command("set confirm off")
    command("set print elements 24")
    command("set disable-randomization off")
    command("set startup-with-shell on")
    command("set exec-wrapper /usr/bin/stdbuf -o0")
    command("start < input > tape 2> diagnostics")
    sal=gdb.newest_frame().find_sal()
    if not sal.symtab:
        raise RuntimeError("No main source table")
    path=sal.symtab.fullname()
    points={entry.pc for entry in sal.symtab.linetable() if entry.line>0}
    if len(points)>1500:
        raise RuntimeError("Too many line locations")
    for pc in points:
        gdb.Breakpoint("*"+hex(pc), internal=True)
    exits=[]
    signals=[]
    gdb.events.exited.connect(lambda e: exits.append(getattr(e,"exit_code",None)))
    gdb.events.stop.connect(lambda e: signals.append(e.stop_signal) if isinstance(e,gdb.SignalEvent) else None)
    partial=False
    for _ in range(480):
        if signals or exits:
            break
        frame=gdb.newest_frame()
        frames=[]
        while frame and len(frames)<24:
            where=frame.find_sal()
            if where.symtab and where.symtab.fullname()==path:
                if not frames:
                    line=where.line
                frames.insert(0,sample(frame))
            frame=frame.older()
        if frames:
            emit(frames,"line","Before this instruction. Raw locals can include uninitialized storage.")
        if count>330000 or _==479:
            partial=True
            for bp in gdb.breakpoints() or []:
                bp.enabled=False
        command("continue")
        if partial:
            break
    if signals:
        emit([],"error","Native signal "+signals[-1])
    elif not exits:
        emit([],"error","Native trace limit reached")
    elif exits[-1]!=0:
        emit([],"error","Program exited with status "+str(exits[-1]))
    else:
        emit([],"end","Partial trace · remaining output collected at exit" if partial else "Program finished")


try:
    run()
except Exception as exc:
    with open("observations","a") as fd:
        print(json.dumps([1,[],"","error","GDB unavailable or failed: "+str(exc)[:300]]),file=fd)
