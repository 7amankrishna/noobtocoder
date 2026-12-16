import json, subprocess
cases = [
 ("python","from cost import tax\nprint(tax(50))",{"cost.py":"def tax(n): return n//5"}),
 ("java","public class Main { public static void main(String[] a){System.out.println(Cost.tax(50));} }",{"Cost.java":"public class Cost { static int tax(int n){return n/5;} }"}),
 ("c",'#include <stdio.h>\n#include "cost.h"\nint main(void){printf("%d\\n",tax(50));}',{"cost.h":"static int tax(int n){return n/5;}"}),
 ("cpp",'#include <iostream>\n#include "cost.hpp"\nint main(){std::cout<<tax(50)<<std::endl;}',{"cost.hpp":"inline int tax(int n){return n/5;}"})
]
for lang,source,files in cases:
    for trace in (False,True):
        image="codelens-debug:local" if trace else "codelens-worker:local"
        r=subprocess.run(["docker","run","--rm","--read-only","--network=none","--cap-drop=ALL","--security-opt=no-new-privileges","--memory=512m","--pids-limit=64","--tmpfs","/tmp:rw,exec,nosuid,nodev,size=64m,mode=1777","-i",image],input=json.dumps([lang,source,"",files]),text=True,capture_output=True,timeout=25)
        assert r.returncode==0, (lang,r.stderr)
        output="".join(json.loads(x)[2] for x in r.stdout.splitlines()) if trace else r.stdout
        assert output=="10\n",(lang,trace,r.stdout[-400:])
        print("VERIFIED project",lang,trace)
