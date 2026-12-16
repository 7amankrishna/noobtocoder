import subprocess, json
labs=json.load(open('src/labs.json'))
for lang, rows in labs.items():
    for lab in rows:
        cmd=['docker','run','--rm','--network=none','--user=65534:65534','--read-only','--cap-drop=ALL','--security-opt=no-new-privileges','--cpus=1','--memory=512m','--pids-limit=64','--tmpfs','/tmp:rw,exec,nosuid,nodev,size=64m,mode=1777','-i','codelens-worker:local']
        for case in lab.get("cases",[dict(input="",output=lab["expected"]+"\n")]):
            r=subprocess.run(cmd,input=json.dumps([lang,lab['code'],case['input']]),capture_output=True,text=True,timeout=20)
            assert r.returncode==0 and r.stdout==case["output"],(lab['title'],r.stderr,r.stdout)
    print("VERIFIED",lang,len(rows))
