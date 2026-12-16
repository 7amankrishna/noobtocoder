"""Offline image build. Only individually reviewed source files are importable."""
import hashlib
import json
from pathlib import Path
import re

base = Path(__file__).resolve().parent
root = {"python": Path("/usr/lib/python3/dist-packages"),
        "headers": Path("/usr/local/include")}
for entry, digest in json.loads((base / "lock.json").read_text()).items():
    if not re.fullmatch(r"(python/[A-Za-z_]\w*\.py|headers/[A-Za-z_]\w*\.h(pp)?)", entry):
        raise ValueError("Unsupported dependency path")
    source = base / entry
    if source.is_symlink() or not source.is_file():
        raise ValueError("Expected regular file")
    data = source.read_bytes()
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError("Unapproved dependency " + entry)
    dest = root[entry.split("/")[0]] / source.name
    dest.parent.mkdir(parents=True, exist_ok=True)
    with dest.open("xb") as target:
        target.write(data)
