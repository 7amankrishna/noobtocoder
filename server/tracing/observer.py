"""Entry point for the optional debugger image. Never invoke on the API host."""
import json
import os
import subprocess
import sys


def run():
    language, source, stdin = json.load(sys.stdin)
    os.chdir('/tmp')
    path = {'c':'main.c','cpp':'main.cpp','java':'Main.java','python':'main.py'}[language]
    with open(path, 'x', encoding='utf8') as f:
        f.write(source)
    with open("input", "x", encoding='utf8') as f:
        f.write(stdin)
    with open("tape","x"):
        pass
    if language=='python':
        with open("input") as f:
            os.dup2(f.fileno(),0)
        os.execvp("python3",["python3","-I","-B","/opt/runner/pytrace.py"])
    if language=='java':
        subprocess.run(["javac","-proc:none","-g",path],check=True)
        os.execvp("java",["java","-XX:ActiveProcessorCount=1","-XX:+UseSerialGC","-Xmx96m",
                          "-cp","/opt/runner","LensTrace"])
    compiler="gcc" if language=="c" else "g++"
    subprocess.run([compiler,"-g","-O0","-fno-omit-frame-pointer",path,"-o","main"],check=True)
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
