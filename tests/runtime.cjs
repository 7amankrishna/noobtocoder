// Only checked-in fixtures. No user-supplied submissions are loaded by CI.
const {readFileSync}=require('node:fs')
const {spawnSync}=require('node:child_process')
const vm=require('node:vm')
const assert=require('node:assert/strict')
const course=require('node:module').stripTypeScriptTypes(readFileSync('src/course.ts','utf8')).replace(/^import .*$/gm,'').replaceAll('export ','')
const {execute,lesson,example}=vm.runInNewContext(['engine','samples'].map(n=>readFileSync('public/'+n+'.js','utf8')).join('\n')+'\n'+course+'\n;({execute,lesson,example})')
let total=0
for(const language of ['python','java','c','cpp']){
 for(let i=0;i<36;i++){
  const source=i<26?example(language,i):lesson(language,0,i-26),r=execute({language,source})
  assert.equal(r.error,'')
  const job=spawnSync('docker',['run','--rm','--network=none','--user=65534:65534','--read-only','--cap-drop=ALL','--security-opt=no-new-privileges','--cpus=1','--pids-limit=64','--memory=512m','--tmpfs','/tmp:rw,exec,nosuid,nodev,size=64m,mode=1777','-i','lens-fixtures'],{input:JSON.stringify([language,source,'']),encoding:'utf8',timeout:20000,maxBuffer:32768})
  assert.equal(job.status,0,language+' '+i+' '+job.stderr)
  assert.equal(job.stdout,r.output,language+' '+i)
  total++
 }
 console.log(language,'verified 36 examples')
}
console.log(total,'native stdout comparisons passed')
