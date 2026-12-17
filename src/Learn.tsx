import {lazy,Suspense,useState,useRef,useLayoutEffect} from 'react'
import {ArrowRight,Check,BookOpen} from 'lucide-react'
import {topics,guidance} from './course'
import {labels,learning,type Lang} from './model'
const Compare=lazy(()=>import('./Compare'))
export default function Learn({switchLanguage,language,i,select,transfer,check,shown}:{switchLanguage:(l:Lang)=>void;language:Lang;i:number;select:(i:number)=>void;transfer:()=>void;check:(guess:string)=>Promise<string>;shown:boolean}){
 const list=useRef<HTMLDivElement>(null)
 useLayoutEffect(()=>{
  const menu=list.current
  const item=menu?.querySelector<HTMLElement>('[aria-current=step]')
  if(menu&&item)menu.scrollTop=item.getBoundingClientRect().top-menu.getBoundingClientRect().top-menu.clientHeight/2+item.clientHeight/2
 },[i])
 const [compare,toggle]=useState(false)
 const [text,experiment,practice,challenge]=guidance(language,i)
 const [guess,set]=useState(''),[result,say]=useState(''),[done,tick]=useState(learning.read('master:'+language+':'+i)==='yes')
 const mastered=(n:number)=>learning.read('master:'+language+':'+n)==='yes'
 return <section className="lesson">
 <aside><b><BookOpen/>{labels[language]} course</b><small>{topics.filter((_,n)=>mastered(n)).length} of {topics.length} complete</small>
 <progress value={topics.filter((_,n)=>mastered(n)).length} max={topics.length}/>
 <select aria-label="Lesson" value={i} onChange={e=>select(+e.target.value)}>{topics.map((title,n)=><option value={n} key={n}>{n+1}. {title}</option>)}</select>
 <div ref={list}>{topics.map((title,n)=><button aria-current={i===n?'step':undefined} key={title} onClick={()=>select(n)}>{mastered(n)?<Check/>:<span>{String(n+1).padStart(2,'0')}</span>}{title}</button>)}</div></aside>
 <article><small>LESSON {String(i+1).padStart(2,'0')} / {labels[language].toUpperCase()}</small><h1>{topics[i]}</h1>
 <p>{text}</p>
 <form onSubmit={async e=>{e.preventDefault();say(await check(guess))}}>
 <label htmlFor="guess">What will the first line print?</label><div><input id="guess" value={guess} onChange={e=>set(e.target.value)} placeholder="Your prediction"/><button className="primary">Check &amp; watch</button></div>
 <p role="status">{result}</p></form>
 <div className="actions"><button onClick={transfer}>Try in Syntax in Action <ArrowRight/></button><button onClick={()=>toggle(true)}>Compare languages</button></div>
 {compare&&<Suspense fallback={<p>Loading…</p>}><Compare i={i} choose={switchLanguage} close={()=>toggle(false)}/></Suspense>}
 {shown&&<small>Follow the highlighted line below. Click an output value to revisit its print.</small>}
 </article>
 <article className="assignment"><small>LAB NOTES</small><h3>Change one thing</h3><p>{experiment} {practice}</p><h3>Your challenge</h3><p>{challenge}</p><button onClick={()=>{
  const v=done?'no':'yes';learning.write('master:'+language+':'+i,v);if(i<11)learning.write('done:'+i,v);tick(!done)
 }}>{done?'✓ Completed':'Mark complete'}</button>{i<topics.length-1&&<button onClick={()=>select(i+1)}>Next lesson <ArrowRight/></button>}</article>
 </section>
}
