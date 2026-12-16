import {useEffect,useState,useRef} from 'react'
import {type Program,labels,learning,languages} from './model'
import {submit,allowSend} from './runtime'
import {configured,uid,read,list,write,watch} from './firebase'
type Test={input:string;output:string}
type Task={id:string;title:string;description:string;starter:Program;cases:Test[]}
type Answer={id:string;version:number;code:Program;step:number}
type Grade={score:number;comment:string;revision:number;version:number}
type Room={title:string;owner:string;alias:string}
function valid(p:Program){
 if(!p||!languages.includes(p.language)||typeof p.source!=='string'||typeof p.input!=='string'||p.source.length>16000||p.input.length>4096)throw Error('Invalid shared program')
 const files=p.files||{},ext={python:'py',java:'java',c:'h',cpp:'hpp'}[p.language]
 if(Object.keys(files).length>6||Object.entries(files).some(([k,v])=>!/^[a-zA-Z][a-zA-Z0-9_]{0,38}\.[a-z]+$/.test(k)||k.split('.')[1]!==ext||/^main\./i.test(k)||typeof v!=='string'||v.length>16000))throw Error('Invalid helper')
 return {language:p.language,source:p.source,input:p.input,files}
}
function packet(raw:string){
 const data=JSON.parse(raw)
 return {code:valid(data.code),step:Number.isSafeInteger(data.step)&&data.step>0?data.step:0}
}
function parseCases(text:string):Test[]{
 const rows=JSON.parse(text)
 if(!Array.isArray(rows)||rows.length<1||rows.length>6||rows.some(t=>!t||typeof t.input!=='string'||typeof t.output!=='string'||t.input.length>4096||t.output.length>4096))throw Error('Use 1–6 JSON objects with input and output strings.')
 return rows.map(({input,output})=>({input,output}))
}
function Desk({program,step}:{program:Program;step:number}){
 const user=uid()!
 const [room,setRoom]=useState<Room>(),[id,setID]=useState(''),[name,title]=useState(''),[alias,rename]=useState('')
 const [notice,say]=useState(''),[busy,lock]=useState(false),[tasks,assign]=useState<Task[]>([]),[active,select]=useState('')
 const [roster,students]=useState<Record<string,string>>({}),[answers,collect]=useState<Answer[]>([]),[grades,grade]=useState<Record<string,Grade>>({})
 const [description,describe]=useState(''),[cases,tests]=useState(JSON.stringify([{input:'',output:'42\n'}],null,2))
 const [board,publish]=useState<Answer>(),[result,report]=useState(''),[selected,pick]=useState('')
 const abort=useRef<AbortController|null>(null)
 const base='rooms/'+id,teacher=room?.owner===user,task=tasks.find(t=>t.id===active),path=base+'/tasks/'+active
 const answer=answers.find(a=>a.id===(teacher?selected:user))
 const review=answer&&grades[answer.id]
 const done=answers.filter(a=>grades[a.id]?.revision===a.version)
 const own=()=>({code:valid(program),step})
 useEffect(()=>()=>abort.current?.abort(),[])
 useEffect(()=>{
  if(!room)return
  return watch(base+'/board/shared',(body,v)=>{
   try{publish({...packet(body),version:v,id:'shared'})}catch{say('Unreadable shared revision')}
  },e=>say(e.message))
 },[base,room])
 async function act(fn:()=>Promise<void>){
  if(busy)return
  lock(true);say('')
  try{await fn()}catch(e){say(e instanceof Error?e.message:String(e))}finally{lock(false)}
 }
 async function open(key:string,join=false){
  if(!/^[a-f0-9]{32}$/.test(key))throw Error('Enter the full 32-character room code.')
  const root='rooms/'+key,data=await read(root)
  if(!data)throw Error('Class not found')
  const owner=data.owner===user
  let member=owner?undefined:await read(root+'/members/'+user)
  if(!owner&&!member){
   if(!join||!alias.trim())throw Error('Enter a display name and join the class.')
   member={alias:alias.trim()}
   await write(root+'/members/'+user,member,0,true)
  }
  const entries=await list(root+'/tasks')
  const rows=entries.map(({key,data})=>{
   const t=JSON.parse(data.body)
   return {id:key,title:String(t.title),description:String(t.description),starter:valid(t.starter),cases:parseCases(JSON.stringify(t.cases))}
  })
  if(owner)students(Object.fromEntries((await list(root+'/members')).map(x=>[x.key,String(x.data.alias)])))
  if(!learning.state.rooms.includes(key)&&learning.state.rooms.length<60){
   learning.state.rooms.push(key);learning.commit();document.dispatchEvent(new Event('lens-save'))
  }
  setID(key);setRoom({title:String(data.title),owner:String(data.owner),alias:member?.alias||'Teacher'})
  assign(rows);select('');collect([]);grade({});title('');report('')
 }
 async function loadTask(k:string,who=''){
  const ref=base+'/tasks/'+k
  const entries=async(group:string)=>{
   if(teacher)return list(ref+'/'+group)
   const data=await read(ref+'/'+group+'/'+user)
   return data?[{key:user,data}]:[]
  }
  const entriesA=(await entries('answers')).flatMap(({key,data})=>{
   try{return [{...packet(data.body),id:key,version:data.version}]}catch{say('Skipped an invalid submission.');return []}
  })
  grade(Object.fromEntries((await entries('reviews')).map(({key,data})=>[key,{...JSON.parse(data.body),version:data.version}])))
  collect(entriesA);pick(who||entriesA[0]?.id||'');select(k);report('')
 }
 async function check(p:Program){
  if(!task||!allowSend(false))return
  const controller=abort.current=new AbortController(),lines=[]
  for(const [i,c] of task.cases.entries()){
   if(controller.signal.aborted)break
   say('Running case '+(i+1))
   const r=await submit({...p,input:c.input},'run','runtime',controller.signal,()=>{})
   const ok=!r.error&&r.output===c.output
   lines.push('Case '+(i+1)+(ok?' passed':' failed · '+(r.error||'Expected '+JSON.stringify(c.output)+' got '+JSON.stringify(r.output))).slice(0,450))
   report(lines.join('\n'))
   if(r.error)break
  }
  say('Checks are for practice. The teacher records the assessment.')
 }
 return <div className="classroom">
 <p className="classNotice" role="status" aria-live="polite">{busy&&!notice?"Working…":notice}</p>
 <fieldset className="classDesk" disabled={busy} aria-busy={busy}>
 {!room?<><header className="classHeading"><h2>My classes</h2><p>Join a private class with an invitation, or create a class to teach.</p></header>
 <section className="classEntry"><h3>Join a class</h3><p>Enter the invitation code from your teacher and choose a display name.</p><div className="row">
 <input aria-label="Room code" placeholder="32-character room code" autoCapitalize="none" spellCheck={false} value={id} onChange={e=>setID(e.target.value.trim())}/>
 <input aria-label="Display name" maxLength={50} placeholder="Display name" value={alias} onChange={e=>rename(e.target.value)}/>
 <button className="classPrimary" disabled={!id||!alias.trim()} onClick={()=>act(()=>open(id,true))}>Join class</button></div></section>
 <section className="classEntry"><h3>Teach a class</h3><p>Create a private space for assignments and shared programs.</p><div className="row"><input aria-label="Class name" maxLength={90} placeholder="Class name" value={name} onChange={e=>title(e.target.value)}/>
 <button disabled={!name.trim()} onClick={()=>act(async()=>{
  const key=crypto.randomUUID().replaceAll('-','')
  await write('rooms/'+key,{title:name.trim(),owner:user},0,true);await open(key)
 })}>Create class</button></div></section>
 {learning.state.rooms.length>0&&<section><h3>Recent rooms</h3>{learning.state.rooms.map(k=><button key={k} onClick={()=>act(()=>open(k))}>Open {k.slice(0,8)}…</button>)}</section>}</>:<>
 <div className="classHeading"><h2>{room.title}</h2><p>{teacher?"Teaching":"Enrolled"} · {room.alias}</p></div><div className="classToolbar"><button onClick={()=>act(()=>open(id))}>Refresh class</button><button onClick={()=>{setRoom(undefined);publish(undefined);setID('');title('');describe('')}}>All classes</button></div>
 <div className="classSummary"><div><small>Assignments</small><strong>{tasks.length}</strong></div>{teacher&&<div><small>Students</small><strong>{Object.keys(roster).length}</strong></div>}<div><small>Your role</small><strong>{teacher?"Teacher":"Student"}</strong></div></div><p className="inviteCode">Room code <code data-testid="invite">{id}</code> · Save your workspace in Account to keep the room link.</p>
 <p>Sharing sends the editor, helper files, standard input and selected step to Firebase. Remove secrets first. Opening code never runs it automatically.</p>
 <section className="classSection"><h3>Class board · live revisions</h3>
 <p>Everyone in this class can publish. Load a revision, edit in Syntax in Action, then publish your changes. Check the latest code before replacing it.</p>
 {board&&<><b>Revision {board.version} · {labels[board.code.language]} · step {board.step}</b><pre>{board.code.source}</pre><button onClick={()=>window.lab.draft(board.code,board.step)}>Open shared revision</button></>}
 <button disabled={!program.source} onClick={()=>act(async()=>{
  if(!confirm('Share your current project with the entire class'+(board?' and replace revision '+board.version:'')+'?'))return
  await write(base+'/board/shared',own(),board?.version||0);say('Published to class.')
 })}>Publish editor</button></section>
 {teacher&&<section className="classSection"><h3>New assignment · {Object.keys(roster).length} enrolled</h3>
 <p>Your current {labels[program.language]} program will be the starter. Students can read all cases. Include newline characters in expected output.</p>
 <label>Assignment title<input maxLength={100} value={name} onChange={e=>title(e.target.value)}/></label>
 <label>Instructions<textarea maxLength={2000} value={description} onChange={e=>describe(e.target.value)}/></label>
 <label>Test cases (JSON)<textarea value={cases} onChange={e=>tests(e.target.value)}/></label>
 <button disabled={!name.trim()||!description.trim()||!program.source} onClick={()=>act(async()=>{
  const key=crypto.randomUUID()
  await write(base+'/tasks/'+key,{title:name,description,starter:valid(program),cases:parseCases(cases)})
  await open(id);describe('');await loadTask(key)
 })}>Assign to class</button></section>}
 <section className="classSection"><h3>Assignments</h3>
 {!tasks.length&&<p>No assignments yet. Refresh after your teacher posts one.</p>}
 <div className="taskList">{tasks.map(t=><button key={t.id} aria-pressed={active===t.id} onClick={()=>act(()=>loadTask(t.id))}>{t.title}</button>)}</div>
 {task&&<article className="taskDetail"><h3>{task.title}</h3><p>{task.description}</p>
 <details><summary>{labels[task.starter.language]} starter and {task.cases.length} checks</summary><pre>{task.starter.source}</pre><pre>{JSON.stringify(task.cases,null,2)}</pre></details>
 <div className="row"><button className="classPrimary" onClick={()=>window.lab.draft(task.starter)}>Open starter</button>
 <button onClick={()=>act(()=>loadTask(active))}>Refresh submissions</button>
 {!teacher&&<><button disabled={task.starter.language!==program.language} onClick={()=>act(()=>check(valid(program)))}>Test editor</button>
 <button className="classPrimary" disabled={!program.source||task.starter.language!==program.language} onClick={()=>act(async()=>{
  if(!confirm('Send this project to your teacher for review?'))return
  await write(path+'/answers/'+user,own(),answer?.version||0);await loadTask(active);say('Submission saved.')
 })}>Submit editor</button></>}</div>
 {teacher&&<><p>{answers.length} submitted · {done.length} reviewed · {done.length?'Mean '+(done.reduce((n,a)=>n+grades[a.id].score,0)/done.length).toFixed(1)+'/100':'No scores yet'}</p>
 <p>Awaiting submission · {Object.entries(roster).filter(([k])=>!answers.some(a=>a.id===k)).map(([,v])=>v).join(', ')||'None'}</p>
 {answers.map(a=><button key={a.id} onClick={()=>{pick(a.id);report('')}}>{roster[a.id]||a.id.slice(0,6)} · v{a.version}</button>)}</>}
 {answer&&<section><h3>{teacher?roster[answer.id]:'Your submission'} · revision {answer.version}</h3>
 <pre>{answer.code.source}</pre>
 <button onClick={()=>window.lab.draft(answer.code,answer.step)}>Open for visual review</button>
 <button onClick={()=>act(()=>check(answer.code))}>Test submission</button>
 {review&&<p>Feedback on revision {review.revision} · {review.score}/100 · {review.comment}</p>}
 {teacher&&<form key={answer.id+answer.version} onSubmit={e=>{
  e.preventDefault()
  const data=new FormData(e.currentTarget)
  act(async()=>{
   await write(path+'/reviews/'+answer.id,{revision:answer.version,score:Number(data.get('score')),comment:String(data.get('comment'))},review?.version||0)
   await loadTask(active,answer.id);say('Review saved.')
  })
 }}><label>Score out of 100<input type="number" name="score" min="0" max="100" required defaultValue={review?.score}/></label>
 <label>Feedback<textarea name="comment" required maxLength={1000} defaultValue={review?.comment}/></label>
 <button>Save review</button></form>}
 </section>}
 {result&&<output>{result}</output>}
 </article>}
 </section>
 </>}
 </fieldset>
 </div>
}
export default function Classroom(props:{program:Program;step:number}){
 if(!uid())return <div className="classroom"><h2>Classes</h2><p>{configured?'Sign in through Account to create or join a class.':'Classrooms require Firebase Auth and Firestore. This deployment is in guest mode. The roadmap and projects remain available.'}</p>{configured&&<button className="classPrimary" onClick={()=> (document.querySelector("#studioTabs button:nth-child(6)") as HTMLButtonElement|null)?.click()}>Open Account</button>}</div>
 return <Desk {...props}/>
}