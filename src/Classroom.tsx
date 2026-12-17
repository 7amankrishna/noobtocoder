import {classTarget} from './Mobile'
import {useEffect,useState,useRef} from 'react'
import {type Program,labels,learning,languages} from './model'
import {submit,allowSend} from './runtime'
import {configured,uid,read,list,write,watch} from './firebase'
type Test={input:string;output:string}
type Task={hint?:string;due?:string;id:string;title:string;description:string;starter:Program;cases:Test[]}
type Answer={sent?:string;id:string;version:number;code:Program;step:number}
type Grade={rubric?:number[];score:number;comment:string;revision:number;version:number}
type Room={title:string;owner:string;alias:string}
const criteria=['Correctness','Clarity','Test coverage']
const weights=[50,30,20]
function Scoring({review}:{review?:Grade}){
 const [rubric,enable]=useState(!!review?.rubric)
 const [points,set]=useState(review?.rubric||[0,0,0])
 return <>
 <label><input type="checkbox" name="rubric" checked={rubric} onChange={e=>enable(e.target.checked)}/> Use rubric</label>
 {rubric&&criteria.map((name,i)=><label key={name}>{name} / {weights[i]}
 <input type="number" min="0" max={weights[i]} required name={'criterion'+i} defaultValue={points[i]} onChange={e=>set(points.map((v,j)=>i===j?Number(e.target.value):v))}/></label>)}
 <label>Score out of 100{rubric?<input name="score" type="number" readOnly value={points.reduce((a,b)=>a+b,0)}/>:<input type="number" name="score" min="0" max="100" required defaultValue={review?.score}/>}</label>
 </>
}
function safeURL(value:string){
 try{const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password?url.href:''}catch{return ''}
}
function valid(p:Program){
 if(!p||!languages.includes(p.language)||typeof p.source!=='string'||typeof p.input!=='string'||p.source.length>16000||p.input.length>4096)throw Error('Invalid shared program')
 const files=p.files||{},ext={python:'py',java:'java',c:'h',cpp:'hpp'}[p.language]
 if(Object.keys(files).length>6||Object.entries(files).some(([k,v])=>!/^[a-zA-Z][a-zA-Z0-9_]{0,38}\.[a-z]+$/.test(k)||k.split('.')[1]!==ext||/^main\./i.test(k)||typeof v!=='string'||v.length>16000))throw Error('Invalid helper')
 return {language:p.language,source:p.source,input:p.input,files}
}
function packet(raw:string){
 const data=JSON.parse(raw)
 return {sent:typeof data.sent==='string'?data.sent:undefined,code:valid(data.code),step:Number.isSafeInteger(data.step)&&data.step>0?data.step:0}
}
function parseCases(text:string):Test[]{
 const rows=JSON.parse(text)
 if(!Array.isArray(rows)||rows.length<1||rows.length>6||rows.some(t=>!t||typeof t.input!=='string'||typeof t.output!=='string'||t.input.length>4096||t.output.length>4096))throw Error('Use 1–6 JSON objects with input and output strings.')
 return rows.map(({input,output})=>({input,output}))
}
function Desk({program,step}:{program:Program;step:number}){
 const user=uid()!
 const [news,display]=useState<{text:string;link:string;date:number}[]>([]),[message,post]=useState(''),[link,resource]=useState('')
 const [hint,tip]=useState('')
 const [due,deadline]=useState(''),[filter,search]=useState(''),[student,find]=useState('')
 const [target,consume]=useState(()=>classTarget.current)
 const [room,setRoom]=useState<Room>(),[id,setID]=useState(''),[name,title]=useState(''),[alias,rename]=useState('')
 const [notice,say]=useState(''),[busy,lock]=useState(false),[tasks,assign]=useState<Task[]>([]),[active,select]=useState('')
 const [roster,students]=useState<Record<string,string>>({}),[answers,collect]=useState<Answer[]>([]),[grades,grade]=useState<Record<string,Grade>>({})
 const [description,describe]=useState(''),[cases,tests]=useState('[]')
 const [board,publish]=useState<Answer>(),[result,report]=useState<{input:string;output:string;actual:string;ok:boolean;error:string;ms:number}[]>([]),[selected,pick]=useState('')
 const abort=useRef<AbortController|null>(null)
 const base='rooms/'+id,teacher=room?.owner===user,task=tasks.find(t=>t.id===active),path=base+'/tasks/'+active
 useEffect(()=>{if(target){classTarget.current=undefined;act(()=>open(target.room))}},[])
 useEffect(()=>{if(target&&room&&id===target.room&&tasks.some(x=>x.id===target.id)&&!active&&!busy){consume(undefined);act(()=>loadTask(target.id))}},[room,busy])
 const answer=answers.find(a=>a.id===(teacher?selected:user))
 const review=answer&&grades[answer.id]
 const done=answers.filter(a=>grades[a.id]?.revision===a.version)
 function editTask(p:Program,step=0){
  classTarget.back={room:id,id:active,title:task!.title,user,description:task!.description,due:task!.due,hint:task!.hint,cases:task!.cases}
  window.lab.draft(p,step)
 }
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
 async function updates(root:string){
  const notices=await list(root+'/notices')
  display(notices.flatMap(({data})=>{
   try{
    const n=JSON.parse(data.body)
    return [{text:String(n.text),link:safeURL(n.link),date:Number(n.date)}]
   }catch{return []}
  }).sort((a,b)=>b.date-a.date))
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
   return {id:key,hint:String(t.hint||''),due:typeof t.due==='string'?t.due:undefined,title:String(t.title),description:String(t.description),starter:valid(t.starter),cases:parseCases(JSON.stringify(t.cases))}
  })
  if(owner)students(Object.fromEntries((await list(root+'/members')).map(x=>[x.key,String(x.data.alias)])))
  if(!learning.state.rooms.includes(key)&&learning.state.rooms.length<60){
   learning.state.rooms.push(key);learning.commit();document.dispatchEvent(new Event('lens-save'))
  }
  display([]);post('');resource('')
  await updates(root).catch(()=>say('Class updates unavailable. Check your connection and Firestore rules.'))
  setID(key);setRoom({title:String(data.title),owner:String(data.owner),alias:member?.alias||'Teacher'})
  search('');find('');assign(rows);select('');collect([]);grade({});title('');report([])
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
  collect(entriesA);pick(who||entriesA[0]?.id||'');select(k);report([])
 }
 async function check(p:Program){
  if(!task||!allowSend(false))return
  const controller=abort.current=new AbortController(),lines=[]
  for(const [i,c] of task.cases.entries()){
   if(controller.signal.aborted)break
   say('Running case '+(i+1))
   const started=performance.now()
   const r=await submit({...p,input:c.input},'run','teacher',controller.signal,()=>{})
   const ok=!r.error&&r.output===c.output
   lines.push({...c,ok,actual:r.output,error:r.error,ms:Math.round(performance.now()-started)})
   report([...lines])
   if(r.error)break
  }
  say('Checks are for practice. The teacher records the assessment.')
 }
 return <div className="classroom">
 <p role="status">{notice}</p>
 <fieldset className={room?"roomGrid":"joinGrid"} disabled={busy} style={{border:0,padding:0,minWidth:0}}>
 {!room?<><h2>Classroom</h2><p>Start a private class or join one with an invite. Use a nickname. Share the code only with your class.</p>
 <section className="joinStudent"><h3>Join a class</h3><div className="row">
 <input aria-label="Room code" placeholder="Room code" value={id} onChange={e=>setID(e.target.value.trim())}/>
 <input aria-label="Display name" maxLength={50} placeholder="Display name" value={alias} onChange={e=>rename(e.target.value)}/>
 <button onClick={()=>act(()=>open(id,true))}>Join class</button></div></section>
 <section className="joinTeacher"><h3>Teach a class</h3><div className="row"><input aria-label="Class name" maxLength={90} placeholder="Class name" value={name} onChange={e=>title(e.target.value)}/>
 <button disabled={!name.trim()} onClick={()=>act(async()=>{
  const key=crypto.randomUUID().replaceAll('-','')
  await write('rooms/'+key,{title:name.trim(),owner:user},0,true);await open(key)
 })}>Create class</button></div></section>
 {learning.state.rooms.length>0&&<section><h3>Recent rooms</h3>{learning.state.rooms.map(k=><button key={k} onClick={()=>act(()=>open(k))}>Open {k.slice(0,8)}…</button>)}</section>}</>:<>
 <div className="roadTop"><h2>{room.title}</h2><b>{room.alias}</b><button onClick={()=>act(()=>open(id))}>Refresh class</button><button onClick={()=>{setRoom(undefined);publish(undefined);setID('');title('');describe('')}}>All classes</button></div>
 <p>Room code <code data-testid="invite">{id}</code> · Save your workspace in Account to keep the room link.</p>
 <div className="roomInfo"><section><h3>Class updates</h3>
 {teacher&&<details><summary>Share an announcement</summary>
 <label>Message<textarea maxLength={1400} value={message} onChange={e=>post(e.target.value)}/></label>
 <label>Resource URL (optional)<input type="url" value={link} maxLength={1000} onChange={e=>resource(e.target.value)}/></label>
 <button disabled={!message.trim()} onClick={()=>act(async()=>{
  if(link&&!safeURL(link))throw Error('Use an HTTPS link without embedded credentials.')
  await write(base+'/notices/'+crypto.randomUUID(),{text:message.trim(),link,date:Date.now()})
  post('');resource('');await updates(base);say('Announcement published.')
 })}>Post to class</button></details>}
 {!news.length&&<p>No announcements to display.</p>}
 {news.map((n,i)=><article key={i}><small>{new Date(n.date).toLocaleString()}</small><p>{n.text}</p>
 {n.link&&<a href={n.link} target="_blank" rel="noopener noreferrer">Resource · {new URL(n.link).hostname}</a>}</article>)}
 </section>
 <p>Sharing sends the editor, helper files, standard input and selected step to Firebase. Remove secrets first. Opening code never runs it automatically.</p>
 <section><h3>Class board · live revisions</h3>
 <p>Everyone in this class can publish. Load a revision, edit in Syntax in Action, then publish your changes. Check the latest code before replacing it.</p>
 {board&&<><b>Revision {board.version} · {labels[board.code.language]} · step {board.step}</b><pre>{board.code.source}</pre><button onClick={()=>window.lab.draft(board.code,board.step)}>Open shared revision</button></>}
 <button disabled={!program.source} onClick={()=>act(async()=>{
  if(!confirm('Share your current project with the entire class'+(board?' and replace revision '+board.version:'')+'?'))return
  await write(base+'/board/shared',own(),board?.version||0);say('Published to class.')
 })}>Publish editor</button></section></div>
 {teacher&&<section className="compose"><h3>New assignment · {Object.keys(roster).length} enrolled</h3>
 <p>Your current {labels[program.language]} program will be the starter. Students can read all cases. Include newline characters in expected output.</p>
 <label>Assignment title<input maxLength={100} value={name} onChange={e=>title(e.target.value)}/></label>
 <label>Instructions<textarea maxLength={2000} value={description} onChange={e=>describe(e.target.value)}/></label>
 <label>Hint (optional)<input maxLength={500} value={hint} onChange={e=>tip(e.target.value)}/></label>
 <label>Deadline (local time, optional)<input type="datetime-local" value={due} onChange={e=>deadline(e.target.value)}/></label>
 <button onClick={()=>{
  if(!confirm('Replace title, instructions, hint and checks with a practice exercise? Your starter code stays unchanged.'))return
  title('Sum positive numbers')
  describe('Read one line of 1 to 100 space-separated integers. Print the sum of the positive numbers followed by a newline. Print 0 when there are no positive values.')
  tip('Start the total at zero. Add a number only when it is greater than zero.')
  tests(JSON.stringify([{input:'4 -1 7',output:'11\n'},{input:'0',output:'0\n'},{input:'-9 -2',output:'0\n'}],null,2))
 }}>Use positive sum exercise</button>
 <label>Test cases (JSON) · 1–6 pairs of input and output strings<textarea value={cases} onChange={e=>tests(e.target.value)}/></label>
 <button disabled={!name.trim()||!description.trim()||!program.source} onClick={()=>act(async()=>{
  const key=crypto.randomUUID()
  await write(base+'/tasks/'+key,{title:name,description,hint,due:due?new Date(due).toISOString():'',starter:valid(program),cases:parseCases(cases)})
  await open(id);tip('');deadline('');describe('');tests("[]");await loadTask(key)
 })}>Assign to class</button></section>}
 <section className="submissions"><h3>Assignments</h3>
 {!tasks.length&&<p>No assignments yet. Refresh after your teacher posts one.</p>}
 {tasks.length>0&&<input type="search" placeholder="Search assignments" aria-label="Search assignments" value={filter} onChange={e=>search(e.target.value)}/>}
 <div className="taskList">{tasks.filter(t=>t.title.toLowerCase().includes(filter.toLowerCase())).map(t=><button key={t.id} aria-pressed={active===t.id} onClick={()=>act(()=>loadTask(t.id))} aria-label={t.title}><b>{t.title}</b><span>{labels[t.starter.language]}</span><small>{t.due?new Date(t.due).toLocaleDateString():"Open"}</small></button>)}</div>
 {task&&<article><h3>{task.title}</h3>{task.due&&<p>Due {new Date(task.due).toLocaleString()} {Date.parse(task.due)<Date.now()?' · Deadline passed, late work accepted':''}</p>}<p style={{whiteSpace:'pre-wrap'}}>{task.description}</p>
 {task.hint&&<details><summary>Show a hint</summary><p>{task.hint}</p></details>}
 <details><summary>{labels[task.starter.language]} starter and {task.cases.length} checks</summary><pre>{task.starter.source}</pre><pre>{JSON.stringify(task.cases,null,2)}</pre></details>
 <div className="row"><button onClick={()=>editTask(task.starter)}>Open starter</button>
 <button onClick={()=>act(()=>loadTask(active))}>Refresh submissions</button>
 {!teacher&&<><button disabled={task.starter.language!==program.language} onClick={()=>act(()=>check(valid(program)))}>Test editor</button>
 <button disabled={!program.source||task.starter.language!==program.language} onClick={()=>act(async()=>{
  if(!confirm('Send this project to your teacher for review?'))return
  await write(path+'/answers/'+user,{...own(),sent:new Date().toISOString()},answer?.version||0);await loadTask(active);say('Submission saved.')
 })}>Submit editor</button></>}</div>
 {teacher&&<><p>{answers.length} submitted · {done.length} reviewed · {done.length?'Mean '+(done.reduce((n,a)=>n+grades[a.id].score,0)/done.length).toFixed(1)+'/100':'No scores yet'}</p>
 <p>Awaiting submission · {Object.entries(roster).filter(([k,v])=>v.toLowerCase().includes(student.toLowerCase())&&!answers.some(a=>a.id===k)).map(([,v])=>v).join(', ')||'None'}</p>
 <input aria-label="Search students" placeholder="Search students" value={student} onChange={e=>find(e.target.value)}/>
 <progress value={done.length} max={Math.max(1,Object.keys(roster).length)}/>
 <div className="roster"><table><thead><tr><th>Student</th><th>Revision</th><th>Assessment</th></tr></thead><tbody>
 {Object.entries(roster).filter(([,name])=>name.toLowerCase().includes(student.toLowerCase())).map(([id,name])=>{
  const a=answers.find(x=>x.id===id),g=grades[id]
  return <tr key={id}><td>{a?<button aria-pressed={selected===id} onClick={()=>{pick(id);report([])}}>{name}</button>:name}</td><td>{a?'v'+a.version:'Pending'}</td><td>{a?g?.revision===a.version?g.score+'/100':'Needs review':'—'}</td></tr>
 })}</tbody></table></div>
 {done.length>0&&<details><summary>Assessment breakdown</summary>
 {criteria.map((label,i)=>{
  const scored=done.filter(a=>Array.isArray(grades[a.id].rubric))
  if(!scored.length)return null
  const mean=scored.reduce((total,a)=>total+Number(grades[a.id].rubric![i]),0)/scored.length
  return <p key={i}>{label} · {mean.toFixed(1)} / {weights[i]} · {scored.length} rubric reviews <progress value={mean} max={weights[i]}/></p>
 })}
 {[[0,49],[50,69],[70,89],[90,100]].map(([lo,hi])=><p key={lo}>{lo}–{hi} · {done.filter(a=>grades[a.id].score>=lo&&grades[a.id].score<=hi).length} graded</p>)}
 </details>}</>}
 {answer&&<section><h3>{teacher?roster[answer.id]:'Your submission'} · revision {answer.version}</h3>{answer.sent&&<p>Submitted {new Date(answer.sent).toLocaleString()} · {labels[answer.code.language]} · device time</p>}
 <pre>{answer.code.source}</pre>
 <button onClick={()=>editTask(answer.code,answer.step)}>Open for visual review</button>
 <button onClick={()=>act(()=>check(answer.code))}>Test submission</button>
 {review&&<p>Feedback on revision {review.revision} · {review.score}/100 · {review.comment}</p>}
 {review&&Array.isArray(review.rubric)&&criteria.map((name,i)=><p key={name}>{name} · {Number(review.rubric?.[i])}/{weights[i]}</p>)}
 {teacher&&<form key={answer.id+':'+answer.version+':'+active} onSubmit={e=>{
  e.preventDefault()
  const data=new FormData(e.currentTarget)
  act(async()=>{
   await write(path+'/reviews/'+answer.id,{revision:answer.version,score:Number(data.get('score')),rubric:data.has('rubric')?criteria.map((_,i)=>Number(data.get('criterion'+i))):undefined,comment:String(data.get('comment'))},review?.version||0)
   await loadTask(active,answer.id);say('Review saved.')
  })
 }}><Scoring review={review}/>
 <label>Feedback<textarea name="comment" required maxLength={1000} defaultValue={review?.comment}/></label>
 <button>Save review</button></form>}
 </section>}
 {!!result.length&&<output className="caseTable"><b>{result.filter(r=>r.ok).length} of {task.cases.length} passed</b>
 {result.map((r,i)=><details key={i} open={!r.ok}><summary>{r.ok?'✓':'×'} Case {i+1} {r.ok?'passed':'failed'} · {r.ms} ms including startup</summary>
 <pre>Input    {JSON.stringify(r.input)}{'\n'}Expected {JSON.stringify(r.output)}{'\n'}Actual   {JSON.stringify(r.actual)}{'\n'}{r.error}</pre></details>)}</output>}
 </article>}
 </section>
 </>}
 </fieldset>
 </div>
}
export default function Classroom(props:{program:Program;step:number}){
 if(!uid())return <div className="classroom"><h2>Classroom</h2><p>{configured?'Sign in through Account to create or join a class.':'Classrooms require Firebase Auth and Firestore. This deployment is in guest mode. The roadmap and projects remain available.'}</p><button onClick={()=>document.querySelectorAll<HTMLButtonElement>('#studioTabs button')[configured?5:0].click()}>{configured?'Open account':'Open learning roadmap'}</button></div>
 return <Desk {...props}/>
}
