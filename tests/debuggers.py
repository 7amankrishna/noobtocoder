"""Closed fixtures only. Always run the debugger inside the isolated container."""
import json
import subprocess
import sys
fixtures={
    "c": """#include <stdio.h>
int twice(int n){
    int result=n*2;
    return result;
}
int main(){
    int x=7;
    int answer=twice(x);
    printf("%d\\n",answer);
    return 0;
}""",
    "cpp": """#include <iostream>
int twice(int n){
    int result=n*2;
    return result;
}
int main(){
    int x=7;
    int answer=twice(x);
    std::cout << answer << std::endl;
    return 0;
}""",
    "python": """def twice(n):
    result=n*2
    return result
x=7
answer=twice(x)
print(answer)
""",
    "java": """public class Main {
    static int twice(int n){
        int result=n*2;
        return result;
    }
    public static void main(String[] args){
        int x=7;
        int answer=twice(x);
        System.out.println(answer);
    }
}"""
}


def observe(language,source):
    args=['docker','run','--rm','--network=none','--cap-drop=ALL','--read-only',
          '--user=65534:65534','--pids-limit=64','--cpus=1','--memory=512m',
          '--security-opt=no-new-privileges','--tmpfs','/tmp:rw,exec,nosuid,nodev,size=64m,mode=1777',
          '--ulimit','cpu=6:7','-i','codelens-debug:local']
    job=subprocess.run(args,input=json.dumps([language,source,""]),capture_output=True,text=True,timeout=18)
    if job.returncode:
        raise ValueError(job.stderr[:800])
    rows=[json.loads(line) for line in job.stdout.splitlines()]
    print(language,len(rows),"observations")
    assert rows and rows[-1][3]!="error",rows[-2:]
    assert "".join(row[2] for row in rows)=="14\n",rows[-2:]
    assert any(len(r[1])>=2 and r[1][-1][1].get("n")==7 for r in rows),rows[:5]
    assert any(r[1] and r[1][0][1].get("answer")==14 for r in rows),rows[-3:]


errors=[]
for language,source in fixtures.items():
    try:
        observe(language,source)
    except Exception as error:
        errors.append(language)
        print("FAIL",language,repr(error)[:1200])
if errors:
    sys.exit("Unavailable traces: "+str(errors))
