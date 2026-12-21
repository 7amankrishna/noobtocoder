import {useSyncExternalStore} from 'react'
import {learning} from './model'
import {startDeviceSession,stopDeviceSession,endDeviceSession} from './deviceSessions'

export const enabled=!!(import.meta.env.DEV&&import.meta.env.VITE_FIREBASE_EMULATOR==='1'&&location.hostname==='localhost'||
 import.meta.env.VITE_FIREBASE_API_KEY&&import.meta.env.VITE_FIREBASE_APP_ID&&import.meta.env.VITE_FIREBASE_PROJECT_ID)
type Progress=ReturnType<typeof window.catalog.fresh>
type Firebase=typeof import('./firebase')
let message='Guest',pending:Promise<void>|undefined,timer=0
let newAccountRole: 'student' | 'teacher' | undefined
let loadedUid:string|undefined,knownUid:string|undefined,watching=false,changingAuth=false
const listeners=new Set<()=>void>()
function status(value:string){
 message=value
 listeners.forEach(fn=>fn())
 document.dispatchEvent(new Event('lens-save'))
}
function subscribe(fn:()=>void){listeners.add(fn);return ()=>{listeners.delete(fn)}}
export function useSyncStatus(){
 return useSyncExternalStore(subscribe,()=>message,()=>message)
}
/** Remount editor state on explicit sign-out or account switch. */
export function useWorkspaceIdentity(){
 return useSyncExternalStore(subscribe,()=>learning.address,()=>learning.address)
}
/** A verified Auth session whose cloud workspace is not yet open. */
export function hasPendingSession(){return Boolean(knownUid&&!loadedUid)}
export function usePendingSession(){
 return useSyncExternalStore(subscribe,hasPendingSession,hasPendingSession)
}
export function hasGuestWork(){
 const s=window.catalog.validateState(learning.state)
 return !!(s.mastery.length||s.solved.length||s.projects.length||s.completed.length||Object.keys(s.attempts).length||Object.keys(s.drafts||{}).length)
}
function combine(remote:Progress,local:Progress){
 const merged=structuredClone(remote)
 for(const k of ['completed','solved'] as const)merged[k]=[...new Set([...remote[k],...local[k]])]
 merged.mastery=[...new Set([...remote.mastery,...local.mastery])]
 for(const [key,n] of Object.entries(local.attempts))merged.attempts[key]=Math.max(remote.attempts[key]||0,n)
 // Cloud drafts win same-language conflicts during explicit guest import.
 merged.drafts={...local.drafts,...remote.drafts}
 const seen=new Set(remote.projects.map(p=>JSON.stringify(p)))
 for(const p of local.projects)if(!seen.has(JSON.stringify(p)))merged.projects.push(p)
 if(merged.projects.length>20)throw Error('Combined projects exceed 20. Sign in without importing and export guest projects separately.')
 return window.catalog.validateState(merged)
}

// Durable sign-ins are shared across normal tabs on this origin. A real
// account change in another tab (or revoked credentials) must tear down the
// current workspace instead of continuing to show or upload another user's data.
function watchAccount(f:Firebase){
 if(watching)return
 watching=true
 knownUid=f.uid()
 f.observeAuth(next=>{
  if(changingAuth||next===knownUid)return
  knownUid=next
  loadedUid=undefined
  stopDeviceSession()
  clearTimeout(timer)
  learning.leave()
  status(next?'Opening account…':'Guest')
  location.reload()
 })
}
async function getClient(){
 const f=await import('./firebase')
 await f.ready()
 watchAccount(f)
 const accountId=f.uid()
 if(accountId)startDeviceSession(f,accountId)
 return f
}
async function load(f:Firebase,includeGuest=false){
 const accountId=f.uid(),email=f.email()
 if(!accountId||!email)throw Error('Your session has ended. Sign in again.')
 status('Loading workspace…')
 const profile=await f.loadProfile(accountId)
 const base=window.catalog.validateState(profile??window.catalog.fresh())
 if(!profile&&newAccountRole)base.preferences={...base.preferences,role:newAccountRole}
 const data=includeGuest?combine(base,window.catalog.validateState(learning.state)):base
 if(f.uid()!==accountId)throw Error('Your account changed. Reload before continuing.')
 if(!profile||includeGuest)await f.saveProfile(data,accountId)
 if(f.uid()!==accountId)throw Error('Your account changed. Reload before continuing.')
 learning.enter(email,data)
 loadedUid=accountId
 newAccountRole=undefined
 status('Synced')
}

export class WorkspaceLoadError extends Error{
 constructor(cause:unknown){
  super('Signed in, but your cloud workspace could not be loaded.',{cause})
  this.name='WorkspaceLoadError'
 }
}
async function openWorkspace(f:Firebase,includeGuest=false){
 try{await load(f,includeGuest)}
 catch(e){
  status('Sync failed')
  // Firebase authentication and Firestore profile sync are separate. Preserve
  // a valid login (including a newly created account) if the network, quota,
  // or Firestore rules prevent the workspace from opening.
  throw new WorkspaceLoadError(e)
 }
}
export async function restore(){
 if(!enabled)return
 const f=await getClient()
 if(f.uid())await openWorkspace(f)
}
export async function authenticate(mode:'signup'|'login'|'google',email:string,password:string,includeGuest:boolean,role?:'student'|'teacher'){
 newAccountRole=role

 const f=await getClient()
 changingAuth=true
 try{
  if(mode==='google')await f.googleLogin()
  else await f.login(email,password,mode==='signup')
 }finally{
  knownUid=f.uid()
  changingAuth=false
 }
 const accountId=f.uid()
 if(accountId)startDeviceSession(f,accountId)
 await openWorkspace(f,includeGuest)
}
/** Retry a profile read without asking the learner for their credentials again. */
export async function retryWorkspace(includeGuest=false){
 await openWorkspace(await getClient(),includeGuest)
}
async function drain(){
 const f=await getClient()
 while(learning.dirty&&learning.address){
  const accountId=loadedUid
  if(!accountId||f.uid()!==accountId)throw Error('Account changed. Reload before saving.')
  const snapshot=JSON.stringify(learning.state)
  status('Saving…')
  await f.saveProfile(window.catalog.validateState(JSON.parse(snapshot)),accountId)
  if(loadedUid!==accountId||f.uid()!==accountId)throw Error('Account changed during sync.')
  if(JSON.stringify(learning.state)===snapshot)learning.saved()
 }
 if(loadedUid&&f.uid()===loadedUid)status('Synced')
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
// A background write is best effort. Warn before navigating away from edits
// whose cloud acknowledgement has not arrived, instead of silently losing them.
window.addEventListener('beforeunload',event=>{
 if(learning.address&&learning.dirty){event.preventDefault();event.returnValue=''}
})
document.addEventListener('visibilitychange',()=>{if(document.hidden)attempt()})
window.accountSync={
 flush,
 async reload(){
  clearTimeout(timer)
  await pending?.catch(()=>{})
  await openWorkspace(await getClient())
 },
 async logout(){
  if(learning.dirty)await flush()
  const f=await getClient()
  changingAuth=true
  try{
   await endDeviceSession(f,f.uid())
   await f.logout()
  }catch(e){
   const accountId=f.uid()
   if(accountId)startDeviceSession(f,accountId)
   throw e
  }finally{knownUid=f.uid();changingAuth=false}
  clearTimeout(timer)
  loadedUid=undefined
  newAccountRole=undefined
  learning.leave()
  status('Guest')
 }
}
