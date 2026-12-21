import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, AlertCircle, CalendarDays, Check, ClipboardCheck, ClipboardList, Code2, Copy, Download, GraduationCap, LibraryBig, Plus, RefreshCw, School, UsersRound, X } from 'lucide-react'
import { labels, languages, learning, files, type Lang, type Program } from '../../model'
import { list, read, uid, write, publishTeacherAssignment, saveTeacherReview } from '../../firebase'
import { submit } from '../../runtime'
import { navigateTo, type AppRoute } from '../../router'
import { TeacherMore } from './TeacherShell'
import { emptyTools, gradebookCSV, loadTeacherData, parsePacket, reviewRows, reviewState, summarize, weeklyActivity, type Answer, type Assignment, type Case, type Classroom, type Notice, type Plan, type ReviewRow, type TeacherTools, type Template } from './data'

const dateLabel=(value?:string)=>value&&Number.isFinite(Date.parse(value))?new Date(value).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}):'No deadline'
const message=(e:unknown)=>e instanceof Error?e.message:String(e)
const reviewPath=(r:ReviewRow)=>'/teacher/review/'+r.room.id+'/'+r.task.id+'/'+r.answer.id
const go=(path:string)=>navigateTo(path)
const defaultSource:Record<Lang,string>={python:'# Write your solution here\n',c:'#include <stdio.h>\nint main(void) {\n    return 0;\n}',cpp:'#include <iostream>\nint main() {\n    return 0;\n}',java:'public class Main {\n    public static void main(String[] args) {\n    }\n}'}
function Panel({title,action,children}:{title:string;action?:ReactNode;children:ReactNode}){return <section className="tw-panel"><header><h2>{title}</h2>{action}</header>{children}</section>}
function Empty({text,action}:{text:string;action?:ReactNode}){return <div className="tw-empty"><p>{text}</p>{action}</div>}
function Pill({value}:{value:string}){return <span className={'tw-pill tw-'+value.replaceAll(' ','-')}>{({pending:'Needs review',revision:'Revision requested',graded:'Graded',missing:'Not submitted'} as Record<string,string>)[value]||value}</span>}
function Action({children,onClick,disabled=false,primary=false}:{children:ReactNode;onClick:()=>void;disabled?:boolean;primary?:boolean}){return <button type="button" className={primary?'tw-button tw-primary':'tw-button'} disabled={disabled} onClick={onClick}>{children}</button>}
function useTeacherTools(accountId:string){
 const [tools,setTools]=useState<TeacherTools>(emptyTools),[version,setVersion]=useState(0),[error,setError]=useState(''),[loading,setLoading]=useState(true)
 const path='profiles/'+accountId+'/teacherTools/workspace'
 useEffect(()=>{
  let live=true
  setLoading(true)
  read(path).then(data=>{if(live){setTools(data?parsePacket<TeacherTools>(data):emptyTools);setVersion(data?.version||0)}}).catch(e=>{if(live)setError(message(e))}).finally(()=>{if(live)setLoading(false)})
  return()=>{live=false}
 },[path])
 async function save(next:TeacherTools){
  try{const v=await write(path,next,version);setTools(next);setVersion(v);setError('')}catch(e){setError(message(e));throw e}
 }
 return {tools,save,error,loading}
}
export function TeacherWorkspace({route,program}:{route:AppRoute;program:Program}){
 const user=uid()
 if(!user)return <div className="tw-page"><h1>Teacher workspace</h1><div className="tw-welcome tw-panel"><School size={36}/><h2>Set up your classroom</h2><p>Sign in to create classes, publish assignments, review submissions and view class analytics.</p><div className="tw-actions"><Action primary onClick={()=>go('/signup')}>Create teacher account <ArrowRight size={17}/></Action><Action onClick={()=>go('/login')}>Log in</Action></div></div></div>
 return <Workspace key={user} user={user} route={route} program={program}/>
}
function Workspace({user,route,program}:{user:string;route:AppRoute;program:Program}){
 const view=route.teacherView||'overview'
 const [rooms,setRooms]=useState<Classroom[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[limited,setLimited]=useState(false),[refresh,setRefresh]=useState(0)
 const [filter,setFilter]=useState('all'),[search,setSearch]=useState(''),[queueStatus,setQueueStatus]=useState('pending')
 const [editing,setEditing]=useState(false),[draftRoom,setDraftRoom]=useState(''),[template,setTemplate]=useState<Template>()
 const [createRoom,setCreateRoom]=useState(false),[className,setClassName]=useState(''),[busy,setBusy]=useState(false),[notice,setNotice]=useState('')
 const [missing,setMissing]=useState(false)
 useEffect(()=>{
  let live=true
  setLoading(true);setError('')
  loadTeacherData(user,learning.state.rooms).then(data=>{if(live){setRooms(data.rooms);setLimited(data.discoveryLimited)}})
   .catch(e=>{if(live)setError(message(e))}).finally(()=>{if(live)setLoading(false)})
  return()=>{live=false}
 },[user,refresh])
 useEffect(()=>{setSearch('');setNotice('')},[view])
 function reload(){setRefresh(n=>n+1)}
 function compose(roomId='',from?:Template){setDraftRoom(roomId);setTemplate(from);setEditing(true);go('/teacher/assignments')}
 const visible=rooms.filter(r=>filter==='all'||r.id===filter)
 const summary=summarize(visible),all=summarize(rooms)
 const upcoming=visible.flatMap(room=>room.tasks.filter(t=>t.due&&Date.parse(t.due)>=Date.now()).map(task=>({room,task}))).sort((a,b)=>Date.parse(a.task.due!)-Date.parse(b.task.due!))
 const chosen=all.rows.find(r=>r.room.id===route.classId&&r.task.id===route.assignmentId&&r.answer.id===route.studentId)
 async function newClass(e:FormEvent){
  e.preventDefault();if(busy||!className.trim())return
  setBusy(true);setNotice('')
  try{
   const id=crypto.randomUUID().replaceAll('-','')
   await write('rooms/'+id,{owner:user,title:className.trim()},0,true)
   if(!learning.state.rooms.includes(id)&&learning.state.rooms.length<500){learning.state.rooms.push(id);learning.commit()}
   setClassName('');setCreateRoom(false);setFilter('all');setNotice('Class created. Share its invite code with students.');reload()
   void window.accountSync.flush().catch(()=>setNotice('Class created, but profile sync failed. Retry from Settings.'))
  }catch(e){setNotice(message(e))}finally{setBusy(false)}
 }
 function exportGradebook(){const url=URL.createObjectURL(new Blob(['\uFEFF'+gradebookCSV(visible)],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='CodeLook-gradebook.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 if(view==='more')return <TeacherMore/>
 if(view==='review'&&route.studentId){
  if(loading)return <div className="tw-page" role="status">Loading submission…</div>
  if(error||!chosen)return <div className="tw-page"><Empty text={error||'This submission is unavailable or does not belong to your classes.'} action={<Action onClick={()=>go('/teacher/review')}>Back to reviews</Action>}/></div>
  return <ReviewDesk key={route.classId+':'+route.assignmentId+':'+route.studentId+':'+chosen.answer.version+':'+(chosen.review?.version||0)} row={chosen} rows={all.rows.filter(r=>r.room.id===chosen.room.id&&r.task.id===chosen.task.id)} onSaved={reload}/>
 }
 const title=({overview:'Overview',classes:'My classes',assignments:'Assignments',review:'Review queue',gradebook:'Gradebook',analytics:'Analytics',planner:'Teaching planner',resources:'Question bank',announcements:'Announcements'} as Record<string,string>)[view]||'Teacher workspace'
 const toolbar=['overview','classes','assignments','review','gradebook','analytics'].includes(view)
 return <div className="tw-page">
  <header className="tw-page-head"><div><h1>{title}</h1>{view==='overview'&&<small>{new Date().toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'})}</small>}</div><div className="tw-actions">
   {toolbar&&<label className="tw-filter"><span className="tw-sr-only">Filter by class</span><select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All classes</option>{rooms.map(r=><option key={r.id} value={r.id}>{r.title}</option>)}</select></label>}
   {view==='classes'?<Action primary onClick={()=>setCreateRoom(v=>!v)}><Plus size={17}/> Create class</Action>:view==='gradebook'?<Action onClick={exportGradebook} disabled={loading||!!error}><Download size={17}/> Export CSV</Action>:['overview','assignments'].includes(view)?<Action primary onClick={()=>compose(filter==='all'?'':filter)}><Plus size={17}/> Create assignment</Action>:null}
   {toolbar&&<Action onClick={reload} disabled={loading}><RefreshCw size={17}/> Refresh</Action>}
  </div></header>
  {notice&&<p role="status" className="tw-notice">{notice}</p>}
  {limited&&<p className="tw-notice">Showing saved classroom links. Deploy the updated Firestore rules to enable discovery of all owned classes.</p>}
  {error&&<div className="tw-notice" role="alert"><AlertCircle size={18}/> Unable to load classroom data: {error}. <Action onClick={reload}>Retry</Action></div>}
  {loading&&<p role="status" className="tw-loading">Loading classroom data…</p>}
  {toolbar&&error?null:<>
   {view==='overview'&&!loading&&<>
    {!rooms.length&&<Empty text="Create your first classroom to get started." action={<Action primary onClick={()=>{setCreateRoom(true);go('/teacher/classes')}}><Plus size={16}/> Create class</Action>}/>}
    <div className="tw-attention"><button onClick={()=>{setQueueStatus('pending');go('/teacher/review')}}><ClipboardCheck/><span><strong>{summary.pending.length} to review</strong><small>Latest submissions</small></span><ArrowRight size={16}/></button><button className="tw-warning" onClick={()=>{setMissing(true);go('/teacher/gradebook')}}><CalendarDays/><span><strong>{summary.overdue.length} overdue</strong><small>Missing work past deadline</small></span><ArrowRight size={16}/></button><button onClick={()=>go('/teacher/analytics')}><UsersRound/><span><strong>{summary.support} need attention</strong><small>Missing, low scores or revisions</small></span><ArrowRight size={16}/></button></div>
    <div className="tw-metrics">{[[UsersRound,'Students',summary.students],[School,'Active classes',summary.classes],[ClipboardList,'Submission rate',summary.rate===null?'—':summary.rate+'%'],[GraduationCap,'Graded',summary.graded.length]].map(([Icon,label,value])=>{const Symbol=Icon as typeof School;return <div className="tw-panel tw-metric" key={String(label)}><Symbol size={22}/><div><small>{String(label)}</small><strong>{String(value)}</strong></div></div>})}</div>
    <div className="tw-columns"><Activity rows={summary.rows}/><Mastery topics={summary.topics}/></div>
    <div className="tw-columns tw-review-upcoming"><Panel title="Review queue" action={<Action onClick={()=>go('/teacher/review')}>View all</Action>}><ReviewList rows={summary.pending.slice(0,5)}/></Panel><Panel title="Upcoming deadlines" action={<Action onClick={()=>go('/teacher/planner')}>Planner</Action>}>{upcoming.length===0?<Empty text="No upcoming assignment deadlines."/>:upcoming.slice(0,5).map(({room,task})=><button className="tw-row" key={room.id+task.id} onClick={()=>go('/classroom/'+room.id+'/assignments/'+task.id)}><CalendarDays size={18}/><span><strong>{task.title}</strong><small>{room.title} · {dateLabel(task.due)}</small></span><ArrowRight size={16}/></button>)}</Panel></div>
   </>}
   {view==='classes'&&<>
    {createRoom&&<Panel title="New classroom"><form className="tw-form" onSubmit={newClass}><label>Class name<input autoFocus required maxLength={90} value={className} onChange={e=>setClassName(e.target.value)} placeholder="e.g. C Programming · Section A"/></label><div className="tw-actions"><button className="tw-button tw-primary" disabled={busy}>Create classroom</button><Action onClick={()=>setCreateRoom(false)}>Cancel</Action></div></form></Panel>}
    {!loading&&visible.length===0&&<Empty text="No classes yet. Create one to invite students."/>}
    <div className="tw-class-grid">{visible.map(room=><Panel title={room.title} key={room.id}><p className="tw-muted">{Object.keys(room.members).length} students · {room.tasks.length} assignments</p><div className="tw-actions"><Action primary onClick={()=>go('/classroom/'+room.id)}>Open class <ArrowRight size={16}/></Action><Action onClick={async()=>{try{await navigator.clipboard.writeText(room.id);setNotice('Invite code copied.')}catch{setNotice('Invite code: '+room.id)}}}><Copy size={16}/> Invite</Action><Action onClick={()=>compose(room.id)}>Assign</Action></div></Panel>)}</div>
   </>}
   {view==='assignments'&&<>
    {editing?<AssignmentBuilder key={draftRoom+':'+(template?.id||'new')} rooms={rooms} roomId={draftRoom} program={program} template={template} cancel={()=>setEditing(false)} onPublished={()=>{setEditing(false);setNotice('Assignment published.');reload()}}/>:<Panel title="Published assignments"><input className="tw-search" type="search" aria-label="Search assignments" placeholder="Search assignments" value={search} onChange={e=>setSearch(e.target.value)}/>{visible.flatMap(room=>room.tasks.filter(task=>task.title.toLowerCase().includes(search.toLowerCase())).map(task=><button key={room.id+task.id} className="tw-row" onClick={()=>go('/classroom/'+room.id+'/assignments/'+task.id)}><ClipboardList size={20}/><span><strong>{task.title}</strong><small>{room.title} · {labels[task.starter.language]} · {dateLabel(task.due)} · {task.answers.length} submissions</small></span><ArrowRight size={17}/></button>))}{!visible.some(r=>r.tasks.length)&&<Empty text="No published assignments yet."/>}</Panel>}
   </>}
   {view==='review'&&<Panel title="Submissions"><div className="tw-actions tw-list-filters"><select aria-label="Review status" value={queueStatus} onChange={e=>setQueueStatus(e.target.value)}><option value="pending">Needs review</option><option value="revision">Revision requested</option><option value="graded">Graded</option><option value="all">All submissions</option></select><input type="search" placeholder="Search student or assignment" aria-label="Search review queue" value={search} onChange={e=>setSearch(e.target.value)}/></div><ReviewList rows={summary.rows.filter(r=>(queueStatus==='all'||reviewState(r.answer,r.review)===queueStatus)&&[r.name,r.task.title,r.room.title].some(x=>x.toLowerCase().includes(search.toLowerCase())))}/></Panel>}
   {view==='gradebook'&&<Panel title="Assessment records"><label className="tw-check"><input type="checkbox" checked={missing} onChange={e=>setMissing(e.target.checked)}/> Show overdue missing work only</label><input className="tw-search" type="search" aria-label="Search gradebook" placeholder="Search students or assignments" value={search} onChange={e=>setSearch(e.target.value)}/><div className="tw-grade-table"><div className="tw-grade-head"><span>Student / assignment</span><span>Class</span><span>Status</span><span>Score</span></div>{visible.flatMap(room=>room.tasks.flatMap(task=>Object.entries(room.members).filter(([,name])=>[name,task.title].some(x=>x.toLowerCase().includes(search.toLowerCase()))).map(([id,name])=>{
     const a=task.answers.find(x=>x.id===id),r=task.reviews[id],state=a?reviewState(a,r):'missing'
     if(missing&&(a||!task.due||Date.parse(task.due)>=Date.now()))return null
     return <div className="tw-grade-row" key={room.id+task.id+id}><span><strong>{name}</strong><small>{task.title}</small></span><span>{room.title}</span><Pill value={state}/><span>{state==='graded'?r.score+'/100':'—'} {a&&<button className="tw-text-button" onClick={()=>go('/teacher/review/'+room.id+'/'+task.id+'/'+id)}>Review</button>}</span></div>
    })))}{!summary.expected&&<Empty text="Gradebook entries appear when assignments and students are available."/>}</div></Panel>}
   {view==='analytics'&&<><div className="tw-columns"><Activity rows={summary.rows}/><Mastery topics={summary.topics}/></div><Panel title="Grade distribution"><div className="tw-bars">{[[0,49],[50,69],[70,89],[90,100]].map(([lo,hi])=>{const count=summary.graded.filter(r=>r.review!.score>=lo&&r.review!.score<=hi).length;return <div key={lo}><span>{lo}–{hi}</span><progress value={count} max={Math.max(1,summary.graded.length)}/><b>{count}</b></div>})}</div><p className="tw-muted">Latest graded revisions only; no student learning-progress data is exposed.</p></Panel><Panel title="Overdue work">{summary.overdue.length?summary.overdue.map(r=><div key={r.room.id+r.task.id+r.id} className="tw-row"><AlertCircle size={17}/><span><strong>{r.name}</strong><small>{r.room.title} · {r.task.title} · {dateLabel(r.task.due)}</small></span></div>):<Empty text="No overdue missing submissions."/>}</Panel><Panel title="Low scores and requested revisions"><ReviewList rows={summary.rows.filter(r=>reviewState(r.answer,r.review)==='revision'||(reviewState(r.answer,r.review)==='graded'&&r.review!.score<50))}/></Panel></>}
   {view==='planner'&&<Planner user={user} rooms={rooms} upcoming={upcoming}/>}
   {view==='resources'&&<Resources user={user} program={program} onUse={t=>compose('',t)}/>}
   {view==='announcements'&&<Announcements rooms={rooms}/>}
  </>}
 </div>
}
function ReviewList({rows}:{rows:ReviewRow[]}){
 return rows.length?<div className="tw-list">{rows.map(r=><div className="tw-row tw-review-row" key={r.room.id+r.task.id+r.answer.id}><span className="tw-avatar">{r.name.split(/\s+/).slice(0,2).map(x=>x[0]?.toUpperCase()).join('')}</span><span><strong>{r.name}</strong><small>{r.task.title} · {r.room.title}</small><small>{r.answer.sent?dateLabel(r.answer.sent):'Submission date unavailable'}</small></span><Pill value={reviewState(r.answer,r.review)}/><Action onClick={()=>go(reviewPath(r))}>Review <ArrowRight size={14}/></Action></div>)}</div>:<Empty text="No matching submissions."/>
}
function Activity({rows}:{rows:ReviewRow[]}){
 const bars=weeklyActivity(rows),max=Math.max(1,...bars.map(b=>b.onTime+b.late))
 return <Panel title="Submission activity"><div className="tw-chart" role="img" aria-label={bars.map(b=>b.label+': '+b.onTime+' on time, '+b.late+' late').join('; ')}>{bars.map((b,i)=><div key={i}><b>{b.onTime+b.late}</b><div className="tw-column-bar"><span className="tw-late-bar" style={{height:100*b.late/max+'%'}}/><span className="tw-on-time-bar" style={{height:100*b.onTime/max+'%'}}/></div><small>{b.label}</small></div>)}</div><div className="tw-legend"><span>On time</span><span>Late</span></div><p className="tw-muted">Latest submission revision per student · last 7 days</p></Panel>
}
function Mastery({topics}:{topics:ReturnType<typeof summarize>['topics']}){
 return <Panel title="Topic performance">{topics.length?<div className="tw-bars">{topics.slice().sort((a,b)=>a.topic.localeCompare(b.topic)).map(t=><div key={t.topic}><span>{t.topic} <small>({t.count})</small></span><progress max={100} value={t.score}/><b>{t.score}%</b></div>)}</div>:<Empty text="Publish grades to see average scores by assignment topic."/>}<p className="tw-muted">Mean graded score, not inferred mastery.</p></Panel>
}
function CaseFields({cases,setCases,title}:{cases:Case[];setCases:(cases:Case[])=>void;title:string}){
 return <fieldset className="tw-case-fields"><legend>{title}</legend>{cases.map((c,i)=><div className="tw-case" key={i}><div><strong>Case {i+1}</strong><button type="button" aria-label={'Remove '+title+' case '+(i+1)} onClick={()=>setCases(cases.filter((_,j)=>i!==j))}><X size={17}/></button></div><label>Standard input<textarea rows={2} maxLength={4096} value={c.input} onChange={e=>setCases(cases.map((x,j)=>i===j?{...x,input:e.target.value}:x))}/></label><label>Expected output<textarea rows={2} maxLength={4096} value={c.output} onChange={e=>setCases(cases.map((x,j)=>i===j?{...x,output:e.target.value}:x))}/></label></div>)}<Action disabled={cases.length>=6} onClick={()=>setCases([...cases,{input:'',output:''}])}><Plus size={16}/> Add test case</Action></fieldset>
}
function AssignmentBuilder({rooms,roomId,program,template,cancel,onPublished}:{rooms:Classroom[];roomId:string;program:Program;template?:Template;cancel:()=>void;onPublished:()=>void}){
 const [room,setRoom]=useState(roomId||rooms[0]?.id||''),[title,setTitle]=useState(template?.title||''),[description,setDescription]=useState(template?.description||''),[topic,setTopic]=useState(template?.topic||''),[hint,setHint]=useState(''),[due,setDue]=useState(''),[language,setLanguage]=useState<Lang>(template?.language||program.language),[source,setSource]=useState(template?.source||defaultSource[program.language]),[cases,setCases]=useState<Case[]>(template?.cases||[]),[hidden,setHidden]=useState<Case[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState('')
 async function publish(e:FormEvent){
  e.preventDefault();if(busy||!rooms.some(r=>r.id===room)||!title.trim()||!description.trim()||!source.trim())return
  setBusy(true);setError('')
  try{
   const task={title:title.trim(),description:description.trim(),topic:topic.trim(),hint:hint.trim(),due:due?new Date(due).toISOString():'',createdAt:new Date().toISOString(),starter:{language,source,input:'',files:{}},cases,hiddenCount:hidden.length}
   await publishTeacherAssignment(room,crypto.randomUUID(),task,hidden);onPublished()
  }catch(e){setError(message(e))}finally{setBusy(false)}
 }
 return <Panel title="Create assignment" action={<Action onClick={cancel} disabled={busy}><X size={16}/> Cancel</Action>}>{!rooms.length?<Empty text="Create a classroom before publishing an assignment." action={<Action onClick={()=>go('/teacher/classes')}>My classes</Action>}/>:<form className="tw-form" onSubmit={publish}><div className="tw-form-grid"><label>Class<select required value={room} onChange={e=>setRoom(e.target.value)}>{rooms.map(r=><option value={r.id} key={r.id}>{r.title}</option>)}</select></label><label>Assignment title<input required maxLength={100} value={title} onChange={e=>setTitle(e.target.value)}/></label><label>Topic<input maxLength={60} placeholder="e.g. Arrays" value={topic} onChange={e=>setTopic(e.target.value)}/></label><label>Deadline<input type="datetime-local" value={due} onChange={e=>setDue(e.target.value)}/></label></div><label>Instructions<textarea required maxLength={2000} rows={4} value={description} onChange={e=>setDescription(e.target.value)}/></label><label>Hint (optional)<input maxLength={500} value={hint} onChange={e=>setHint(e.target.value)}/></label><div className="tw-form-grid"><label>Language<select value={language} onChange={e=>{const next=e.target.value as Lang;setLanguage(next);setSource(defaultSource[next])}}>{languages.map(l=><option key={l} value={l}>{labels[l]}</option>)}</select></label><Action onClick={()=>{setLanguage(program.language);setSource(program.source)}}><Code2 size={16}/> Use current editor source</Action></div><label>Starter code<textarea className="tw-code-input" required maxLength={16000} rows={9} value={source} onChange={e=>setSource(e.target.value)} spellCheck={false}/></label><p className="tw-muted">Single-file source. Test output is matched exactly, including newlines. Hidden cases are stored in a teacher-only document.</p><CaseFields cases={cases} setCases={setCases} title="Public test cases"/><CaseFields cases={hidden} setCases={setHidden} title="Hidden test cases"/>{error&&<p role="alert" className="tw-notice">{error}</p>}<button className="tw-button tw-primary" disabled={busy}>{busy?'Publishing…':'Publish assignment'}</button></form>}</Panel>
}
const RUBRIC=['Correctness','Clarity','Test coverage'],WEIGHTS=[50,30,20]
function ReviewDesk({row,rows,onSaved}:{row:ReviewRow;rows:ReviewRow[];onSaved:()=>void}){
 const {room,task,answer,review,name}=row
 const current=review?.revision===answer.version?review:undefined
 const [score,setScore]=useState(String(current?.score??'')),[rubric,setRubric]=useState(current?.rubric||[0,0,0]),[useRubric,setUseRubric]=useState(Boolean(current?.rubric)),[feedback,setFeedback]=useState(current?.comment||''),[comments,setComments]=useState(current?.inlineComments||[])
 const [line,setLine]=useState('1'),[comment,setComment]=useState(''),[tab,setTab]=useState('code'),[file,setFile]=useState(''),[busy,setBusy]=useState(false),[testing,setTesting]=useState(false),[testResults,setTestResults]=useState<{label:string;ok:boolean;input:string;expected:string;actual:string;error?:string}[]>([]),[notice,setNotice]=useState('')
 const controller=useRef<AbortController|null>(null)
 useEffect(()=>()=>controller.current?.abort(),[])
 const source=file?answer.code.files?.[file]||'':answer.code.source
 const index=rows.findIndex(r=>r.answer.id===answer.id)
 const total=useRubric?rubric.reduce((a,b)=>a+b,0):Number(score)
 const valid=feedback.trim().length>0&&feedback.length<=1000&&Number.isFinite(total)&&total>=0&&total<=100&&(useRubric?rubric.length===3&&rubric.every((v,i)=>Number.isFinite(v)&&v>=0&&v<=WEIGHTS[i]):score!=='')
 const dirty=feedback!==(current?.comment||'')||score!==String(current?.score??'')||useRubric!==Boolean(current?.rubric)||JSON.stringify(comments)!==JSON.stringify(current?.inlineComments||[])||JSON.stringify(rubric)!==JSON.stringify(current?.rubric||[0,0,0])
 function leave(path:string){if(!dirty||confirm('Discard your unsaved assessment changes?'))go(path)}
 async function run(){
  if(testing)return;setTesting(true);setNotice('');setTestResults([]);setTab('tests')
  const abort=new AbortController();controller.current=abort
  try{
   let hidden:Case[]=[]
   if(task.hiddenCount){const data=await read('rooms/'+room.id+'/tasks/'+task.id+'/private/checks');if(!data)throw Error('Hidden test cases are unavailable.');hidden=parsePacket<Case[]>(data)}
   const cases=[...task.cases.map((c,i)=>({...c,label:'Public '+(i+1)})),...hidden.map((c,i)=>({...c,label:'Hidden '+(i+1)}))]
   for(const c of cases){
    if(abort.signal.aborted)break
    try{const r=await submit({...answer.code,input:c.input},'run','teacher',abort.signal,()=>{});if(!abort.signal.aborted)setTestResults(v=>[...v,{label:c.label,ok:!r.error&&r.output===c.output,input:c.input,expected:c.output,actual:r.output,error:r.error}])}
    catch(e){if(!abort.signal.aborted)setTestResults(v=>[...v,{label:c.label,ok:false,input:c.input,expected:c.output,actual:'',error:message(e)}])}
   }
   if(!abort.signal.aborted)setNotice(cases.length?'Checks complete. Teacher verifies the official grade.':'No test cases configured.')
  }catch(e){if(!abort.signal.aborted)setNotice(message(e))}finally{if(!abort.signal.aborted)setTesting(false)}
 }
 async function save(status:'graded'|'revision'){
  if(busy||(!valid&&status==='graded')||!feedback.trim())return
  setBusy(true);setNotice('')
  try{await saveTeacherReview(room.id,task.id,answer.id,answer.version,{revision:answer.version,score:status==='graded'?total:0,comment:feedback.trim(),status,inlineComments:comments,...(status==='graded'&&useRubric?{rubric}:{})},review?.version||0);onSaved()}
  catch(e){setNotice(message(e))}finally{setBusy(false)}
 }
 return <div className="tw-page tw-review-desk">
  <div className="tw-actions"><Action onClick={()=>leave('/teacher/review')}><ArrowLeft size={16}/> Review queue</Action><span className="tw-muted">{room.title} / {task.title}</span></div>
  <header className="tw-page-head"><div><h1>{name}</h1><small>{labels[answer.code.language]} · Revision {answer.version} · {dateLabel(answer.sent)}</small></div><div className="tw-actions"><Pill value={reviewState(answer,review)}/><Action disabled={index<=0||busy||testing} onClick={()=>leave(reviewPath(rows[index-1]))}>Previous</Action><Action disabled={index>=rows.length-1||busy||testing} onClick={()=>leave(reviewPath(rows[index+1]))}>Next</Action></div></header>
  {notice&&<p className="tw-notice" role="status">{notice}</p>}
  <div className="tw-review-grid"><aside className="tw-panel tw-submissions"><h2>Submissions ({rows.length})</h2>{rows.map(r=><button className={r.answer.id===answer.id?'is-active':''} key={r.answer.id} disabled={busy||testing} onClick={()=>leave(reviewPath(r))}><strong>{r.name}</strong><Pill value={reviewState(r.answer,r.review)}/></button>)}</aside>
   <section className="tw-panel tw-review-code"><div className="tw-review-tabs" role="group" aria-label="Review view">{['code','tests','instructions'].map(t=><button key={t} className={tab===t?'is-active':''} aria-pressed={tab===t} onClick={()=>setTab(t)}>{t[0].toUpperCase()+t.slice(1)}</button>)}</div>
    {tab==='code'&&<><div className="tw-code-toolbar"><select aria-label="Submission file" value={file} onChange={e=>setFile(e.target.value)}><option value="">{files[answer.code.language]}</option>{Object.keys(answer.code.files||{}).map(f=><option key={f}>{f}</option>)}</select><Action disabled={testing} onClick={run}><Code2 size={15}/> Run checks</Action></div><div className="tw-code-lines" tabIndex={0} aria-label="Submitted source code">{source.split('\n').map((text,i)=><div key={i}><span>{i+1}</span><code>{text||' '}</code></div>)}</div>{!file&&<div className="tw-form"><label>Inline comment (main file)<input type="number" min={1} max={answer.code.source.split('\n').length} value={line} onChange={e=>setLine(e.target.value)}/></label><label>Comment<input value={comment} maxLength={300} onChange={e=>setComment(e.target.value)}/></label><Action disabled={!comment.trim()||!Number.isInteger(Number(line))||Number(line)<1||Number(line)>answer.code.source.split('\n').length||comments.length>=20} onClick={()=>{setComments([...comments,{line:Number(line),comment:comment.trim()}]);setComment('')}}>Add comment</Action></div>}{comments.map((c,i)=><div key={i} className="tw-row"><span><strong>Line {c.line}</strong><small>{c.comment}</small></span><button type="button" aria-label={'Remove comment '+(i+1)} onClick={()=>setComments(comments.filter((_,j)=>j!==i))}><X size={17}/></button></div>)}</>}
    {tab==='tests'&&<><div className="tw-actions"><Action disabled={testing} onClick={run}><Code2 size={16}/>{testing?'Running…':'Run checks'}</Action>{testing&&<Action onClick={()=>{controller.current?.abort();setTesting(false);setNotice('Checks cancelled.')}}>Cancel</Action>}</div><p>{testResults.filter(t=>t.ok).length} / {task.cases.length+(task.hiddenCount||0)} tests passed</p>{testResults.map((r,i)=><details key={i} className="tw-test"><summary><Pill value={r.ok?'Passed':'Failed'}/> {r.label}</summary><pre>{'Input: '+JSON.stringify(r.input)+'\nExpected: '+JSON.stringify(r.expected)+'\nActual: '+JSON.stringify(r.actual)+(r.error?'\n'+r.error:'')}</pre></details>)}<p className="tw-muted">Local, advisory checks. Runtime limitations can cause a failure; verify before publishing.</p></>}
    {tab==='instructions'&&<><h2>{task.title}</h2><p className="tw-prewrap">{task.description}</p><p className="tw-muted">{dateLabel(task.due)}</p><pre className="tw-code-lines">{task.starter.source}</pre></>}
   </section>
   <aside className="tw-panel tw-assessment"><h2>Assessment</h2><form className="tw-form" onSubmit={e=>{e.preventDefault();void save('graded')}}><label className="tw-check"><input type="checkbox" checked={useRubric} onChange={e=>setUseRubric(e.target.checked)}/> Use rubric</label>{useRubric?RUBRIC.map((r,i)=><label key={r}>{r} / {WEIGHTS[i]}<input type="number" min={0} max={WEIGHTS[i]} required value={rubric[i]} onChange={e=>setRubric(rubric.map((v,j)=>i===j?Number(e.target.value):v))}/></label>):<label>Score / 100<input type="number" min={0} max={100} required value={score} onChange={e=>setScore(e.target.value)}/></label>}<div className="tw-score"><strong>Total score</strong><b>{Number.isFinite(total)?total:'—'}/100</b></div><label>Feedback<textarea required rows={5} maxLength={1000} value={feedback} onChange={e=>setFeedback(e.target.value)}/></label><button className="tw-button tw-primary" disabled={busy||testing||!valid}>{busy?'Saving…':'Publish grade'}</button><Action disabled={busy||testing||!feedback.trim()} onClick={()=>void save('revision')}>Request revision</Action></form></aside>
  </div>
 </div>
}
function Planner({user,rooms,upcoming}:{user:string;rooms:Classroom[];upcoming:{room:Classroom;task:Assignment}[]}){
 const {tools,save,error,loading}=useTeacherTools(user)
 const [title,setTitle]=useState(''),[date,setDate]=useState(''),[room,setRoom]=useState(''),[notes,setNotes]=useState(''),[busy,setBusy]=useState(false)
 async function persist(plans:Plan[]){setBusy(true);try{await save({...tools,plans});return true}catch{return false}finally{setBusy(false)}}
 return <><Panel title="Lesson plan"><form className="tw-form" onSubmit={async e=>{e.preventDefault();if(await persist([...tools.plans,{id:crypto.randomUUID(),title:title.trim(),date,roomId:room,notes,done:false}])){setTitle('');setNotes('')}}}><div className="tw-form-grid"><label>Topic or activity<input required maxLength={100} value={title} onChange={e=>setTitle(e.target.value)}/></label><label>Date<input type="date" required value={date} onChange={e=>setDate(e.target.value)}/></label><label>Class<select value={room} onChange={e=>setRoom(e.target.value)}><option value="">All classes</option>{rooms.map(r=><option key={r.id} value={r.id}>{r.title}</option>)}</select></label><label>Notes<input maxLength={500} value={notes} onChange={e=>setNotes(e.target.value)}/></label></div><button className="tw-button tw-primary" disabled={busy||loading||tools.plans.length>=100}><Plus size={16}/> Add plan</button></form>{error&&<p role="alert" className="tw-notice">{error}</p>}{tools.plans.slice().sort((a,b)=>a.date.localeCompare(b.date)).map(p=><div className="tw-row" key={p.id}><input type="checkbox" aria-label={'Complete '+p.title} checked={p.done} disabled={busy} onChange={()=>void persist(tools.plans.map(x=>x.id===p.id?{...x,done:!x.done}:x))}/><span><strong>{p.title}</strong><small>{p.date} · {rooms.find(r=>r.id===p.roomId)?.title||'All classes'} · {p.notes}</small></span><Action disabled={busy} onClick={()=>{if(confirm('Delete this plan?'))void persist(tools.plans.filter(x=>x.id!==p.id))}}>Delete</Action></div>)}{!tools.plans.length&&<Empty text="No lesson plans yet."/>}</Panel><Panel title="Upcoming assignment deadlines">{upcoming.length?upcoming.map(({room,task})=><button className="tw-row" key={room.id+task.id} onClick={()=>go('/classroom/'+room.id+'/assignments/'+task.id)}><CalendarDays size={18}/><span><strong>{task.title}</strong><small>{room.title} · {dateLabel(task.due)}</small></span><ArrowRight size={16}/></button>):<Empty text="No upcoming deadlines."/>}</Panel></>
}
function Resources({user,program,onUse}:{user:string;program:Program;onUse:(t:Template)=>void}){
 const {tools,save,error,loading}=useTeacherTools(user)
 const [title,setTitle]=useState(''),[topic,setTopic]=useState(''),[description,setDescription]=useState(''),[language,setLanguage]=useState<Lang>(program.language),[source,setSource]=useState(program.source),[cases,setCases]=useState<Case[]>([]),[busy,setBusy]=useState(false)
 async function persist(templates:Template[]){setBusy(true);try{await save({...tools,templates});return true}catch{return false}finally{setBusy(false)}}
 return <><Panel title="New reusable question"><form className="tw-form" onSubmit={async e=>{e.preventDefault();if(await persist([...tools.templates,{id:crypto.randomUUID(),title:title.trim(),topic,description,language,source,cases}])){setTitle('');setTopic('');setDescription('');setCases([])}}}><div className="tw-form-grid"><label>Title<input required maxLength={100} value={title} onChange={e=>setTitle(e.target.value)}/></label><label>Topic<input maxLength={60} value={topic} onChange={e=>setTopic(e.target.value)}/></label></div><label>Instructions<textarea required rows={3} maxLength={2000} value={description} onChange={e=>setDescription(e.target.value)}/></label><label>Language<select value={language} onChange={e=>{const l=e.target.value as Lang;setLanguage(l);setSource(defaultSource[l])}}>{languages.map(l=><option key={l} value={l}>{labels[l]}</option>)}</select></label><label>Starter code<textarea className="tw-code-input" required maxLength={16000} rows={5} value={source} onChange={e=>setSource(e.target.value)}/></label><CaseFields cases={cases} setCases={setCases} title="Public checks"/><button className="tw-button tw-primary" disabled={busy||loading||tools.templates.length>=40}>Save question</button></form>{error&&<p role="alert" className="tw-notice">{error}</p>}</Panel><Panel title="Saved questions">{tools.templates.length?tools.templates.map(t=><div className="tw-row" key={t.id}><LibraryBig size={19}/><span><strong>{t.title}</strong><small>{t.topic||'Uncategorized'} · {labels[t.language]}</small></span><Action onClick={()=>onUse(t)}>Use</Action><Action disabled={busy} onClick={()=>{if(confirm('Delete this saved question?'))void persist(tools.templates.filter(x=>x.id!==t.id))}}>Delete</Action></div>):<Empty text="No reusable questions saved yet."/>}</Panel></>
}
function Announcements({rooms}:{rooms:Classroom[]}){
 const [roomId,setRoomId]=useState(''),[text,setText]=useState(''),[link,setLink]=useState(''),[notices,setNotices]=useState<Notice[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState(''),[refresh,setRefresh]=useState(0)
 const room=rooms.find(r=>r.id===roomId)||rooms[0]
 useEffect(()=>{let live=true;setNotices([]);if(room)list('rooms/'+room.id+'/notices').then(rows=>{if(live)setNotices(rows.map(({data})=>parsePacket<Notice>(data)).sort((a,b)=>b.date-a.date))}).catch(e=>{if(live)setError(message(e))});return()=>{live=false}},[room?.id,refresh])
 async function post(e:FormEvent){e.preventDefault();if(!room||!text.trim()||busy)return;setBusy(true);setError('');try{if(link){const u=new URL(link);if(u.protocol!=='https:'||u.username||u.password)throw Error('Use an HTTPS resource link without credentials.')}await write('rooms/'+room.id+'/notices/'+crypto.randomUUID(),{text:text.trim(),link,date:Date.now()});setText('');setLink('');setRefresh(n=>n+1)}catch(e){setError(message(e))}finally{setBusy(false)}}
 return <Panel title="Class announcements">{!room?<Empty text="Create a classroom before sending announcements."/>:<><form className="tw-form" onSubmit={post}><label>Class<select value={room.id} onChange={e=>setRoomId(e.target.value)}>{rooms.map(r=><option key={r.id} value={r.id}>{r.title}</option>)}</select></label><label>Message<textarea required maxLength={1400} rows={4} value={text} onChange={e=>setText(e.target.value)}/></label><label>Resource link (optional)<input type="url" maxLength={1000} value={link} onChange={e=>setLink(e.target.value)}/></label><button className="tw-button tw-primary" disabled={busy}>Post announcement</button></form>{error&&<p className="tw-notice" role="alert">{error}</p>}{notices.map((n,i)=><article key={i} className="tw-announcement"><small>{dateLabel(new Date(n.date).toISOString())}</small><p>{n.text}</p>{n.link&&<small>{n.link}</small>}</article>)}</>}</Panel>
}
