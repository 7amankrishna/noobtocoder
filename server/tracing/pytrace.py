"""Runs exclusively inside the disposable tracer image."""
import io
import json
import os
import sys
import types

# Snapshots are observations *before* a line, unlike teaching events.
stream = sys.stdout
output = io.StringIO()
last = 0
seen = {}
count = 0
size = 0


def brief(v, level=0):
    t = type(v)
    if t in (int, float, bool, str, type(None)):
        if t is str:
            return v[:160]
        if (t is int and abs(v) > 2**53-1) or t is float:
            return str(v)[:80]
        return v
    if level < 2 and t in (tuple, list) and len(v) <= 32:
        return [brief(x, level+1) for x in v]
    if t in (dict, set, tuple, list):
        return f"<{t.__name__}, {len(v)} entries>"
    return f"<{t.__name__}>"


def emit(kind, line, frames, message):
    global last, count, size
    end = output.tell()
    row = json.dumps([line, frames, output.getvalue()[last:end], kind, message],
                     allow_nan=False, ensure_ascii=True)
    count += 1
    size += len(row)
    if count > 500 or size > 400000 or end > 8192:
        print(json.dumps([line, [], "", "error", "Native trace limit reached"]), file=stream, flush=True)
        os._exit(0)
    print(row, file=stream, flush=True)
    last = end


def trace(frame, event, arg):
    if frame.f_code.co_filename != "main.py":
        return None
    if event not in ("line", "call", "return", "exception"):
        return trace
    frames = []
    f = frame
    while f and len(frames) < 32:
        if f.f_code.co_filename == "main.py":
            names = {k:brief(v) for k,v in list(f.f_locals.items())[:48]
                     if not k.startswith("__") and type(v) not in (types.ModuleType,types.FunctionType,type)}
            frames.insert(0,[f.f_code.co_name, names, seen.setdefault(f,len(seen))])
        f = f.f_back
    message = {"line":"Before executing this line", "call":"Enter "+frame.f_code.co_name,
               "exception":"Exception raised", "return":"Leaving "+frame.f_code.co_name}[event]
    if event == "return" and arg is not None:
        message += " → "+str(brief(arg))[:100]
    if event == "exception":
        message += " · "+arg[0].__name__
    emit(event, max(1,frame.f_lineno), frames, message)
    return trace


if __name__ == "__main__":
    try:
        with open("main.py", "rb") as f:
            code = compile(f.read(), "main.py", "exec")
        sys.stdout = output
        sys.settrace(trace)
        exec(code, {"__name__":"__main__", "__file__":"main.py"})
        sys.settrace(None)
    except BaseException as exc:
        sys.settrace(None)
        tb = exc.__traceback__
        line = getattr(exc,"lineno",1) or 1
        while tb:
            if tb.tb_frame.f_code.co_filename=="main.py":
                line=tb.tb_lineno
            tb=tb.tb_next
        emit("error",line,[],type(exc).__name__+": "+str(exc)[:300])
