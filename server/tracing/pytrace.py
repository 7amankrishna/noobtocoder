"""CPython observer. Only loaded inside an isolated job or CPython WASI."""
import ast
import io
import json
import sys
import traceback
import types

stream = sys.stdout
output = io.StringIO()
last = count = size = serial = 0
frames_seen = {}
active = {}
last_lines = {}
loops = {}
origins = {}
branches = {}
profile_calls = {}
heap_args = {}
partial = False


def brief(v, level=0, path=()):
    t = type(v)
    if t in (str, int, bool, float, type(None)):
        if t is str:
            return v[:160]
        if t is float or (t is int and abs(v)>2**53-1):
            return str(v)[:80]
        return v
    if id(v) in path:
        return "<cycle>"
    path = path+(id(v),)
    if t in (tuple, list) and level<3 and len(v)<=32:
        return [brief(x, level+1, path) for x in v]
    if t is dict and level<2 and len(v)<=16:
        return {str(brief(k, 2))[:60]:brief(x,level+1,path) for k,x in v.items()}
    if t is set and len(v)<=16 and level<2:
        return [brief(x,level+1,path) for x in v]
    if t in (dict,set,list,tuple):
        return f"<{t.__name__}, {len(v)} entries>"
    return f"<{t.__name__}>"


def emit(kind,line,frames,message,meta=None):
    global count, size, partial, last
    text=output.getvalue()
    if len(text)>16384:
        raise RuntimeError("Output limit exceeded")
    delta=text[last:]
    data=json.dumps([line,frames,delta,kind,message,meta or {}],ensure_ascii=True,allow_nan=False)
    if (count>=480 or size+len(data)>320000) and kind not in ("error","end"):
        partial=True
        sys.settrace(None)
        return
    stream.write(data+"\n")
    count+=1
    last=len(text)
    size+=len(data)


def stack(f):
    snapshots=[]
    chain=[]
    while f and len(snapshots)<32:
        if f.f_code.co_filename=="main.py":
            names={}
            refs={}
            types_seen={}
            for k,v in list(f.f_locals.items())[:40]:
                if k.startswith("__") or type(v) in (types.ModuleType,types.FunctionType,type):
                    continue
                names[k]=brief(v)
                types_seen[k]=type.__getattribute__(type(v),"__name__")[:80]
                if type(v) in (dict,list,set,tuple):
                    refs[k]=str(id(v))
            snapshots.insert(0,[f.f_code.co_name,names,frames_seen.get(f,0),refs,types_seen])
            chain[0:0]=active.get(f,[])
        f=f.f_back
    return snapshots,chain


def profile(frame,event,arg):
    # Observe actual calls without replacing builtins or running a method twice.
    if partial or event not in ("c_call","c_return","call","return"):
        return
    if event.startswith("c_"):
        caller=frame
        name=arg.__name__
        target=arg.__self__ if type(arg.__self__) in (list,dict,set) else None
        if target is None and arg.__module__!="_heapq":
            return
    elif frame.f_globals.get("__name__")=="heapq":
        caller=frame.f_back
        name=frame.f_code.co_name
        target=frame.f_locals.get("heap")
    else:
        return
    if not caller or caller.f_code.co_filename!="main.py" or name not in ("heappush","heappop","heapify","append","extend","pop","insert","remove","reverse","sort","clear","update","add","discard","setdefault"):
        return
    line=caller.f_lineno
    if event in ("call","c_call"):
        if target is None:
            candidates=heap_args.get(line,[])
            if len(candidates)==1:
                candidate=caller.f_locals.get(candidates[0])
                if type(candidate) is list:
                    target=candidate
        if target is not None:
            key=next((k for k,v in caller.f_locals.items() if v is target),None)
            if key:
                profile_calls[caller]=(key,target,brief(target),line)
    elif caller in profile_calls:
        key,target,before,line=profile_calls.pop(caller)
        frames,chain=stack(caller)
        emit("library",line,frames,name+" on "+key,dict(loops=chain,action=dict(name=name,key=key,before=before,after=brief(target))))


def trace(frame,event,arg):
    global serial
    if frame.f_code.co_filename!="main.py" or event not in ("line","call","return","exception"):
        return None
    if partial:
        return None
    if frame not in frames_seen:
        serial+=1
        frames_seen[frame]=serial
    line=max(1,frame.f_lineno)
    previous=last_lines.get(frame,line)
    kind=event
    label="Before line "+str(line)
    if event=="line":
        state=active.setdefault(frame,[])
        state[:]=[x for x in state if x["line"]<=line<=loops[x["line"]][1]]
        if previous in loops and loops[previous][0]==line and line!=previous:
            if not state or state[-1]["line"]!=previous:
                serial+=1
                state.append(dict(id=serial,line=previous,counter=loops[previous][2],
                                  frame=frames_seen[frame],iteration=0))
            state[-1]["iteration"]+=1
            kind="iteration"
            label="Pass "+str(state[-1]["iteration"])+" · enter loop body"
        last_lines[frame]=line
    elif event=="call":
        label="Enter "+frame.f_code.co_name
    elif event=="exception":
        label="Raised "+arg[0].__name__
    else:
        label="Leaving "+frame.f_code.co_name
        if arg is not None:
            label+=" → "+str(brief(arg))[:100]
    snapshots,chain=stack(frame)
    meta={"loops":chain,"previousLine":previous}
    if previous in origins:
        meta["from"]=origins[previous]
    if event=="line" and previous in branches:
        first,last_body,expr=branches[previous]
        taken=first<=line<=last_body
        emit("condition",previous,snapshots,expr+(" → true" if taken else " → false"),dict(loops=chain,outcome=taken))
    if output.tell()>last:
        emit("output",previous,snapshots,"Output observed after line "+str(previous),meta)
    emit(kind,line,snapshots,label,meta)
    if event=="return":
        for d in (frames_seen,active,last_lines):
            d.pop(frame,None)
    return trace


try:
    with open("main.py","rb") as f:
        source=f.read()
    code=compile(source,"main.py","exec")
    for node in ast.walk(ast.parse(source,filename="main.py")):
        if isinstance(node,ast.If) and node.body[0].lineno>node.lineno and node.test.end_lineno==node.lineno:
            branches[node.lineno]=(node.body[0].lineno,node.body[-1].end_lineno,ast.unparse(node.test)[:200])
        if isinstance(node,ast.Call) and node.args and isinstance(node.args[0],ast.Name):
            heap_args.setdefault(node.lineno,[]).append(node.args[0].id)
        if isinstance(node,(ast.For,ast.While)):
            name=node.target.id if isinstance(node,ast.For) and isinstance(node.target,ast.Name) else None
            loops[node.lineno]=(node.body[0].lineno,node.body[-1].end_lineno,name)
        if isinstance(node,ast.Call) and isinstance(node.func,ast.Name) and node.func.id=="print" and len(node.args)==1 and isinstance(node.args[0],ast.Name):
            origins[node.lineno]=node.args[0].id
    sys.stdout=output
    sys.argv=["main.py"]
    sys.path.insert(0, ".")
    sys.setprofile(profile)
    sys.settrace(trace)
    exec(code,{"__name__":"__main__","__file__":"main.py"})
    sys.setprofile(None)
    sys.settrace(None)
except BaseException as exc:
    sys.setprofile(None)
    sys.settrace(None)
    tb=exc.__traceback__
    line=getattr(exc,"lineno",1) or 1
    while tb:
        if tb.tb_frame.f_code.co_filename=="main.py":
            line=tb.tb_lineno
        tb=tb.tb_next
    if output.tell()>16384:
        output=io.StringIO()
        last=0
    if isinstance(exc,SystemExit) and exc.code in (None,0):
        emit("end",line,[],"Program exited successfully")
        raise SystemExit(0)
    emit("error",line,[],"".join(traceback.format_exception_only(type(exc),exc))[:950])
else:
    emit("end",max(1,len(source.splitlines())),[],
         "Partial trace · snapshot limit reached. Execution continued to completion." if partial else "Program finished")

