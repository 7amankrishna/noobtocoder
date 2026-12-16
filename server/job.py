# This entry point runs only within the disposable job container.
import json
import os
import sys
from api import commands

language, source, stdin = json.load(sys.stdin)
name, cmd = commands[language]
os.chdir("/tmp")
with open(name, "x", encoding="utf-8") as f:
    f.write(source)
with open("input", "x", encoding="utf-8") as f:
    f.write(stdin)
with open("input") as f:
    os.dup2(f.fileno(), 0)
os.execvp(cmd[0], cmd)
