const fs=require('node:fs')
const vm=require('node:vm')
const sources=['public/engine.js','public/study.js','public/cloud.js','public/learning.js','tests/learning-cases.js']
const storage=new Map()
const localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)}
const code=sources.map(path=>fs.readFileSync(path,'utf8')).join('\n')
vm.runInNewContext(code+'\ncheckLearning()', {localStorage,AbortSignal},{timeout:10000})
 .then(n=>console.log(n,'learning assertions passed'))
 .catch(e=>{console.error(e);process.exitCode=1})
