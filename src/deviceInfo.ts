/** Browser-reported labels, never a hardware fingerprint or verified identity. */
export type DeviceKind = 'phone' | 'tablet' | 'desktop' | 'other'
export interface DeviceInfo { name: string; kind: DeviceKind; platform: string; browser: string }
export interface DeviceRecord extends DeviceInfo {
 id: string
 nickname?: string
 lastSeen: number | null
 signedOut: boolean
}
export const ACTIVE_WINDOW_MS = 15 * 60_000
export const HEARTBEAT_MS = 5 * 60_000

type ClientHints = { mobile?: boolean; platform?: string; getHighEntropyValues?: (hints: string[]) => Promise<{model?:string}> }
type BrowserInfo = { userAgent: string; userAgentData?: ClientHints; maxTouchPoints?: number }

function cleanModel(value?:string) {
 const model=value?.trim().replace(/[\x00-\x1f\x7f]/g,'').replace(/\s+/g,' ').slice(0,80)
 // Reduced Android user agents expose only "K", not the actual model.
 return model && !/^(K|Android|Linux|Mobile|wv|unknown)$/i.test(model) ? model : undefined
}
export function detectDevice(ua:string, hints?:{mobile?:boolean;platform?:string;model?:string}, touch=0):DeviceInfo {
 const browser = /Edg(?:e|A|iOS)?\//i.test(ua) ? 'Microsoft Edge'
  : /SamsungBrowser\//i.test(ua) ? 'Samsung Internet'
  : /OPR\/|Opera\//i.test(ua) ? 'Opera'
  : /Firefox\/|FxiOS\//i.test(ua) ? 'Firefox'
  : /;\s*wv\)|\bVersion\/4\.0.*Chrome\//i.test(ua) ? 'Android WebView'
  : /Chrome\/|CriOS\//i.test(ua) ? 'Chrome'
  : /Safari\//i.test(ua) ? 'Safari' : 'Browser'
 const os=hints?.platform||''
 if(/Android/i.test(ua)||os==='Android'){
  const tablet=!/Mobile/i.test(ua)&&hints?.mobile!==true
  const model=cleanModel(hints?.model)||cleanModel(/Android[^;)]*;\s*([^;)]+?)(?:\s+Build\/[^;)]+)?[;)]/i.exec(ua)?.[1]?.replace(/\s+Build\/.*$/,''))
  return {name:model||(tablet?'Android tablet':'Android phone'),kind:tablet?'tablet':'phone',platform:'Android',browser}
 }
 if(/iPad/i.test(ua)||(/Macintosh/i.test(ua)&&touch>1))return{name:'iPad',kind:'tablet',platform:'iPadOS',browser}
 if(/iPhone|iPod/i.test(ua))return{name:'iPhone',kind:'phone',platform:'iOS',browser}
 if(/Windows/i.test(ua)||os==='Windows')return{name:'Windows PC',kind:'desktop',platform:'Windows',browser}
 if(/CrOS/i.test(ua)||os==='Chrome OS')return{name:'Chromebook',kind:'desktop',platform:'ChromeOS',browser}
 if(/Macintosh|Mac OS X/i.test(ua)||os==='macOS')return{name:'Mac',kind:'desktop',platform:'macOS',browser}
 if(/Linux|X11/i.test(ua)||os==='Linux')return{name:'Linux computer',kind:'desktop',platform:'Linux',browser}
 return{name:hints?.mobile?'Mobile device':'Unknown device',kind:hints?.mobile?'phone':'other',platform:'Unknown OS',browser}
}
export async function identifyBrowserDevice(nav:BrowserInfo):Promise<DeviceInfo>{
 const hints=nav.userAgentData
 const base=detectDevice(nav.userAgent,hints,nav.maxTouchPoints)
 // Request only the model, if the browser exposes it, for a human-readable
 // Android label. Do not store raw user agents, IPs, or fingerprint attributes.
 if(base.platform!=='Android'||!hints?.getHighEntropyValues)return base
 try{
  const result=await hints.getHighEntropyValues(['model'])
  return detectDevice(nav.userAgent,{mobile:hints.mobile,platform:hints.platform,model:result.model},nav.maxTouchPoints)
 }catch{return base}
}
export function recentlyActive(record:DeviceRecord,now=Date.now()){
 return !record.signedOut&&record.lastSeen!==null&&record.lastSeen<=now+60_000&&now-record.lastSeen<=ACTIVE_WINDOW_MS
}
export function sortDevices(records:DeviceRecord[],currentId:string,now=Date.now()){
 return [...records].sort((a,b)=>Number(b.id===currentId)-Number(a.id===currentId)||
  Number(recentlyActive(b,now))-Number(recentlyActive(a,now))||(b.lastSeen??0)-(a.lastSeen??0))
}
export function relativeActivity(at:number|null,now=Date.now()){
 if(at===null)return 'Not yet reported'
 const min=Math.max(0,Math.floor((now-at)/60_000))
 if(min<1)return 'Just now'
 if(min<60)return min===1?'1 min ago':`${min} min ago`
 const hours=Math.floor(min/60)
 if(hours<24)return hours===1?'1 hour ago':`${hours} hours ago`
 const days=Math.floor(hours/24)
 return days===1?'1 day ago':`${days} days ago`
}
