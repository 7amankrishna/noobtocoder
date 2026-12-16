"""Entry point for the optional debugger image. Never invoke on the API host."""
import json
import os
import subprocess
import sys


def run():
    from job import prepare
    language, _ = prepare()
    open('tape','xb').close()
    if language=='python':
        os.execvp("python3",["python3","-I","-B","/opt/runner/pytrace.py"])
    if language=='java':
        os.execvp("java",["java","-XX:ActiveProcessorCount=1","-XX:+UseSerialGC","-Xmx96m",
                          "-cp","/opt/runner","LensTrace"])
    with open("gdb.log","wb") as log:
        proc=subprocess.run(["gdb","-q","-nx","-batch","-iex","set auto-load off",
                             "-x","/opt/runner/native_gdb.py","./main"],
                            stdout=log,stderr=subprocess.STDOUT)
    if not os.path.isfile("observations"):
        with open("gdb.log","r",errors="replace") as log:
            raise RuntimeError(log.read(600))
    with open("observations","rb") as fd:
        sys.stdout.buffer.write(fd.read(450000))


if __name__=="__main__":
    run()
