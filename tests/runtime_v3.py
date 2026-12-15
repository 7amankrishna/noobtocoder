"""Only checked-in cases run in these disposable CI jobs."""
import json
from pathlib import Path
import subprocess

def job(lang,src,stdin,trace=False):
    image="codelens-debug:local" if trace else "codelens-worker:local"
    return subprocess.run(["docker","run","--rm","--read-only","--user=65534:65534",
        "--network=none","--cap-drop=ALL","--security-opt=no-new-privileges",
        "--cpus=1","--memory=512m","--pids-limit=64",
        "--tmpfs","/tmp:rw,exec,nosuid,nodev,size=64m,mode=1777","-i",image],
        input=json.dumps([lang,src,stdin]).encode(),capture_output=True,timeout=25)

failures=[]
for lang,title,source,stdin,want in json.loads(Path("tests/v3_fixtures.json").read_text()):
    try:
        actual=job(lang,source,stdin)
        assert actual.returncode==0,actual.stderr[:700]
        assert actual.stdout==want.encode(),actual.stdout[:300]
        traced=job(lang,source,stdin,True)
        assert traced.returncode==0,traced.stderr[:700]
        rows=[json.loads(x) for x in traced.stdout.splitlines()]
        assert rows and not any(r[3]=="error" for r in rows),rows[-1:]
        assert "".join(r[2] for r in rows).encode()==actual.stdout,rows[-1:]
        if title=="heapq Dijkstra":
            assert any(r[3]=="iteration" for r in rows)
            assert any(f[0]=="shortest" and "dist" in f[1] for r in rows for f in r[1])
        print("MATCH",lang,title,len(rows))
    except Exception as e:
        failures.append(title)
        print("MISMATCH",lang,title,repr(e)[:800])
for lang,src,diagnostic in [
    ("python","print('before')\nprint(1/0)",b"ZeroDivisionError"),
    ("java","public class Bad { int x = ; }",b"error"),
    ("c","int main(){ nope; }",b"error"),
    ("cpp","int main(){ nope; }",b"error")]:
    r=job(lang,src,"")
    assert r.returncode!=0 and diagnostic in r.stderr,(lang,r.stderr)
    assert r.stdout==(b"before\n" if lang=="python" else b""),r.stdout
print("Diagnostics separated on all four runtimes")
assert not failures,failures
