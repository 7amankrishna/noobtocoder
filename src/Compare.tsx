import {useEffect,useRef,useState} from 'react'
import {X} from 'lucide-react'
import {languages,labels,type Lang,type Recording} from './model'
import {example,topics} from './course'

export default function Compare({i,close,choose}:{i:number;close:()=>void;choose:(l:Lang)=>void}){
 const modal=useRef<HTMLDialogElement>(null)
 const [reports,set]=useState<Partial<Record<Lang,string>>>({})
 useEffect(()=>{
  const dialog=modal.current!
  dialog.showModal()
  const cleanup=languages.map(language=>{
   const worker=new Worker('/worker.js')
   let finished=false
   function finish(text:string){if(finished)return;finished=true;clearTimeout(id);worker.terminate();set(r=>({...r,[language]:text}))}
   const id=setTimeout(()=>finish('Time limit reached'),3000)
   worker.onerror=()=>finish('Worker unavailable')
   worker.onmessage=({data:r}:{data:Recording})=>finish(r.error||r.output||'No output')
   worker.postMessage({language,source:example(language,i),mode:'run',input:''})
   return ()=>{finished=true;clearTimeout(id);worker.terminate()}
  })
  return ()=>{cleanup.forEach(dispose=>dispose());dialog.close()}
 },[i])
 return <dialog className="languages" ref={modal} onCancel={close}>
  <div className="row"><h2>{topics[i]}</h2><div className="spacer"/><button aria-label="Close comparison" onClick={close}><X/></button></div>
  <p>Original lesson programs, each run in its own teaching interpreter. Choosing a language opens your draft for that lesson.</p>
  <div className="comparisons">{languages.map(l=><article key={l}><button onClick={()=>{close();choose(l)}}>{labels[l]} →</button><pre>{example(l,i)}</pre><small>OUTPUT</small><pre className="answer">{reports[l]??'Running…'}</pre></article>)}</div>
 </dialog>
}
