import {useMemo,useState} from 'react'
import {Check,ArrowRight,ChevronRight,Search} from 'lucide-react'
import {labels,languages,learning,type Lang} from './model'
import {topics,example,guidance} from './course'
import labs from './labs.json'
import {endpoint} from './runtime'

const stages:[string,string,number[]][]=[
 ['First programs','Read and change state',[0,1,12,2,17,26,27]],
 ['Control flow','Predict each iteration',[3,11,13,14,15,16,18,19]],
 ['Functions & data','Organize reusable logic',[4,25,28,29,30,31,5]],
 ['Data structures','Choose storage and traversal',[6,7,20,8,9,10,21,22,23]],
 ['Design & safety','Handle ownership and failure',[32,33,34,35]],
 ['Language tools','Solve realistic problems',[36,37,38,39]],
 ['Portfolio','Build, test and explain',[24,40,41]]
]
const career:Record<Lang,string>={
 python:'Automation & data processing',java:'Application development',c:'Systems & embedded programming',cpp:'Performance & software design'
}
export default function Roadmap({language}:{language:Lang}){
 const [l,set]=useState<Lang>(()=>languages.find(x=>learning.read('track')===x)||language)
 const [query,search]=useState(''),[pending,filter]=useState(false)
 const [revision,refresh]=useState(0)
 const rows=useMemo(()=>[...topics.map((title,i)=>{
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
 function mark(){
  const v=done(n)?'no':'yes'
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
  <div className="row tools"><Search size={16}/><input aria-label="Search roadmap" placeholder="Find a topic, function or use case" value={query} onChange={e=>search(e.target.value)}/><label><input type="checkbox" checked={pending} onChange={e=>filter(e.target.checked)}/> Unfinished</label></div>
  {!item?<p>No matching programs. <button onClick={()=>{filter(false);search('')}}>Show all</button></p>:<div className="syllabus">
  <div className="units" key={l+query+pending}>{stages.map(([title,sub,group],j)=>{
   const visible=group.filter(matches)
   return visible.length?<details key={j} open={!!query||group.includes(n)}><summary><small>0{j+1}</small> {title}<span>{group.filter(done).length}/{group.length}</span></summary>
    <small>{sub}</small>{visible.map(i=><button key={i} aria-current={i===n?'step':undefined} onClick={()=>choose(i)}>{done(i)?<Check size={15}/>:<ChevronRight size={15}/>}{rows[i].title}</button>)}</details>:null
  })}</div>
  <article id="labCard" key={l+n}><small>{labels[l]} · PROGRAM {ids.indexOf(n)+1}</small>
  <h2>{item.title}</h2><p>{item.why}</p>
  <pre><code>{item.code}</code></pre>
  {item.expected&&<details><summary>Predict the output, then reveal it</summary><pre>{item.expected}</pre></details>}
  <h3>Try it yourself</h3><p>{item.challenge}</p>
  {n===24||n>=40?<ol><li>Write a sample input and expected result before editing.</li><li>Move reusable logic into a helper file. Test normal, empty and boundary inputs.</li><li>Explain the time and space costs. Save a project copy for review.</li></ol>:null}
  {l==='java'&&!endpoint(false)&&<p>Java execution needs an OpenJDK host. You can still read, predict and edit here.</p>}
  <div className="row">
  {n<26&&<button onClick={()=>window.lab.lessonAt(l,n)}>Guided lesson</button>}
  <button className="accent" onClick={()=>window.lab.draft({source:item.code,language:l,input:''})}>Try in Syntax in Action</button>
  <button onClick={mark}>{done(n)?'✓ Completed':'Mark complete'}</button>
  {found.indexOf(n)<found.length-1&&<button onClick={()=>choose(found[found.indexOf(n)+1])}>Next program →</button>}</div></article></div>}
 </div>
}