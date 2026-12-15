// Only checked-in fixtures. No user-supplied submissions are loaded by CI.
const {readFileSync}=require('node:fs')
const {spawnSync}=require('node:child_process')
const vm=require('node:vm')
const assert=require('node:assert/strict')
const {execute,lesson}=vm.runInNewContext(['engine','samples'].map(n=>readFileSync('public/'+n+'.js','utf8')).join('\n')+'\n;({execute,lesson})')
let total=0
for(const language of ['python','java','c','cpp']){
 for(let i=0;i<21;i++){
  const source=lesson(language,i,i-11),r=execute({language,source})
  assert.equal(r.error,'')
  const job=spawnSync('docker',['run','--rm','--network=none','--user=65534:65534','--read-only','--cap-drop=ALL','--security-opt=no-new-privileges','--cpus=1','--pids-limit=64','--memory=512m','--tmpfs','/tmp:rw,exec,nosuid,nodev,size=64m,mode=1777','-i','lens-fixtures'],{input:JSON.stringify([language,source,'']),encoding:'utf8',timeout:20000,maxBuffer:32768})
  assert.equal(job.status,0,language+' '+i+' '+job.stderr)
  assert.equal(job.stdout,r.output,language+' '+i)
  total++
 }
 console.log(language,'verified 21 examples')
}
console.log(total,'native stdout comparisons passed')
