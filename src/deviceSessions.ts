/** Lightweight per-account activity tracking. Never blocks Auth or lesson sync. */
import {identifyBrowserDevice,detectDevice,HEARTBEAT_MS,ACTIVE_WINDOW_MS,type DeviceInfo} from './deviceInfo'
type Firebase=typeof import('./firebase')
type DeviceSession={accountId:string;id:string;device:DeviceInfo}
let current:DeviceSession|undefined
let client:Firebase|undefined
let interval:ReturnType<typeof setInterval>|undefined
let lastActivity=0,lastAttempt=0,heartbeatInFlight:Promise<void>|undefined
let generation=0
const ids=new Map<string,string>()
function key(accountId:string){return 'codelook:device-session:'+accountId}
function randomId(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')}
function idFor(accountId:string){
 const stored=ids.get(accountId)
 if(stored)return stored
 let id:string|null=null
 try{id=localStorage.getItem(key(accountId))}catch{}
 if(!id||!/^[a-f0-9]{32}$/.test(id)){
  id=randomId()
  try{localStorage.setItem(key(accountId),id)}catch{}
 }
 ids.set(accountId,id)
 return id
}
export function currentDevice(accountId:string){
 // Only called after authorization. If registration has not completed, show
 // the local label as unsynced rather than inventing a cloud activity record.
 if(current?.accountId===accountId)return current
 return {accountId,id:idFor(accountId),device:detectDevice(navigator.userAgent,undefined,navigator.maxTouchPoints)}
}
function recentKey(s:DeviceSession){return key(s.accountId)+':heartbeat'}
function lastShared(s:DeviceSession){
 try{return Number(localStorage.getItem(recentKey(s)))||0}catch{return 0}
}
function noteShared(s:DeviceSession,at:number){
 try{localStorage.setItem(recentKey(s),String(at))}catch{}
}
function clearShared(s:DeviceSession){
 try{localStorage.removeItem(recentKey(s))}catch{}
}
function heartbeat(force=false){
 const s=current,f=client
 if(!s||!f||f.uid()!==s.accountId||!navigator.onLine)return Promise.resolve()
 if(heartbeatInFlight)return heartbeatInFlight
 const now=Date.now()
 if(!force&&(document.hidden||now-lastActivity>ACTIVE_WINDOW_MS||now-Math.max(lastAttempt,lastShared(s))<HEARTBEAT_MS))return Promise.resolve()
 lastAttempt=now
 const epoch=generation
 const work=f.recordDevice(s.accountId,s.id,s.device).then(()=>{
  if(epoch===generation)noteShared(s,now)
 }).catch(()=>{/* registration is advisory; never invalidate authentication */})
 heartbeatInFlight=work
 void work.finally(()=>{if(heartbeatInFlight===work)heartbeatInFlight=undefined})
 return work
}
function onActivity(){
 lastActivity=Date.now()
 void heartbeat()
}
function visibility(){
 if(!document.hidden)onActivity()
}
function reconnect(){
 lastActivity=Date.now()
 void heartbeat(true)
}
export function stopDeviceSession(){
 generation++
 if(interval)clearInterval(interval)
 interval=undefined
 if(typeof window!=='undefined'){
  document.removeEventListener('visibilitychange',visibility)
  window.removeEventListener('focus',onActivity)
  window.removeEventListener('pointerdown',onActivity)
  window.removeEventListener('keydown',onActivity)
  window.removeEventListener('online',reconnect)
 }
 current=undefined;client=undefined;heartbeatInFlight=undefined
 lastAttempt=0
}
export function startDeviceSession(f:Firebase,accountId:string){
 if(typeof window==='undefined'||typeof navigator==='undefined'||typeof crypto==='undefined'||typeof f.recordDevice!=='function')return
 if(current?.accountId===accountId){void heartbeat();return}
 stopDeviceSession()
 const epoch=generation
 current=currentDevice(accountId)
 client=f
 lastActivity=Date.now()
 // Start promptly with a generic device label; enrich only with a model
 // exposed by the browser, never block opening the learning workspace.
 const knownDevice=current.device
 let modelTimer:ReturnType<typeof setTimeout>|undefined
 void Promise.race([identifyBrowserDevice(navigator),new Promise<DeviceInfo>(resolve=>{modelTimer=setTimeout(()=>resolve(knownDevice),750)})]).then(device=>{
  if(epoch!==generation||current?.accountId!==accountId)return
  current={...current,device}
  void heartbeat(true)
 }).catch(()=>{if(epoch===generation)void heartbeat(true)}).finally(()=>{if(modelTimer)clearTimeout(modelTimer)})
 interval=setInterval(()=>void heartbeat(),HEARTBEAT_MS)
 document.addEventListener('visibilitychange',visibility)
 window.addEventListener('focus',onActivity)
 window.addEventListener('pointerdown',onActivity,{passive:true})
 window.addEventListener('keydown',onActivity)
 window.addEventListener('online',reconnect)
}
export async function refreshDeviceSession(accountId:string){
 if(current?.accountId!==accountId)return
 lastActivity=Date.now()
 await heartbeat(true)
}
/** Best-effort presence update before logout. Offline logout never hangs. */
export async function endDeviceSession(f:Firebase,accountId:string|undefined){
 const s=current
 const active=heartbeatInFlight
 stopDeviceSession()
 if(!s||!accountId||s.accountId!==accountId||f.uid()!==accountId)return
 clearShared(s)
 if(!navigator.onLine)return
 let timer:ReturnType<typeof setTimeout>|undefined
 let expired=false
 try{
  await Promise.race([
   Promise.resolve(active).then(()=>{
    if(!expired&&f.uid()===s.accountId)return f.markDeviceSignedOut(s.accountId,s.id)
   }).catch(()=>{}),
   new Promise<void>(resolve=>{timer=setTimeout(()=>{expired=true;resolve()},900)})
  ])
 }finally{
  if(timer)clearTimeout(timer)
 }
}
