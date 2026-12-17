import {useEffect,useMemo,useRef,useState} from 'react'
import {Check,ArrowRight,ChevronRight,Search} from 'lucide-react'
import {labels,languages,learning,type Lang} from './model'
import {topics,example,guidance} from './course'
import labs from './labs.json'
import {endpoint,submit,allowSend} from './runtime'

type Case={input:string;output:string}
type Lab={title:string;code:string;challenge:string;why:string;expected:string;cases?:Case[]}
function Checkpoint({item,l,pass}:{item:Lab;l:Lang;pass:()=>void}){
 const key='exercise:'+l+':'+item.title
 const [code,edit]=useState(()=>learning.read(key)??item.code),[feedback,show]=useState<string[]>([]),[busy,wait]=useState(false)
 const abort=useRef<AbortController|null>(null)
 useEffect(()=>()=>abort.current?.abort(),[])
 async function check(){
  if(!allowSend(false))return
  const controller=abort.current=new AbortController()
  const lines:string[]=[]
  wait(true);show([])
  try{
   for(const c of item.cases!){
    if(controller.signal.aborted)return
    const r=await submit({language:l,source:code,input:c.input},'run','runtime',controller.signal,()=>{})
    const ok=!r.error&&r.output===c.output
    lines.push('Input '+c.input.trim()+(ok?' · Passed':' · '+(r.error||'Expected '+JSON.stringify(c.output)+' and received '+JSON.stringify(r.output))).slice(0,450))
    show([...lines])
    if(!ok)return
   }
   pass()
  }catch(e){show([String(e)])}finally{wait(false)}
 }
 function change(s:string){edit(s);learning.write(key,s);show([])}
 return <section className="checkpoint">
 <p>Predict the result for input <b>{item.cases![1].input.trim()}</b>. Edit the function, then check the three examples. Output includes a final newline.</p>
 <textarea aria-label="Function exercise" spellCheck={false} disabled={busy} value={code} onChange={e=>change(e.target.value)}/>
 <div className="row"><button className="accent" onClick={busy?()=>abort.current?.abort():check}>{busy?'Stop checks':'Run 3 checks'}</button>
 <button disabled={busy} onClick={()=>change(item.code)}>Restore example</button>
 <button disabled={busy} onClick={()=>window.lab.draft({language:l,source:code,input:item.cases![1].input})}>Try in Syntax in Action</button></div>
 <div role="status">{feedback.map(line=><div key={line}>{line}</div>)}</div>
 </section>
}
const stages:[string,string,number[]][]=[
 ['First programs','Read and change state',[0,1,12,2,17,26,27,42]],
 ['Control flow','Predict each iteration',[3,11,13,14,15,16,18,19,43]],
 ['Functions & data','Organize reusable logic',[4,25,28,29,30,31,5,44]],
 ['Data structures','Choose storage and traversal',[6,7,20,8,9,10,21,22,23,45]],
 ['Design & safety','Handle ownership and failure',[32,33,34,35,46]],
 ['Language tools','Solve realistic problems',[36,37,38,39,47]],
 ['Portfolio','Build, test and explain',[24,40,41,48]]
]
const career:Record<Lang,string>={
 python:'Automation & data processing',java:'Application development',c:'Systems & embedded programming',cpp:'Performance & software design'
}
export default function Roadmap({language}:{language:Lang}){
 const [l,set]=useState<Lang>(()=>languages.find(x=>learning.read('track')===x)||language)
 const [query,search]=useState(''),[pending,filter]=useState(false)
 const [revision,refresh]=useState(0)
 const rows=useMemo<Lab[]>(()=>[...topics.map((title,i)=>{
 const [why,experiment,practice,challenge]=guidance(l,i)
 return {title,why,challenge:[experiment,practice,challenge].join(' '),code:example(l,i),expected:''}
 }),...labs[l]], [l])
 const done=(i:number)=>learning.read('master:'+l+':'+i)==='yes'
 const ids=stages.flatMap(s=>s[2]),completed=ids.filter(done).length
 const next=ids.find(i=>!done(i))??ids.at(-1)!
 const [picked,select]=useState<number|null>(null)
 const matches=(i:number)=>(!pending||!done(i))&&Object.values(rows[i]).join(' ').toLowerCase().includes(query.trim().toLowerCase())
 const found=ids.filter(matches),n=picked!==null&&found.includes(picked)?picked:found.includes(next)?next:found[0]
 const item=rows[n]
 function mark(check=false){
  const v=!check&&done(n)?'no':'yes'
  learning.write('master:'+l+':'+n,v)
  if(n<11)learning.write('done:'+n,v)
  document.dispatchEvent(new Event('lens-save'))
  refresh(revision+1)
 }
 function choose(i:number){
  select(i)
  if(matchMedia('(max-width:700px)').matches)requestAnimationFrame(()=>document.getElementById('labCard')?.scrollIntoView({block:'start'}))
 }
 return <div className="road">
  <div className="roadTop"><div><small>LANGUAGE ROADMAP</small><h2>{career[l]}</h2></div>
  <select aria-label="Roadmap language" value={l} onChange={e=>{const value=e.target.value as Lang;set(value);learning.write('track',value);select(null);search('');filter(false)}}>{languages.map(a=><option key={a} value={a}>{labels[a]}</option>)}</select></div>
  <div className="row"><b>{completed} / {ids.length} complete</b><progress aria-label="Language progress" value={completed} max={ids.length}/>
  <button onClick={()=>{search('');filter(false);choose(next)}}>{completed===ids.length?'Review':'Continue'} · {rows[next].title}<ArrowRight size={15}/></button></div>
  <div className="skillPath">{stages.map(([title,_,group],j)=>{
   const target=group.find(i=>!done(i))
   return <button key={title} onClick={()=>{search('');filter(false);choose(target??group[0])}} aria-current={group.includes(n)?'step':undefined}><b>{target===undefined?'✓':j+1}</b><span>{title}<small>{group.filter(done).length} / {group.length}</small></span></button>
  })}</div>
  <div className="row tools"><Search size={16}/><input aria-label="Search roadmap" placeholder="Search programs" value={query} onChange={e=>search(e.target.value)}/><label><input type="checkbox" checked={pending} onChange={e=>filter(e.target.checked)}/> Unfinished</label></div>
  {!item?<p>No matching programs. <button onClick={()=>{filter(false);search('')}}>Show all</button></p>:<div className="syllabus">
  <div className="units" id="unitList" key={l+query+pending}>{stages.map(([title,sub,group],j)=>{
   const visible=group.filter(matches)
   return visible.length?<details key={j} open={!!query||group.includes(n)}><summary><small>0{j+1}</small> {title}<span>{group.filter(done).length}/{group.length}</span></summary>
    <small>{sub}</small>{visible.map(i=><button key={i} aria-current={i===n?'step':undefined} onClick={()=>choose(i)}>{done(i)?<Check size={15}/>:<ChevronRight size={15}/>}{rows[i].title}</button>)}</details>:null
  })}</div>
  <article id="labCard" key={l+n}><button className="toUnits" onClick={()=>document.getElementById("unitList")?.scrollIntoView({block:"center"})}>↑ All topics</button><small>{labels[l]} · PROGRAM {ids.indexOf(n)+1}</small>
  <h2>{item.title}</h2><p>{item.why}</p>
  {item.cases?<Checkpoint item={item} l={l} pass={()=>mark(true)}/>:<pre><code>{item.code}</code></pre>}
  {item.expected&&<details><summary>Predict the output, then reveal it</summary><pre>{item.expected}</pre></details>}
  <h3>Try it yourself</h3><p>{item.challenge}</p>
  {n===24||n===40||n===41||n===48?<ol><li>Write a sample input and expected result before editing.</li><li>Move reusable logic into a helper file. Test normal, empty and boundary inputs.</li><li>Explain the time and space costs. Save a project copy for review.</li></ol>:null}
  {l==='java'&&!endpoint(false)&&<p>Java runs locally with TeaVM. Some desktop APIs require OpenJDK.</p>}
  <div className="row">
  {n<26&&<button onClick={()=>window.lab.lessonAt(l,n)}>Guided lesson</button>}
  {!item.cases&&<button className="accent" onClick={()=>window.lab.draft({source:item.code,language:l,input:''})}>Try in Syntax in Action</button>}
  <button onClick={()=>mark()}>{done(n)?'✓ Completed':'Mark complete'}</button>
  {found.indexOf(n)<found.length-1&&<button onClick={()=>choose(found[found.indexOf(n)+1])}>Next program →</button>}</div></article></div>}
 </div>
}
