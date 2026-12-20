const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const ts=require('typescript')
const {webcrypto}=require('node:crypto')
function compile(file){return ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText}
const info={}
vm.runInNewContext(compile('src/deviceInfo.ts'),{exports:info,Date})
const desktop='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/136.0.0.0 Safari/537.36'
const phone='Mozilla/5.0 (Linux; Android 16; Xiaomi 11i Build/ABC) AppleWebKit/537.36 Chrome/136.0.0.0 Mobile Safari/537.36'
assert.equal(info.detectDevice(desktop).name,'Windows PC')
assert.equal(info.detectDevice(phone).name,'Xiaomi 11i')
assert.equal(info.detectDevice(phone,{mobile:false}).kind,'phone')
assert.equal(info.detectDevice('Mozilla/5.0 (Linux; Android 10; K) Chrome/136.0 Mobile Safari/537.36').name,'Android phone')
assert.equal(info.detectDevice('Mozilla/5.0 (Linux; Android 14; K) Chrome/136.0 Safari/537.36').kind,'tablet')
assert.equal(info.detectDevice('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/537.36',undefined,5).name,'iPad')
assert.equal(info.detectDevice('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Version/17.0 Mobile Safari/537.36').platform,'iOS')
assert.equal(info.detectDevice(desktop+' Edg/136.0').browser,'Microsoft Edge')
const time=1_800_000_000_000
const current={id:'a',lastSeen:time-20*60_000,signedOut:false}
const recent={id:'b',lastSeen:time-60_000,signedOut:false}
const signedOut={id:'c',lastSeen:time,signedOut:true}
assert.equal(info.recentlyActive(current,time),false)
assert.equal(info.recentlyActive(recent,time),true)
assert.equal(info.recentlyActive(signedOut,time),false)
assert.equal(info.relativeActivity(time-60_000,time),'1 min ago')
assert.equal(info.sortDevices([signedOut,recent,current],'a',time).map(x=>x.id).join(','),'a,b,c')

async function main(){
 const hinted=await info.identifyBrowserDevice({userAgent:'Mozilla/5.0 (Linux; Android 10; K) Mobile',userAgentData:{mobile:true,platform:'Android',getHighEntropyValues:async keys=>{assert.equal(keys.join(','),'model');return {model:'Pixel 8'}}}})
 assert.equal(hinted.name,'Pixel 8')
 const storage=new Map(),events=new EventTarget(),doc=new EventTarget(),reports=[],ends=[]
 doc.hidden=false
 let uid='learner',now=time,intervalCallback
 class Clock extends Date{static now(){return now}}
 const window={addEventListener:events.addEventListener.bind(events),removeEventListener:events.removeEventListener.bind(events)}
 const navigator={userAgent:phone,onLine:true,maxTouchPoints:5}
 const api={}
 const fake={uid:()=>uid,async recordDevice(account,id,device){reports.push({account,id,device})},async markDeviceSignedOut(account,id){ends.push({account,id})}}
 vm.runInNewContext(compile('src/deviceSessions.ts'),{
  exports:api,require:n=>{assert.equal(n,'./deviceInfo');return info},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
  window,document:doc,navigator,crypto:webcrypto,Date:Clock,
  setInterval:fn=>{intervalCallback=fn;return 1},clearInterval:()=>{intervalCallback=undefined},setTimeout,clearTimeout,
 })
 const settle=()=>new Promise(resolve=>setImmediate(resolve))
 api.startDeviceSession(fake,uid);await settle()
 assert.equal(reports.length,1)
 const id=reports[0].id
 assert.match(id,/^[a-f0-9]{32}$/)
 assert.equal(reports[0].device.name,'Xiaomi 11i')
 api.startDeviceSession(fake,uid);await settle()
 assert.equal(reports.length,1,'same browser/tab must not duplicate heartbeats')
 now+=6*60_000;intervalCallback();await settle()
 assert.equal(reports.length,2)
 assert.equal(reports[1].id,id)
 doc.hidden=true;now+=6*60_000;intervalCallback();await settle()
 assert.equal(reports.length,2,'hidden devices must not continue heartbeats')
 doc.hidden=false;doc.dispatchEvent(new Event('visibilitychange'));await settle()
 assert.equal(reports.length,3)
 now+=16*60_000;intervalCallback();await settle()
 assert.equal(reports.length,3,'idle devices must stop heartbeats')
 await api.endDeviceSession(fake,uid)
 assert.equal(ends[0].id,id)
 assert.equal(intervalCallback,undefined)
 api.startDeviceSession(fake,uid);await settle()
 assert.equal(reports.at(-1).id,id,'reopening uses the same per-account browser identity')
 api.stopDeviceSession();uid='other';api.startDeviceSession(fake,uid);await settle()
 assert.notEqual(reports.at(-1).id,id,'accounts must not share a browser identity')
 assert.equal(reports.at(-1).account,'other')
 navigator.onLine=false;await api.endDeviceSession(fake,uid)
 assert.equal(ends.length,1,'offline logout must not block waiting for Firestore')
 console.log('Device activity: detection, privacy, stable identity, heartbeat, expiry and logout passed')
}
main().catch(e=>{console.error(e);process.exitCode=1})
