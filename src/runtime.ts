import {blank,type Lang,type Program,type Recording} from './model'
import {nativeResult,outputOnly,type Result} from './native'

export type Engine='runtime'|'teaching'
export type Operation='trace'|'run'|'preview'
export const builds:Record<Lang,{runtime:string;local:string}>={
 python:{runtime:'CPython 3.11',local:'CPython 3.13 · WASI'},
 java:{runtime:'OpenJDK 17',local:'OpenJDK · host needed'},
 c:{runtime:'GCC 12 · C17',local:'Clang · C11 WASI'},
 cpp:{runtime:'G++ 12 · C++20',local:'Clang · C++17 WASI'}
}
export function endpoint(trace:boolean):string{
 return (trace?window.TRACE_API:window.RUN_API)||import.meta.env.VITE_EXECUTION_ORIGIN||''
}
export function runtimeLabel(l:Lang){
 return endpoint(false)?builds[l].runtime:builds[l].local
}
export function allowSend(trace:boolean){
 const base=endpoint(trace)||endpoint(false)
 return !base||confirm('Execute in a disposable sandbox? This sends your program and input to '+base+'.')
}
export async function submit(p:Program,mode:Operation,engine:Engine,signal:AbortSignal,progress:(s:string)=>void):Promise<Recording>{
 const teaching=engine==='teaching',tracing=mode!=='run',lang=p.language
 const url=teaching?'':endpoint(tracing)||endpoint(false)
 if(teaching&&Object.keys(p.files||{}).length)return {...blank,error:'Select Runtime to execute a multi-file project.'}
 if(!teaching&&!url&&lang==='java')return {...blank,error:'OpenJDK needs an execution host. This site has not checked your Java syntax. Connect the isolated service using VITE_EXECUTION_ORIGIN, or select Teaching for basic examples.'}
 if(url){
  const detailed=tracing&&!!endpoint(true)
  progress('Starting isolated '+builds[lang].runtime+'…')
  const res=await fetch(url+(detailed?'/trace':'/run'),{method:'POST',headers:{'Content-Type':'application/json'},redirect:'error',credentials:'omit',
   body:JSON.stringify({language:lang,source:p.source,input:p.input,files:p.files}),signal:AbortSignal.any([signal,AbortSignal.timeout(22000)])})
  const r:Result=await res.json()
  if(!res.ok)throw Error(r.error||'Execution service returned '+res.status)
  if(detailed)return nativeResult(r,p.source.split('\n').length)
  return tracing?outputOnly(r,'Output only · this service has no debugger endpoint.'):{...blank,output:r.output,error:r.error,diagnostics:r.stderr}
 }
 return new Promise((resolve,reject)=>{
  const w=teaching?new Worker('/worker.js'):new Worker(new URL('./wasi.worker.js',import.meta.url),{type:'module'})
  let id:number
  function end(){clearTimeout(id);w.terminate();signal.removeEventListener('abort',abort)}
  function abort(){end();reject(Error('Cancelled'))}
  signal.addEventListener('abort',abort,{once:true})
  function limit(ms:number){clearTimeout(id);id=window.setTimeout(()=>{end();reject(Error('Timeout · worker stopped. Check the loop or shorten the program.'))},ms)}
  progress(teaching?'Recording teaching steps…':'Loading '+builds[lang].local+'…')
  limit(teaching?3000:45000)
  w.onerror=e=>{end();reject(Error(e.message||'Runtime worker unavailable'))}
  w.onmessage=({data:r})=>{
   if(r.phase){progress(r.phase==='running'?'Executing…':'Compiling and linking…');limit(r.phase==='running'?5000:18000);return}
   end()
   try{
    if(teaching){
     if(r.error)r.error='Teaching mode · '+r.error+' Switch to Runtime for language diagnostics.'
     resolve(r)
    }else if(tracing&&lang==='python')resolve(nativeResult(r,p.source.split('\n').length))
    else if(tracing)resolve(outputOnly(r,'Partial trace · actual output writes only. Lines and locals require GDB.'))
    else resolve({...blank,output:r.output,error:r.error,diagnostics:r.stderr})
   }catch(e){reject(e)}
  }
  w.postMessage({...p,mode:tracing?'trace':'run',trace:tracing})
 })
}