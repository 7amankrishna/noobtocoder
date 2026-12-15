"""Only for a disposable test VM configured according to SECURITY.md."""
import json
import os
import urllib.request

def job(lang, src):
    req = urllib.request.Request("http://127.0.0.1:8080/run",
        data=json.dumps(dict(language=lang, source=src)).encode(),
        headers={"Origin":os.getenv("WEB_ORIGIN","http://localhost:8000"), "Content-Type":"application/json"})
    with urllib.request.urlopen(req, timeout=20) as res:
        return json.load(res)

for lang, src in {
    "python":"print(21*2)",
    "java":"public class Main {public static void main(String[] args){System.out.println(42);}}",
    "c":'#include <stdio.h>\nint main(){printf("%d",42);}',
    "cpp":"#include <iostream>\nint main(){std::cout << 42;}"
}.items():
    result = job(lang,src)
    assert not result["error"] and result["output"].strip()=="42", result
assert job("python","while True: pass")["error"]
assert job("python","print('a'*20000)")["error"]
assert job("c","int main( {")["error"]
print("Native smoke checks passed")
