import {AccountLink} from './Auth'
import {useState,useEffect} from 'react'
import {Braces,House,BookOpen,SquareTerminal,School,UserRound,ArrowRight,ChevronRight,FolderOpen,Route,Settings,CheckCircle2,Circle,ClipboardList,MessageSquareText,Moon,Sun,GraduationCap} from 'lucide-react'
import {labels,languages,learning,type Lang} from './model'
import {topics,guidance} from './course'

export type Page='welcome'|'home'|'profile'|'course'|'lab'
export function currentPage():Page{
 const hash=location.hash.split('/')[1]
 if(hash==='learn')return 'course'
 if(hash==='home'||hash==='profile'||hash==='welcome')return hash
 return !location.hash&&(!learning.read('v3-mode')||!!learning.read('started'))&&matchMedia('(max-width:800px)').matches?learning.read('started')?'home':'welcome':'lab'
}
type Props={page:Page;lang:Lang;go:(page:Page)=>void;studio:(i:number)=>void;lesson:(l:Lang,i:number)=>void;settings:()=>void;dark:boolean;theme:()=>void}
export function Dock({page,go,studio}:Pick<Props,'page'|'go'|'studio'>){
 const teacher=learning.read('role')==='teacher'
 const items:[string,typeof House,Page|number][]=teacher?
 [['Home',House,'home'],['Classes',School,6],['Lab',SquareTerminal,'lab'],['Reviews',ClipboardList,6],['Profile',UserRound,'profile']]:
 [['Home',House,'home'],['Learn',BookOpen,'course'],['Lab',SquareTerminal,'lab'],['Classes',School,6],['Profile',UserRound,'profile']]
 return <nav className="dock" aria-label="Mobile navigation">{items.map(([name,Icon,target])=>
 <button key={name} aria-current={page===target?'page':undefined} onClick={()=>{
 if(name==='Reviews'){go('home');setTimeout(()=>document.getElementById('agenda')?.scrollIntoView(),50)}
 else if(typeof target==='number')studio(target)
 else go(target)
 }}><Icon/>{name}</button>)}</nav>
}
const resume=(l:Lang)=>{
 const n=Number(learning.read('resume:'+l))
 return Number.isInteger(n)&&topics[n]?n:0
}
export function lastLesson(l:Lang){
 const n=resume(l)
 if(learning.read('master:'+l+':'+n)!=='yes')return n
 const next=topics.findIndex((_,j)=>learning.read('master:'+l+':'+j)!=='yes')
 return next<0?n:next
}
function Agenda({studio,teacher}:{studio:Props['studio'];teacher:boolean}){
 const [updates,display]=useState<{title:string;text:string;date:number;room:string}[]>([])
 const [message,set]=useState(''),[entries,rows]=useState<{title:string;detail:string;room:string;id:string}[]>([])
 const [tick,refresh]=useState(0)
 useEffect(()=>{
  let live=true
  async function load(){
   const f=await import('./firebase')
   if(!live||!f.uid())return
   const data:typeof entries=[],news:typeof updates=[]
   set('Checking your classes…')
   for(const key of learning.state.rooms){
    if(!live)return
    const base='rooms/'+key
    const room=await f.read(base)
    if(!room||teacher!==(room.owner===f.uid()))continue
    const list=await f.list(base+'/tasks')
    const announcements=await f.list(base+'/notices')
    for(const item of announcements){
     const note=JSON.parse(item.data.body)
     if(Number.isFinite(note.date))news.push({title:String(room.title),text:String(note.text),date:note.date,room:key})
    }
    for(const item of list){
     if(!live)return
     const ref=base+'/tasks/'+item.key
     const task=JSON.parse(item.data.body)
     let detail=task.due?'Due '+new Date(task.due).toLocaleString():'Open'
     if(teacher){
      const [answers,reviews]=await Promise.all([f.list(ref+'/answers'),f.list(ref+'/reviews')])
      const graded=new Map(reviews.map(r=>[r.key,JSON.parse(r.data.body).revision]))
      detail=answers.length+' submitted · '+answers.filter(a=>graded.get(a.key)!==a.data.version).length+' to review'
     }else{
      const [a,r]=await Promise.all(['answers','reviews'].map(p=>f.read(ref+'/'+p+'/'+f.uid())))
      const g=r&&JSON.parse(r.body)
      if(a)detail=g?.revision===a.version?'Graded · '+g.score+'/100 · '+g.comment:'Submitted · revision '+a.version
      else if(Date.parse(task.due)<Date.now())detail='Overdue · '+detail
     }
     data.push({title:String(task.title),detail:room.title+' · '+detail,room:key,id:item.key})
    }
   }
   if(live){display(news.sort((a,b)=>b.date-a.date));rows(data);set(data.length?'':'No assignments in these classes yet.')}
  }
  if(learning.address&&learning.state.rooms.length)load().catch(()=>{if(live)set('Could not refresh all classes. Check your connection or open Classes.')})
  return ()=>{live=false}
 },[tick,teacher])
 return <section id="agenda"><h2>{teacher?'Submissions to review':'Assignments & feedback'}</h2>
 {learning.address&&learning.state.rooms.length>0&&<button onClick={()=>refresh(tick+1)}>Refresh from Firebase</button>}
 <p role="status">{message||(!learning.address?'Sign in to see class activity.':!learning.state.rooms.length?'Join or create a class to see assignments.':'')}</p>
 {entries.map(e=><button className="entry" key={e.room+e.id} onClick={()=>{classTarget.current=e;studio(6)}}><ClipboardList/><span>{e.title}<small>{e.detail}</small></span><ChevronRight/></button>)}
 {updates.length>0&&<details className="updates"><summary>Class announcements · {updates.length}</summary>{updates.map((u,i)=><button key={i} className="entry" onClick={()=>{classTarget.current={room:u.room,id:''};studio(6)}}><span>{u.title}<small>{new Date(u.date).toLocaleString()}</small>{u.text}</span></button>)}</details>}
 <button className="entry" onClick={()=>studio(6)}><School/>{teacher?'Manage classes':'My classes'}<ChevronRight/></button></section>
}
export const classTarget:{back?:{room:string;id:string;title:string;user:string;description:string;hint?:string;due?:string;cases:{input:string;output:string}[]};current?:{room:string;id:string}}={}
export default function Mobile({page,lang,go,studio,lesson,settings,dark,theme}:Props){
 const [l,choose]=useState(lang),[teacher,setRole]=useState(learning.read('role')==='teacher')
 const [step,advance]=useState(0)
 const [position,seek]=useState(3)
 const [amount,add]=useState(7)
 const n=lastLesson(l),done=topics.filter((_,i)=>learning.read('master:'+l+':'+i)==='yes').length
 const state=learning.state as typeof learning.state & {projects:unknown[];solved:number[]}
 const profile=page==='profile',intro=page==='welcome'
 const date=new Date()
 const preferences=<><h2>Workspace</h2><div className="options">{['Student','Teacher'].map((r,i)=><button key={r} aria-pressed={teacher===!!i} onClick={()=>{setRole(!!i);learning.write('role',r.toLowerCase())}}>{r}</button>)}</div>
 <h2>Learning language</h2><div className="options">{languages.map(x=><button key={x} aria-pressed={l===x} onClick={()=>{choose(x);learning.write('v2-lang',x)}}>{labels[x]}</button>)}</div></>
 return <main className={'mobilePage '+(intro?'landing':profile?'preferences':'agendaPage')}>
 <div className="mobileHead"><span className="wordmark"><img src="/mark.svg" alt=""/>CodeLens</span><AccountLink mobile/><button onClick={theme} aria-label="Change theme">{dark?<Sun/>:<Moon/>}</button></div>
 {intro?<div className="intro">{!step?<><h1>Understand code.<br/><em>Not just syntax.</em></h1><p>Follow each instruction, watch values change and see how your program gets its answer.</p>
 <div className="onboarding desktopOnly"><small>Python · Step {position} / 3</small>
 <pre>{['value = 4','value += '+amount,'print(value)'].map((line,i)=><code key={i} aria-current={position===i+1?'step':undefined}>{i+1}     {line}</code>)}</pre>
 <div><button disabled={position===1} onClick={()=>seek(position-1)}>Previous</button>
 <span>{position===1?'value = 4':position===2?'4 + '+amount+' → '+(4+amount):'Output  '+(4+amount)}</span>
 <button onClick={()=>seek(position%3+1)}>{position===3?'Replay':'Next'}</button></div></div>
 <div className="formula">{['Input','Logic','Output'].map((k,j)=><div key={k}><small>{k}</small>{j===1?<button aria-label="Change the amount added" onClick={()=>add(amount%9+1)}>+ {amount}</button>:<b>{j===0?4:4+amount}</b>}</div>)}</div><small>Change the middle value to try another sum.</small>
 <button className="solid" onClick={()=>advance(1)}>Get started <ArrowRight/></button>
 <button onClick={()=>learning.address?studio(5):(location.hash='/login')}>{learning.address?'Cloud save & account':'Log in to sync progress'}</button><button className="desktopOnly" onClick={()=>go('lab')}>Explore as guest <ArrowRight/></button><button onClick={()=>studio(0)}>My learning</button></>:<><h1>Make it your own.</h1>{preferences}<p>You can change these preferences in Profile. Class permissions depend on who created the class.</p><button className="solid" onClick={()=>go('home')}>Continue <ArrowRight/></button></>}</div>:
 profile?<><div className="personal"><h1>Profile & settings</h1><p>{learning.address||'Guest · This browser'}</p>
 <button className="entry" onClick={()=>studio(5)}><UserRound/>{learning.address?'Cloud save & account':'Account & backups'}<ChevronRight/></button>
 {!learning.address&&<a className="profileLogin" href="#/login">Log in to sync your progress</a>}{preferences}
 <button className="entry desktopOnly"  onClick={()=>go('welcome')}><House/>Welcome & setup<ChevronRight/></button></div><div className="progressList"><h2>Lesson progress</h2>
 {languages.map(x=>{
 const count=topics.filter((_,i)=>learning.read('master:'+x+':'+i)==='yes').length
 return <button key={x} className="entry" onClick={()=>lesson(x,lastLesson(x))}><BookOpen/><span>{labels[x]} · {count} / {topics.length}<small>{topics[lastLesson(x)]}</small></span><ChevronRight/></button>
 })}
 <h2>Tools</h2>
 <button className="entry" onClick={settings}><Settings/>Editor size & motion<ChevronRight/></button>
 <button className="entry" onClick={()=>studio(2)}><FolderOpen/>Saved projects · {state.projects.length}<ChevronRight/></button>
 <button className="entry" onClick={()=>studio(1)}><GraduationCap/>Challenges solved · {state.solved.length}<ChevronRight/></button>
 <button className="entry" onClick={()=>studio(4)}><MessageSquareText/>Trace tutor<ChevronRight/></button></div></>:
 <><div className="daily"><small>{date.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})}</small>
 <h1>{teacher?'Teaching desk':date.getHours()<12?'Good morning.':date.getHours()<18?'Good afternoon.':'Good evening.'}</h1>
 {teacher?<><p>Prepare your starter code in the lab, then open a class to share an exercise and set its deadline.</p>
 <button className="solid" onClick={()=>studio(6)}>Create or open a class <School/></button>
 <h2>Prepare a lesson</h2>
 <button className="entry" onClick={()=>studio(2)}><FolderOpen/>Saved starter projects<ChevronRight/></button>
 <button className="entry" onClick={()=>studio(3)}><Braces/>Compare programs<ChevronRight/></button></>:<>
 <section className="resume"><small>{labels[l]}   /   Lesson {n+1}</small><h2>{topics[n]}</h2>
 <span>{done} of {topics.length} completed</span><progress value={done} max={topics.length}/>
 <button onClick={()=>lesson(l,n)}>{done===topics.length?'Review lesson':'Continue lesson'}<ArrowRight/></button></section>
 <h2>Today’s plan</h2><p>{guidance(l,n)[0]}</p>
 {[n,...topics.map((_,i)=>i).filter(i=>i>n)].slice(0,3).map(i=><button className="entry" key={i} onClick={()=>lesson(l,i)}>{learning.read('master:'+l+':'+i)==='yes'?<CheckCircle2/>:<Circle/>}{topics[i]}<ChevronRight/></button>)}</>}
 {state.projects.length>0&&<div className="paths"><h2>Recent projects</h2>{(state.projects as import('./model').Program[]).slice(0,3).map((project,i)=><button key={i} className="entry" onClick={()=>window.lab.open(project)}><FolderOpen/><span>{project.name}<small>{labels[project.language]}</small></span><ChevronRight/></button>)}</div>}
 </div><div className="dailyTools">
 <Agenda studio={studio} teacher={teacher}/>
 <section className="paths"><h2>Language paths</h2>{languages.map(x=>{
 const count=topics.filter((_,j)=>learning.read('master:'+x+':'+j)==='yes').length
 return <button className="entry" key={x} onClick={()=>lesson(x,lastLesson(x))}><b>{labels[x]}</b><progress value={count} max={topics.length}/><small>{count}/{topics.length}</small></button>
 })}</section><h2 className="desktopOnly">Study tools</h2>
 <button className="entry desktopOnly" onClick={()=>studio(1)}><GraduationCap/>Practice challenges<ChevronRight/></button>
 {!teacher&&<button className="entry desktopOnly" onClick={()=>studio(2)}><FolderOpen/>Saved projects · {state.projects.length}<ChevronRight/></button>}
 <button className="entry" onClick={()=>studio(0)}><Route/>Learning roadmap<ChevronRight/></button>
 <button className="solid" onClick={()=>go('lab')}>Open coding lab<SquareTerminal/></button></div></>}
 </main>
}
