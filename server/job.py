"""Container entry point. Never run this script on the API host."""
import json
import os
import subprocess
import sys
from pathlib import Path
from adapters import ADAPTERS


def prepare():
    language, source, stdin, *extra = json.load(sys.stdin)
    files = extra[0] if extra else {}
    from project import validate
    validate(language,source,files)
    adapter = ADAPTERS[language]
    os.chdir("/tmp")
    for name, body in files.items():
        Path(name).write_text(body, encoding="utf-8")
    Path(adapter.filename).write_text(source, encoding="utf-8")
    Path("input").write_text(stdin, encoding="utf-8")
    if adapter.build:
        compiler = subprocess.run(adapter.build, stdin=subprocess.DEVNULL)
        if compiler.returncode:
            sys.exit(65)
    with open("input","rb") as fd:
        os.dup2(fd.fileno(),0)
    return language,adapter


if __name__=="__main__":
    language,adapter=prepare()
    args=list(adapter.run)
    if language=="java":
        args.append(Path("entry").read_text(encoding="utf-8"))
    os.execvp(args[0],args)
