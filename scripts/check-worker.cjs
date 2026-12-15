const {chromium}=require('@playwright/test')
const samples=require('../tests/v3_fixtures.json')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const page=await browser.newPage()
 let seen=0
 page.on('console',m=>{if(m.text().startsWith('FSDBG')&&++seen<40)console.log(m.text().slice(0,200))})
 await page.goto('http://127.0.0.1:5173')
 const failures=[]
 for(const [language,title,source,input,expected] of samples.filter(x=>x[0]!=='java')){
  for(const trace of language==='python'?[false,true]:[false]){
   const result=await page.evaluate(data=>new Promise(resolve=>{
    const w=new Worker('/src/wasi.worker.js',{type:'module'})
    const stop=r=>{w.terminate();resolve(r)}
    w.onerror=e=>stop({error:e.message+' '+e.filename+':'+e.lineno})
    w.onmessage=e=>{if(!e.data.phase)stop(e.data)}
    setTimeout(()=>stop({error:'timeout'}),20000)
    w.postMessage(data)
   }),{language,source,input,trace})
   try{
    assert(!result.error,result.error)
    const text=trace?result.output.trim().split('\n').map(r=>JSON.parse(r)[2]).join(''):result.output
    assert.equal(text,expected)
    console.log('MATCH',title,trace)
   }catch(e){failures.push(title);console.log('MISMATCH',title,trace,JSON.stringify(result).slice(0,1000))}
  }
 }
 assert.equal(failures.length,0)
 }finally{await browser.close()}
})()
