import {useEffect,useState} from 'react'
import {Check,Monitor,Smartphone,Tablet,HelpCircle,RefreshCw,Pencil,ShieldCheck,LogIn} from 'lucide-react'
import {currentDevice,refreshDeviceSession} from '../deviceSessions'
import {recentlyActive,relativeActivity,sortDevices,type DeviceInfo,type DeviceRecord} from '../deviceInfo'
import {navigateTo} from '../router'
import {Button} from '../components/ui/Primitives'

function DeviceIcon({kind}:{kind:DeviceInfo['kind']}){
 const Icon=kind==='phone'?Smartphone:kind==='tablet'?Tablet:kind==='desktop'?Monitor:HelpCircle
 return <Icon size={22} strokeWidth={1.75}/>
}
type LocalDevice=ReturnType<typeof currentDevice>
export function ConnectedDevices({account}:{account:string}){
 const [local,setLocal]=useState<LocalDevice>()
 const [records,setRecords]=useState<DeviceRecord[]>([])
 const [loaded,setLoaded]=useState(false)
 const [cached,setCached]=useState(false)
 const [error,setError]=useState('')
 const [revision,refresh]=useState(0)
 const [now,setNow]=useState(Date.now)
 const [editing,setEditing]=useState(false)
 const [name,setName]=useState('')
 const [renaming,setRenaming]=useState(false)
 const [nameError,setNameError]=useState('')
 useEffect(()=>{
  let alive=true,unsubscribe:(()=>void)|undefined
  setRecords([]);setLocal(undefined);setError('');setLoaded(false);setCached(false);setEditing(false)
  if(!account)return
  async function load(){
   try{
    const f=await import('../firebase')
    await f.ready()
    if(!alive)return
    const uid=f.uid()
    if(!uid||f.email()!==account)throw Error('Your account changed.')
    setLocal(currentDevice(uid))
    unsubscribe=f.watchDevices(uid,(items,fromCache)=>{
     if(!alive)return
     setRecords(items);setCached(fromCache);setLoaded(true);setError('')
     setLocal(currentDevice(uid))
    },e=>{
     if(!alive)return
     setError(e.message);setLoaded(true)
    })
    // A retry requests a new registration, but must never block the list.
    if(revision)void refreshDeviceSession(uid)
   }catch(e){if(alive){setError(e instanceof Error?e.message:'Could not read devices.');setLoaded(true)}}
  }
  void load()
  const interval=window.setInterval(()=>setNow(Date.now()),30_000)
  return()=>{alive=false;unsubscribe?.();window.clearInterval(interval)}
 },[account,revision])

 if(!account)return <section className="pref-section"><header><h2>Signed-in devices</h2></header>
  <div className="device-empty"><ShieldCheck size={22}/><p>Sign in to see devices connected to your account and their last activity.</p>
   <Button variant="primary" size="sm" onClick={()=>navigateTo('/login')}><LogIn size={15}/> Log in</Button>
  </div>
 </section>

 const thisRecord=records.find(r=>r.id===local?.id)
 const others=sortDevices(records.filter(r=>r.id!==local?.id),local?.id??'',now)
 const activeCount=records.filter(r=>recentlyActive(r,now)).length
 async function saveName(){
  if(!local||renaming||!thisRecord)return
  setRenaming(true);setNameError('')
  // Firestore queues offline writes. Avoid leaving the rename action pending.
  if(!navigator.onLine){setRenaming(false);setNameError('Connect to the internet to save this name.');return}
  try{
   const f=await import('../firebase')
   if(f.uid()!==local.accountId||f.email()!==account)throw Error('Account changed.')
   // A network stall must not leave the device-name form blocked.
   let timeout:ReturnType<typeof setTimeout>|undefined
   try { await Promise.race([f.renameDevice(local.accountId,local.id,name),new Promise<never>((_,reject)=>{timeout=setTimeout(()=>reject(Error('Timed out')),6000)})]) }
   finally { if(timeout)clearTimeout(timeout) }
   setEditing(false)
  }catch{setNameError('Device name was not confirmed. Check the connection and retry.')}
  finally{setRenaming(false)}
 }
 function renderDevice(info:DeviceInfo,record:DeviceRecord|undefined,isCurrent:boolean){
  const displayName=record?.nickname||info.name
  const recent=record?recentlyActive(record,now):false
  return <article className="device-row" key={isCurrent?'current':record?.id}>
   <span className={'device-icon'+(isCurrent?' device-icon-current':'')}><DeviceIcon kind={info.kind}/></span>
   <div className="device-main">
    <div className="device-name"><strong>{displayName}</strong>{isCurrent&&<span className="device-current"><Check size={12}/> This device</span>}</div>
    <small>{info.platform} · {info.browser}</small>
    <div className="device-activity">
     {record?.signedOut?<span className="device-status">Signed out</span>:recent?<span className="device-status device-status-active"><i/> Active recently</span>:isCurrent&&!record?<span className="device-status">Not yet synced</span>:null}
     {record?.lastSeen!=null?<span title={new Date(record.lastSeen).toLocaleString()}>Last active {relativeActivity(record.lastSeen,now)} · <time dateTime={new Date(record.lastSeen).toISOString()}>{new Date(record.lastSeen).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})}</time></span>:isCurrent?<span>Waiting for first activity report</span>:<span>Last active time unavailable</span>}
    </div>
   </div>
   {isCurrent&&record&&!editing&&<button className="device-edit" type="button" aria-label="Rename this device" title="Rename this device" onClick={()=>{setName(record.nickname||info.name);setNameError('');setEditing(true)}}><Pencil size={16}/></button>}
  </article>
 }
 return <section className="pref-section device-section" aria-label="Signed-in devices">
  <header className="device-heading">
   <div><h2>Signed-in devices</h2><p title={account}>{account}</p></div>
   <button className="device-edit" aria-label="Refresh device list" title="Refresh device list" type="button" onClick={()=>{setNow(Date.now());refresh(n=>n+1)}}><RefreshCw size={17}/></button>
  </header>
  {loaded&&!error&&<div className="device-list-summary"><span><ShieldCheck size={15}/> {records.length} {records.length===1?'device':'devices'} recorded{records.length===50?' (latest 50)':''}</span><span>{activeCount} active recently</span></div>}
  {local&&renderDevice(thisRecord||local.device,thisRecord,true)}
  {editing&&<form className="device-rename" onSubmit={e=>{e.preventDefault();void saveName()}}>
   <label htmlFor="device-nickname">Device name</label><input id="device-nickname" maxLength={60} value={name} onChange={e=>setName(e.target.value)} placeholder={local?.device.name}/>
   <div><Button size="sm" variant="primary" type="submit" disabled={renaming}>Save name</Button><Button size="sm" variant="ghost" type="button" onClick={()=>setEditing(false)} disabled={renaming}>Cancel</Button></div>
   {nameError&&<small role="alert">{nameError}</small>}
  </form>}
  {error?<p className="device-message" role="status">Device activity is unavailable. Check your connection or ask the administrator to enable device tracking. Your account remains signed in.</p>
   :!loaded?<p className="device-message" role="status">Loading device activity…</p>
   :<>{cached&&<p className="device-message">Showing the last available device list. Activity may have changed.</p>}
    <div className="device-other-label">Other devices</div>
    {others.length?others.map(record=>renderDevice(record,record,false)):<p className="device-message">No other devices recorded yet. Open CodeLook on another signed-in browser or device to see it here.</p>}
   </>}
  <p className="device-note">Names are browser-reported or chosen by you. Active recently means CodeLook reported activity in the last 15 minutes. This is a recent-activity list, not a guarantee of a live login.</p>
 </section>
}
