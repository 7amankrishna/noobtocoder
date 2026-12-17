import Structures from "./Structures"
import {useState,useEffect,useRef} from 'react'
import {House,BookOpen,Braces,Folder,GitCompare,FunctionSquare,Route,School,UserRound,PanelLeft,Search,Settings,MessageCircle,SquareTerminal,Target,GraduationCap,Network,ArrowRight,ClipboardList} from 'lucide-react'
import {labels,languages,learning,type Lang,type Program} from './model'
import Compare from './Compare'
import {topics} from './course'
import type {Page} from './Mobile'
import {submit} from './runtime'

export const loop='numbers = [2, 4, 6, 8]\ntotal = 0\n\nfor n in numbers:\n    total += n\n\nprint(total)'
type Props={page:Page;go:(p:Page)=>void;studio:(i:number)=>void;settings:()=>void;lang:Lang;open:(p:Program)=>void;graph:()=>void;save:()=>void;lesson:(n:number)=>void}
export function Desktop({page,go,studio,settings,lang,open,graph,save,lesson}:Props){
 const [compare,setCompare]=useState(false)
 const [mini,collapse]=useState(learning.read('rail:'+page)==='1'||(matchMedia('(max-width:1220px)').matches||page==='lab')&&learning.read('rail:'+page)!=='0')
 const structures=useRef<HTMLDialogElement>(null),palette=useRef<HTMLDialogElement>(null),explorer=useRef<HTMLDialogElement>(null)
 const [query,search]=useState('')
 const commands:[string,typeof House,()=>void,Page?,string?][]=[
 ['Home',House,()=>go('home'),'home','Workspace'],['Learn Programming',BookOpen,()=>go('course'),'course'],['Syntax in Action',Braces,()=>go('lab'),'lab'],
 ['Practice problems',Target,()=>studio(1),undefined,'Practice'],['Saved programs',Folder,()=>studio(2)],['Compare languages',GitCompare,()=>setCompare(true)],['Function Explorer',FunctionSquare,()=>explorer.current?.showModal()],
 ['Roadmaps',Route,()=>studio(0),undefined,'Learning'],['Loop walkthrough',SquareTerminal,()=>open({language:'python',source:loop,input:''})],["Data structures",Network,()=>structures.current?.showModal()],["Dijkstra lab",Network,graph],['Tutor',MessageCircle,()=>studio(4)],
 ['Classes',School,()=>studio(6),undefined,'Classroom'],['Assignments & grades',ClipboardList,()=>{go('home');setTimeout(()=>document.getElementById('agenda')?.scrollIntoView({block:'center'}),80)}],
 ['Settings',Settings,settings,undefined,'Account'],['Profile',UserRound,()=>go('profile'),'profile'],[learning.address||'Log in to sync',GraduationCap,()=>learning.address?studio(5):(location.hash='/login')]]
 const choices=commands.concat(topics.map((name,i)=>[labels[lang]+' / '+name,BookOpen,()=>lesson(i)] as typeof commands[number])).filter(([name])=>name.toLowerCase().includes(query.toLowerCase()))
 function show(){search('');palette.current?.showModal()}
 function choose(fn:()=>void){palette.current?.close();fn()}
 useEffect(()=>{
  function handle(e:KeyboardEvent){
   if(matchMedia('(max-width:800px)').matches||!(e.metaKey||e.ctrlKey)||document.querySelector('dialog[open]'))return
   if(e.key.toLowerCase()==='k'){e.preventDefault();show()}
   if(e.key.toLowerCase()==='s'&&(page==='course'||page==='lab')){e.preventDefault();save()}
  }
  window.addEventListener('keydown',handle)
  return ()=>window.removeEventListener('keydown',handle)
 })
 return <><aside className={'railNav '+(mini?'compact':'')} aria-label="Desktop workspace">
 <button className="brandToggle" title="Toggle navigation" aria-label="Toggle navigation" aria-expanded={!mini} onClick={()=>{collapse(!mini);learning.write('rail:'+page,mini?'0':'1')}}><img alt="" src="/mark.svg"/><span>CodeLens</span><PanelLeft/></button>
 {commands.map(([title,Icon,fn,key,group])=><div key={title} className={group?'group':''}>{group&&<small>{group}</small>}<button onClick={fn} title={title} aria-label={title} aria-current={page===key?'page':undefined}><Icon/><span>{title}</span></button></div>)}
 </aside>
 <div className="crumb"><button onClick={show}><Search/>Search workspace <kbd>Ctrl K</kbd></button><span>{commands.find(a=>a[3]===page)?.[0]} {page==='lab'||page==='course'?' / '+labels[lang]:''}</span></div>
 {compare&&<Compare i={Number(learning.read('resume:'+lang))||0} close={()=>setCompare(false)} choose={l=>window.lab.lessonAt(l,Number(learning.read('resume:'+lang))||0)}/>}
 <dialog ref={palette} className="command"><input autoFocus placeholder="Search tools and lessons" value={query} onChange={e=>search(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&choices.length){e.preventDefault();e.stopPropagation();choose(choices[0][2])}}}/>
 {choices.map(([title,Icon,fn])=><button key={title} onClick={()=>choose(fn)}><Icon/>{title}</button>)}{!choices.length&&<p>No matching tool or lesson.</p>}</dialog>
 <dialog ref={structures} className="functions"><Structures close={()=>structures.current?.close()}/></dialog><dialog ref={explorer} className="functions"><Functions lang={lang} close={()=>explorer.current?.close()} open={p=>{explorer.current?.close();open(p)}}/></dialog></>
}

const catalog=[
 ['Absolute value','-12','Return the distance from zero.','abs(x)','Math.abs(x)','abs(x)','std::abs(x)'],
 ['Square root','81','Return the nonnegative square root.','math.sqrt(x)','Math.sqrt(x)','sqrt(x)','std::sqrt(x)'],
 ['Power','3, 4','Raise x to the power y.','pow(x, y)','Math.pow(x, y)','pow(x, y)','std::pow(x, y)'],
 ['Minimum','7, 3','Select the smaller argument.','min(x, y)','Math.min(x, y)','fmin(x, y)','std::min(x, y)'],
 ['Maximum','8, 12','Select the larger argument.','max(x, y)','Math.max(x, y)','fmax(x, y)','std::max(x, y)'],
 ['Length','CodeLens','Count characters in an ASCII string.','len(x)','x.length()','strlen(x)','std::string(x).size()']
]
function Functions({lang,open,close}:{lang:Lang;open:Props['open'];close:()=>void}){
 const [l,set]=useState(lang),[i,pick]=useState(0),[raw,input]=useState(catalog[0][1]),[filter,search]=useState(''),[out,result]=useState('')
 const job=useRef<AbortController|null>(null)
 function clear(){job.current?.abort();result('')}
 useEffect(()=>()=>job.current?.abort(),[])
 const row=catalog[i],col=3+languages.indexOf(l),text=i===5,values=raw.split(',').map(s=>s.trim())
 const valid=text?/^[ -~]{0,100}$/.test(raw):values.length===(i>=2?2:1)&&values.every(x=>/^-?(0|[1-9]\d{0,4})$/.test(x))&&(i!==1||+raw>=0)&&(i!==2||(+values[1]>=0&&+values[1]<=12))
 const expr=row[col].replace(/\b[xy]\b/g,k=>text?JSON.stringify(raw):values[k==='x'?0:1]||'0')
 const source={python:'import math\nprint('+expr+')',java:'public class Main {\n  public static void main(String[] args) {\n    System.out.println('+expr+');\n  }\n}',cpp:'#include <iostream>\n#include <algorithm>\n#include <string>\n#include <cmath>\nint main() {\n  std::cout << '+expr+' << std::endl;\n}',c:'#include <stdio.h>\n#include <stdlib.h>\n#include <math.h>\n#include <string.h>\nint main(void) {\n  printf("%g\\n", (double)('+expr+'));\n  return 0;\n}'}[l]
 const program={language:l,source,input:''}
 async function run(){
  clear();const c=job.current=new AbortController()
  try{const r=await submit(program,'run','teaching',c.signal,result);if(!c.signal.aborted)result(r.error||r.output)}catch(e){if(!c.signal.aborted)result(String(e))}
 }
 return <><header><b>Function Explorer</b><button onClick={()=>{clear();close()}}>Close</button></header><section>
 <aside><select aria-label="Function language" value={l} onChange={e=>{clear();set(e.target.value as Lang)}}>{languages.map(v=><option key={v} value={v}>{labels[v]}</option>)}</select>
 <input placeholder="Find a function" value={filter} onChange={e=>search(e.target.value)}/>
 {catalog.map((r,j)=>(r[0]+r[col]).toLowerCase().includes(filter.toLowerCase())&&<button key={j} aria-pressed={i===j} onClick={()=>{pick(j);clear();input(r[1])}}>{r[0]}</button>)}</aside>
 <article><small>{labels[l]} / {row[0]}</small><h2>{row[col]}</h2><p>{row[2]}</p><pre>{valid?source:'Check the arguments to continue.'}</pre><button disabled={!valid} onClick={()=>open(program)}>Open in lab <ArrowRight/></button></article>
 <article><label>{text?'ASCII text':i>=2?'Integers · x, y':'Integer · x'}<input value={raw} onChange={e=>{clear();input(e.target.value)}}/></label>{!valid&&<p>{text?'Use up to 100 printable ASCII characters.':'Use up to five digits per integer. Square roots need a nonnegative value. Exponents range from 0 to 12.'}</p>}
 <button className="primary" disabled={!valid} onClick={run}>Run locally</button><pre aria-live="polite">{out}</pre></article></section></>
}
