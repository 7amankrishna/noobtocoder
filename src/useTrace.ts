import {submit,type Operation,type Engine} from './runtime'
import {useEffect,useMemo,useRef,useState} from 'react'
import {usePreferences} from './preferences'
import {blank,indexTrace,type Program,type Recording} from './model'

export function useTrace(engine:Engine){
 const {playbackSpeed,autoplay}=usePreferences()
 const [phase,progress]=useState('')
 const [data,set]=useState<Recording>(blank),[at,seek]=useState(0),[playing,play]=useState(false),[busy,wait]=useState(false),[speed,rate]=useState(playbackSpeed),[points,mark]=useState<number[]>([])
 const kill=useRef<()=>void>(()=>{}),events=data.events,total=events.length,s=events[at-1]
 const index=useMemo(()=>indexTrace(events),[events])
 function jump(n:number){play(false);seek(Math.min(total,Math.max(n,0)))}
 function stop(){kill.current();wait(false);play(false)}
 function clear(full=false){stop();set(blank);seek(0);if(full)mark([])}
 function run(p:Program,mode:Operation='trace',onFinish?:(r:Recording)=>void){
  clear();wait(true)
  const controller=new AbortController()
  kill.current=()=>controller.abort()
  submit(p,mode,engine,controller.signal,progress).then(r=>{
   if(controller.signal.aborted)return
   wait(false);set(r)
   if(r.error)seek(r.events.length)
   else if(mode==='preview'){
    const prints=r.events.filter(x=>x.eventType==='output')
    seek(prints[1]?.step||prints[0]?.step||0)
   }else if(mode==='trace'&&r.events.length){seek(1);play(autoplay&&!points.includes(r.events[0].sourceLine))}
   onFinish?.(r)
  }).catch(e=>{
   if(controller.signal.aborted)return
   const failure={...blank,error:String(e)}
   set(failure);wait(false);onFinish?.(failure)
  })
 }
 useEffect(()=>()=>kill.current(),[])
 function breakAt(i:number){const e=events[i];return e&&points.includes(e.sourceLine)&&(e.sourceLine!==events[i-1]?.sourceLine||e.eventType==='iteration')}
 function nextBreak(){const n=events.findIndex((_,i)=>i>=at&&breakAt(i));jump(n<0?total:n+1)}
 useEffect(()=>{
  if(!playing)return
  if(at>=total){play(false);return}
  const id=setTimeout(()=>{
   if(breakAt(at))play(false)
   seek(at+1)
  },(s?.eventType==='read'?490:840)/speed)
  return ()=>clearTimeout(id)
 },[at,playing,speed,points,total])
 function toggle(){if(at===total)seek(0);play(!playing)}
 function stepOver(out=false){
  const depth=(s?.stackFrames.length||1)-(out?1:0)
  let i=at
  while(i<total&&events[i].stackFrames.length>depth)i++
  jump(i+1)
 }
 function iteration(dir:number){
  const pass=dir>0?index.passes.find(p=>p.at>at):index.passes.findLast(p=>p.at<at)
  jump(pass?.at??(dir>0?total:0))
 }
 return {phase,data,events,total,at,s,jump,playing,busy,speed,rate,points,stop,clear,run,toggle,nextBreak,stepOver,iteration,index,
 pause:()=>play(false),point:(n:number)=>mark(a=>a.includes(n)?a.filter(x=>x!==n):[...a,n]),
 output:total?index.output.slice(0,index.ends[at]):data.output}
}
export type Trace=ReturnType<typeof useTrace>
