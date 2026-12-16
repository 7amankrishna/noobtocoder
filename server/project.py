"""A flat project. Never accept directory components, switches or arbitrary files."""
import re

def validate(lang, source, files):
    suffix = {"java":"java", "c":"h", "cpp":"hpp", "python":"py"}[lang]
    if not isinstance(files, dict) or len(files)>6:
        raise ValueError("Too many files")
    size = len(source.encode())
    for name, body in files.items():
        if not re.fullmatch(r"[A-Za-z][A-Za-z0-9_]{0,38}\."+suffix,name) or name.lower().startswith("main.") or not isinstance(body,str):
            raise ValueError("Invalid module")
        size += len(body.encode())
    if size>16000:
        raise ValueError("Project exceeds 16000 bytes")
