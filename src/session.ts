import {useSyncExternalStore} from 'react'
import {learning} from './model'

export const enabled=!!(import.meta.env.DEV&&import.meta.env.VITE_FIREBASE_EMULATOR==='1'&&location.hostname==='localhost'||
 import.meta.env.VITE_FIREBASE_API_KEY&&import.meta.env.VITE_FIREBASE_APP_ID&&import.meta.env.VITE_FIREBASE_PROJECT_ID)
type Progress=ReturnType<typeof window.catalog.fresh>
let message='Guest',pending:Promise<void>|undefined,timer=0
const listeners=new Set<()=>void>()
function status(value:string){
 message=value
 listeners.forEach(fn=>fn())
 document.dispatchEvent(new Event('lens-save'))
}
export function useSyncStatus(){
 return useSyncExternalStore(fn=>{listeners.add(fn);return ()=>{listeners.delete(fn)}},()=>message,()=>message)
}
export function hasGuestWork(){
 const s=window.catalog.validateState(learning.state)
 return !!(s.mastery.length||s.solved.length||s.projects.length||s.completed.length||Object.keys(s.attempts).length)
}
function combine(remote:Progress,local:Progress){
 const merged=structuredClone(remote)
 for(const k of ['completed','solved'] as const)merged[k]=[...new Set([...remote[k],...local[k]])]
 merged.mastery=[...new Set([...remote.mastery,...local.mastery])]
 for(const [key,n] of Object.entries(local.attempts))merged.attempts[key]=Math.max(remote.attempts[key]||0,n)
 const seen=new Set(remote.projects.map(p=>JSON.stringify(p)))
 for(const p of local.projects)if(!seen.has(JSON.stringify(p)))merged.projects.push(p)
 if(merged.projects.length>20)throw Error('Combined projects exceed 20. Sign in without importing and export guest projects separately.')
 return window.catalog.validateState(merged)
}
async function load(includeGuest=false){
 const f=await import('./firebase')
 const email=f.email()
 if(!email)return
 const profile=await f.loadProfile()
 const base=window.catalog.validateState(profile??window.catalog.fresh())
 const data=includeGuest?combine(base,window.catalog.validateState(learning.state)):base
 if(!profile||includeGuest)await f.saveProfile(data)
 learning.enter(email,data)
 status('Synced')
}
export async function restore(){
 if(!enabled)return
 const f=await import('./firebase')
 await f.ready()
 if(f.uid())await load()
}
export async function authenticate(mode:'signup'|'login'|'google',email:string,password:string,includeGuest:boolean){
 const f=await import('./firebase')
 if(mode==='google')await f.googleLogin()
 else await f.login(email,password,mode==='signup')
 try{await load(includeGuest)}catch(e){
  await f.logout()
  if(mode==='signup')throw Error('Account created. Sign in again to finish loading your progress. Guest work is still on this device.')
  throw e
 }
}
async function drain(){
 const f=await import('./firebase')
 while(learning.dirty&&learning.address){
  const snapshot=JSON.stringify(learning.state)
  status('Saving…')
  await f.saveProfile(JSON.parse(snapshot))
  if(JSON.stringify(learning.state)===snapshot)learning.saved()
 }
 status('Synced')
}
export function flush(){
 clearTimeout(timer)
 if(!pending)pending=drain().catch(e=>{
  status('Sync failed')
  throw e
 }).finally(()=>{pending=undefined})
 return pending
}
function attempt(){if(learning.address&&learning.dirty)void flush().catch(()=>{})}
document.addEventListener('lens-dirty',()=>{
 status('Saving…')
 clearTimeout(timer)
 timer=window.setTimeout(attempt,450)
})
window.addEventListener('online',attempt)
document.addEventListener('visibilitychange',()=>{if(document.hidden)attempt()})
window.accountSync={
 flush,
 async reload(){
  clearTimeout(timer)
  await pending?.catch(()=>{})
  await load()
 },
 async logout(){
  if(learning.dirty)await flush()
  const f=await import('./firebase')
  await f.logout()
  learning.leave()
  status('Guest')
 }
}
