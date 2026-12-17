import {useMemo,useEffect,useState,useRef,lazy,Suspense,type CSSProperties} from 'react'
import {createRoot} from 'react-dom/client'
import {House,School,UserRound,BookOpen,Braces,Play,ScanLine,Sun,Moon,Maximize2,Minimize2,SlidersHorizontal,Undo2,TerminalSquare,FolderOpen,ChevronDown,Code2,PanelTop,GraduationCap,HelpCircle,X,Bookmark,Plus} from 'lucide-react'
import {useTrace} from './useTrace'
import {allowSend,runtimeLabel,endpoint,type Engine} from './runtime'
import {labels,languages,learning,lesson,patterns,files,type Lang,type Program} from './model'
import {topics,example} from './course'
import {Playback} from './Playback'
import {Stage} from './Stage'
import type {EditorHandle} from './Editor'
import '@fontsource-variable/dm-sans'
import '@fontsource-variable/jetbrains-mono'
import './style.css'
import './studio.css'
import Mobile,{classTarget,Dock,currentPage,lastLesson,type Page} from './Mobile'
import './atelier.css'
import './desktop.css'
import {Desktop,loop} from './Desktop'
import './workspace.css'
import Auth,{authPage,AccountLink} from './Auth'
import {restore} from './session'
const Roadmap=lazy(()=>import('./Roadmap'))
const Classroom=lazy(()=>import('./Classroom'))
window.firebaseClient=()=>import('./firebase')
const modern=createRoot(document.getElementById('modern')!)
window.studioView=(id,p,step)=>modern.render(<Suspense fallback={<p>Opening learning tools…</p>}>{id===0?<Roadmap language={p.language}/>:id===6?<Classroom program={p} step={step}/>:null}</Suspense>)
const Editor=lazy(()=>import('./Editor')),Learn=lazy(()=>import('./Learn'))
const shortestPath=`import heapq
graph = {
    'A': [('B', 4), ('C', 2)],
    'B': [('A', 4), ('C', 1), ('D', 5)],
    'C': [('A', 2), ('B', 1), ('D', 8)],
    'D': [('B', 5), ('C', 8)]
}
def shortest(start):
    dist = {v: float('inf') for v in graph}
    dist[start] = 0
    heap = [(0, start)]
    while heap:
        cost, node = heapq.heappop(heap)
        if cost > dist[node]:
            continue
        for nxt, weight in graph[node]:
            if cost + weight < dist[nxt]:
                dist[nxt] = cost + weight
                heapq.heappush(heap, (dist[nxt], nxt))
    return dist
print(shortest('A'))`
const isLearn=()=>location.hash.startsWith('#/learn')
function readRoute(){
 const [,mode,l,k]=location.hash.split('/')
 const language=languages.find(v=>v===l)||languages.find(v=>v===learning.read('v2-lang'))||'python'
 const i=mode==='learn'&&Number.isInteger(+k)&&topics[+k]?+k:0
 return {language,i,course:isLearn()}
}
function program(language:Lang,course:boolean,i:number){
 const id=course?'course:'+language+':'+i:'play:'+language
 let files={}
 try{files=JSON.parse(learning.read(id+':files')||'{}')}catch{}
 return {language,files,source:learning.read(id)??example(language,course?i:11),input:learning.read(id+':input')??''}
}
function App(){
 const [tabSize,tabs]=useState(learning.read('tabs')==='2'?2:4)
 const [page,setPage]=useState(currentPage)
 const hub=page!=='course'&&page!=='lab'
 const [route,setRoute]=useState(readRoute),{language:l,i,course}=route
 const [engine,engineSet]=useState<Engine>(learning.read('v3-mode')==='teaching'?'teaching':learning.read('v3-mode')==='model'?'model':'runtime')
 const real=engine!=='model'
 const t=useTrace(engine),editor=useRef<EditorHandle>(null),settings=useRef<HTMLDialogElement>(null),work=useRef<HTMLDivElement>(null)
 const [p,set]=useState<Program>(()=>program(l,course,i)),[version,bump]=useState(0),[sample,pick]=useState(course?i:11)
 const [pattern,pat]=useState(-1),[rows,row]=useState(4),[grid,tile]=useState(false),[panel,choose]=useState<'source'|'stage'>('source')
 const [expanded,expand]=useState(false),[input,showInput]=useState(false),[split,resize]=useState(()=>Math.min(65,Math.max(26,Number(learning.read('split'))||43))),[dark,theme]=useState(learning.read('theme')==='night'),[font,scale]=useState(()=>Math.max(12,Math.min(24,Number(learning.read('font'))||15))),[reduced,reduce]=useState(learning.read('motion')==='true')
 const [hint,info]=useState(''),[status,changed]=useState(0),[preview,paused]=useState(false),[target,challenge]=useState<string|null>(null)
 const touch=useRef([0,0]),trial=useRef<Worker|null>(null)
 const [file,switchFile]=useState('')
 useEffect(()=>{learning.write('split',String(split))},[split])
 const [reviewStep,review]=useState(0)
 function moduleAction(){
  const ext={python:'py',java:'java',cpp:'hpp',c:'h'}[l]
  const name=prompt('Name a helper file. Entry-file tracing only.',(l==='java'?'Helper':'helper')+'.'+ext)
  if(!name)return
  if(!/^[a-zA-Z][a-zA-Z0-9_]{0,38}\.[a-z]+$/.test(name)||name.split('.')[1]!==ext||/^main\./i.test(name)||name in (p.files||{})||Object.keys(p.files||{}).length>=6)return alert('Use a unique filename ending in .'+ext+' (up to 6 helpers).')
  edit({...p,files:{...p.files,[name]:''}})
  switchFile(name)
 }
 const key=course?'course:'+l+':'+i:'play:'+l
 const lines=useMemo(()=>p.source.split("\n"),[p.source])
 const baseline=pattern>=0?lesson(l,0,pattern,rows):sample===97?loop:sample===98?shortestPath:example(l,sample)
 const save=(x:Program,id=key)=>{learning.write(id,x.source);learning.write(id+':input',x.input);learning.write(id+':files',JSON.stringify(x.files||{}))}
 function edit(x:Program){
  review(0);t.clear();paused(false);set(x);save(x);info('')
 }
 function load(x:Program,j:number,pattern=-1,autoplay=false){
  switchFile('');review(0);trial.current?.terminate();challenge(null);t.clear(true);set(x);bump(n=>n+1);pick(j);pat(pattern);tile(pattern>=0);paused(false);showInput(false);info('');choose(autoplay?'stage':'source')
  if(autoplay&&(engine!=='runtime'||allowSend(true)))t.run(x)
 }
 function changeTheme(){theme(!dark);learning.write('theme',dark?'light':'night')}
 function go(next:Page){
  if(next===page&&next!=='home')return
  const lang=languages.find(v=>v===learning.read('v2-lang'))||l
  learning.write('started','1')
  if(next==='lab'||next==='course'){
   if(lang===l&&course===(next==='course')&&hub){
    history.pushState(null,'',course?'#/learn/'+l+'/'+i:'#/syntax/'+l)
    setPage(next);window.scrollTo(0,0);return
   }
   navigate(next==='course',lang,lastLesson(lang));return
  }
  t.pause();setPage(next);expand(false)
  if(location.hash!=='#/'+next)history.pushState(null,'','#/'+next)
  window.scrollTo(0,0)
 }
 function navigate(course:boolean,language=l,n=i,x?:Program,autoplay=false){
  setPage(course?'course':'lab')
  if(course)learning.write('resume:'+language,String(n))
  const hash=course?'#/learn/'+language+'/'+n:'#/syntax/'+language
  if(location.hash!==hash)history.pushState(null,'',hash)
  setRoute({course,language,i:n});learning.write('v2-lang',language)
  const next=x||program(language,course,n)
  load(next,course?n:11,-1,autoplay)
  if(x){const id='play:'+language,old=learning.read(id)
   if(old&&old!==x.source){learning.write('previous:'+language,old);learning.write('previous:'+language+':input',learning.read(id+':input')||'')}
   if(old&&old!==x.source)learning.write('previous:'+language+':files',learning.read(id+':files')||'{}')
   save(next,id)
  }
  expand(false);window.scrollTo(0,0)
 }
 function start(mode:'run'|'trace'='trace',onFinish?:(r:import('./model').Recording)=>void){
  if(engine==='runtime'&&!allowSend(mode==='trace')){onFinish?.({events:[],output:'',error:'Cancelled'});return}
  paused(false);info(engine==='teaching'?'Teaching · in browser':real?runtimeLabel(l):'Step model')
  switchFile('')
  t.run(p,mode,r=>{if(mode==='trace'&&reviewStep&&r.events.length){t.pause();setReviewCursor.current=Math.min(reviewStep,r.events.length);review(0)}onFinish?.(r)});choose('stage')
  if(course)work.current?.scrollIntoView({block:'start'})
 }
 function previewResult(x:Program,action:(s:string)=>void){
  trial.current?.terminate()
  const w=trial.current=new Worker('/worker.js')
  const kill=()=>{w.terminate();if(trial.current===w)trial.current=null}
  const timeout=setTimeout(()=>{if(trial.current===w){kill();info('Prediction timed out')}},3000)
  w.onmessage=({data})=>{clearTimeout(timeout);if(trial.current!==w)return;kill();action(data.output)}
  w.onerror=()=>{clearTimeout(timeout);kill();info('Worker unavailable')}
  w.postMessage({...x,mode:'run'})
 }
 function predict(guess:string){
  return new Promise<string>(resolve=>start('trace',result=>{
   if(result.error){resolve(result.error);return}
   const first=result.output.split('\n')[0];resolve(guess===first?'Correct. Follow the first print.':'The first line is '+JSON.stringify(first)+'. Inspect the reads before it.')
  }))
 }
 function reverse(){
  previewResult({...p,source:baseline},text=>{
   load({...p,source:''},sample,pattern);challenge(text)
  })
 }
 function openStudio(tab:number){
  t.pause()
  window.launchStudio({...p,label:labels[l],events:t.events,cursor:t.at,example:Math.min(sample,10),pattern,rows,file:p.name||files[l],baseline},tab)
 }
 const setReviewCursor=useRef(0)
 useEffect(()=>{if(setReviewCursor.current){t.jump(setReviewCursor.current);setReviewCursor.current=0}},[t.data])
 const close=()=> (document.getElementById('studio') as HTMLDialogElement).close()
 window.lab={draft:(x,n=0)=>{close();engineSet('teaching');learning.write('v3-mode','teaching');navigate(false,x.language,0,x);review(n);if(n)info('Visualize to revisit step '+n)},lessonAt:(language,n)=>{close();navigate(true,language,n)},pause:t.pause,open:x=>navigate(false,x.language,0,x,false),learn:n=>navigate(true,l,n),reset:()=>{classTarget.back=undefined;classTarget.current=undefined;const next=program(l,false,0);navigate(false,l,0);return next}}
 useEffect(()=>{
  if(!hub&&!course&&!real&&p.source===example(l,11)){t.run(p,'preview');paused(true)}
  const pop=()=>{
   if(authPage()){close();settings.current?.close();return}
   const next=currentPage()
   close();settings.current?.close()
   if(next==='home'||next==='profile'||next==='welcome'){setPage(next);t.pause();expand(false);return}
   const r=readRoute();navigate(r.course,r.language,r.i)
  }
  const refresh=()=>changed(n=>n+1)
  const studio=document.getElementById('studio')!
  studio.addEventListener('close',refresh)
  window.addEventListener('popstate',pop)
  return ()=>{studio.removeEventListener('close',refresh);window.removeEventListener('popstate',pop);trial.current?.terminate()}
 },[])
 useEffect(()=>{
  document.documentElement.dataset.theme=dark?'night':'day'
  document.documentElement.dataset.motion=reduced?'off':'on'
  document.title='CodeLens · '+(hub?page:course?topics[i]:'Syntax in Action')
  document.querySelector('meta[name=theme-color]')?.setAttribute('content',dark?'#141c18':'#fcfbf8')
 },[dark,reduced,i,course,page])
 useEffect(()=>{
  function keys(e:KeyboardEvent){
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'&&expanded){e.preventDefault();saveDraft();return}
   if(hub||document.querySelector('dialog[open]'))return
   if(e.key==='Escape'){expand(false);return}
   if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();start();return}
   if((e.target as HTMLElement).closest('input,textarea,button,select,summary,[contenteditable]'))return
   if(e.key===' '){e.preventDefault();t.total?t.toggle():start()}
   if(e.key==='ArrowLeft')t.jump(t.at-1)
   if(e.key==='ArrowRight')t.jump(t.at+1)
  }
  window.addEventListener('keydown',keys)
  return ()=>window.removeEventListener('keydown',keys)
 })
 function setExample(j:number,n=rows){
  const a=j>=100?j-100:-1
  const x={language:l,source:a>=0?lesson(l,0,a,n):j===97?loop:j===98?shortestPath:example(l,j),input:''}
  load(x,a>=0?0:j,a);row(n)
 }
 function saveDraft(){save(p);info(learning.warning||(learning.address?'Draft kept for this session':'Draft saved on this device'))}
 function walk(x:Program){
  engineSet('teaching');learning.write('v3-mode','teaching');navigate(false,x.language,0,x)
  if(x.source===loop)pick(97)
  if(x.source===shortestPath)pick(98)
  if(x.source===loop||x.source===shortestPath)setWalk(x)
 }
 const [walkthrough,setWalk]=useState<Program>()
 useEffect(()=>{
  if(!walkthrough)return
  setWalk(undefined)
  t.run(walkthrough,'trace',r=>{
   const entry=r.events.find(e=>{const v=e.stackFrames.at(-1)?.vars;return walkthrough.source===loop?v?.total===6&&v.n===4:v?.node==='C'&&v.dist})
   if(entry){t.pause();setReviewCursor.current=entry.step}
  })
 },[walkthrough])
 useEffect(()=>{
  function account(){openStudio(5)}
  document.addEventListener('account-open',account)
  return ()=>document.removeEventListener('account-open',account)
 })
 const previewLabel=preview&&t.s?.eventType==='output'&&!t.playing?'Example paused':''
 return <div className={'shell '+(expanded?'focus ':'')+(course?'course ':'')} style={{'--split':split+'%','--size':font+'px'} as CSSProperties}>
 {!expanded&&page!=='welcome'&&<Dock page={page} go={go} studio={openStudio}/>}
 {page!=='welcome'&&<header className={'mast'+(hub?' hubHeader':'')}>
 {!expanded&&<Desktop key={page} page={page} go={go} studio={openStudio} settings={()=>settings.current?.showModal()} lang={l} open={walk} save={saveDraft} lesson={n=>navigate(true,l,n)} graph={()=>walk({language:'python',source:shortestPath,input:''})}/>}
 <a href="#/home"  onClick={e=>{e.preventDefault();go('home')}} className="wordmark"><img src="/mark.svg" alt=""/>CodeLens</a>
 <nav aria-label="Main navigation">
 <button aria-current={page==='home'?'page':undefined} onClick={()=>go('home')}><House/>Home</button>
 <button aria-current={page==='course'?'page':undefined} onClick={()=>go('course')}><BookOpen/>Learn Programming</button>
 <button aria-current={page==='lab'?'page':undefined} onClick={()=>go('lab')}><Braces/>Syntax in Action</button>
 <button onClick={()=>openStudio(6)}><School/>Classes</button>
 </nav>
 <div className="account"><AccountLink/><button title="Theme" aria-label="Toggle theme" onClick={changeTheme}>{dark?<Sun/>:<Moon/>}</button>
 <button aria-label="Settings and syntax guide" onClick={()=>settings.current?.showModal()}><SlidersHorizontal/></button>
 <button className="desktopOnly" title="Profile" aria-current={page==='profile'?'page':undefined} aria-label="Profile" onClick={()=>go('profile')}><UserRound/></button>
 <button onClick={()=>openStudio(0)}><GraduationCap/> My learning{learning.dirty?' •':''}</button></div></header>}
 {hub&&<Mobile key={page+status} page={page} lang={languages.find(v=>v===learning.read('v2-lang'))||l} go={go} studio={openStudio} lesson={(lang,n)=>navigate(true,lang,n)} settings={()=>settings.current?.showModal()} dark={dark} theme={changeTheme}/>}
 {!hub&&<div>

 <main className="lab">
 {course&&<Suspense fallback={<p>Opening your course…</p>}><Learn switchLanguage={language=>navigate(true,language,i)} key={l+i+':'+status} language={l} i={i} select={n=>navigate(true,l,n)} transfer={()=>navigate(false,l,i,p)} check={predict} shown={!!t.total}/></Suspense>}
 <div className="workbench" ref={work} data-panel={panel}>
 {classTarget.back&&learning.address&&<div className="row assignmentBar"><details>
 <summary>Problem</summary><article><h3>{classTarget.back.title}</h3>
 <p>{classTarget.back.description}</p>
 {classTarget.back.due&&<small>Due {new Date(classTarget.back.due).toLocaleString()}</small>}
 {classTarget.back.hint&&<details><summary>Hint</summary>{classTarget.back.hint}</details>}
 {classTarget.back.cases.map((item,i)=><div key={i}><b>Case {i+1}</b><pre>Input{String.fromCharCode(10)}{item.input}</pre><pre>Expected{String.fromCharCode(10)}{item.output}</pre></div>)}
 </article></details><button onClick={()=>{classTarget.current=classTarget.back;openStudio(6)}}>Return to assignment · {classTarget.back.title}</button><button aria-label="Dismiss assignment" onClick={()=>{classTarget.back=undefined;changed(n=>n+1)}}><X/></button></div>}
 <div className="toolsRow">
 <label className="picker"><Code2/><select aria-label="Language" value={l} onChange={e=>navigate(course,e.target.value as Lang)}>{languages.map(v=><option key={v} value={v}>{labels[v]}</option>)}</select><ChevronDown/></label>
 {!course?<><label className="picker examples"><FolderOpen/><select aria-label="Examples" value={p.source===baseline?pattern>=0?pattern+100:sample:-1} onChange={e=>setExample(+e.target.value)}>
 <option value="-1" disabled>My program</option><optgroup label="Programs">{real&&l==="python"&&<><option value="97">Loop walkthrough</option><option value="98">Dijkstra · heapq</option></>}{topics.map((x,j)=><option value={j} key={x}>{x}</option>)}</optgroup>
 <optgroup label="Pattern lab">{patterns.map((x,j)=><option value={100+j} key={x}>{x}</option>)}</optgroup></select><ChevronDown/></label>
 {pattern>=0&&<><label>Rows <select aria-label="Rows" value={rows} onChange={e=>setExample(pattern+100,+e.target.value)}>{[1,2,3,4,5,6].map(n=><option key={n}>{n}</option>)}</select></label><button onClick={reverse}>Reverse challenge</button></>}
 </>:<b>{topics[i]}</b>}
 <select className="engineSelect" aria-label="Execution engine" value={engine} onChange={e=>{const value=e.target.value as Engine;t.clear();engineSet(value);info('');paused(false);learning.write('v3-mode',value)}}>
 <option value="runtime">{runtimeLabel(l)}</option><option value="teaching">Teaching · browser</option><option value="model">Step model · basics</option></select>
 <div className="actions"><button title="Projects" aria-label="Projects" onClick={()=>openStudio(2)}><Bookmark/></button>
 <button className="run" onClick={()=>start('run')}><Play/>Run</button><button className="primary" onClick={()=>start()}><ScanLine/>Visualize</button>
 <button aria-label={expanded?'Exit focus':'Focus mode'} onClick={()=>expand(!expanded)}>{expanded?<Minimize2/>:<Maximize2/>}</button></div>
 </div>
 {target!==null&&<div className="target"><pre>{target}</pre>Reproduce this pattern. {t.data.output===target&&!t.data.error?'Matched!':'Edit the program and run to compare.'}<button onClick={()=>challenge(null)}>Close</button></div>}
 <div className="mobileTabs"><button aria-pressed={panel==='source'} onClick={()=>choose('source')}><Code2/>Code</button><button aria-pressed={panel==='stage'} onClick={()=>choose('stage')}><PanelTop/>Trace &amp; output</button></div>
 <div className="panes" onTouchStart={e=>{touch.current=[e.touches[0].clientX,e.touches[0].clientY]}} onTouchEnd={e=>{
  const dx=e.changedTouches[0].clientX-touch.current[0],dy=e.changedTouches[0].clientY-touch.current[1]
  if(Math.abs(dx)>85&&Math.abs(dy)<40)choose(dx<0?'stage':'source')
 }}>
 <section className="sourcePane">
 <div className="filename"><span className="fileDot"/>{Object.keys(p.files||{}).length?<select aria-label="Project file" value={file} onChange={e=>switchFile(e.target.value)}><option value="">{files[l]}</option>{Object.keys(p.files||{}).map(k=><option key={k}>{k}</option>)}</select>:<b>{p.name||files[l]}</b>}
 {!course&&<button title="Add helper file" aria-label="Add helper file" onClick={moduleAction}>+ File</button>}
 {file&&<button title="Remove helper" aria-label="Remove helper" onClick={()=>{if(confirm('Remove '+file+'?')){const files={...p.files};delete files[file];switchFile('');edit({...p,files})}}}><X/></button>}<span className="spacer"/><button className="draftSave" title="Save draft · Ctrl S" onClick={saveDraft}>Save</button><button title="Reset to example" aria-label="Reset to example" onClick={()=>{if(confirm('Replace this draft with the original example?')){const x={language:l,source:baseline,input:''};load(x,sample,pattern);save(x)}}}><Undo2/></button><button title="New blank program" aria-label="New blank program" onClick={()=>{if((!p.source.trim()&&!Object.keys(p.files||{}).length)||confirm('Clear this editor? Save any work you need in Projects first.')){const x={language:l,source:'',input:''};load(x,11);save(x)}}}><Plus/></button></div>
  {!!Object.keys(p.files||{}).length&&<div className="fileTabs">{['',...Object.keys(p.files||{})].map(name=><button key={name} aria-pressed={file===name} onClick={()=>switchFile(name)}>{name||files[l]}</button>)}</div>}
 <Suspense fallback={<div className="loading">Loading editor…</div>}><Editor tabSize={tabSize} ref={editor} key={version+':'+file} source={file?p.files?.[file]||'':p.source} language={l} line={file?0:t.s?.sourceLine||0} error={t.s?.eventType==='error'} points={file?[]:t.points} toggle={file?()=>info('Breakpoints are available in the entry file'):t.point} onEdit={source=>edit(file?{...p,files:{...p.files,[file]:source}}:{...p,source})}/></Suspense>
 <div className="symbols">{['    ',':','(',')','{','}','[',']','=',';'].map(x=><button key={x} onClick={()=>editor.current?.insert(x)}>{x.trim()||'Tab'}</button>)}</div>
 {input&&<textarea aria-label="Standard input" placeholder="One value per line" value={p.input} onChange={e=>edit({...p,input:e.target.value})}/>}
 <div className="sourceFoot"><button aria-expanded={input} onClick={()=>showInput(!input)}><TerminalSquare/>Input{p.input?' •':''}<ChevronDown/></button><div className="editActions">{['Undo','Redo','Indent'].map(a=><button key={a} onClick={()=>editor.current?.action(a)}>{a}</button>)}</div><span>{t.points.length?t.points.length+' breakpoint(s)':'Click line numbers for breakpoints'}</span></div>
 </section>
 <div className="divider" aria-valuemin={26} aria-valuemax={65} title="Drag to resize or double-click to reset" onDoubleClick={()=>resize(43)} role="separator" aria-label="Resize panes" aria-valuenow={Math.round(split)} aria-orientation="vertical" tabIndex={0} onKeyDown={e=>{if(e.key.startsWith('Arrow')){e.stopPropagation();resize(Math.min(65,Math.max(26,split+(e.key==='ArrowLeft'?-2:2))))}}} onPointerDown={e=>e.currentTarget.setPointerCapture(e.pointerId)} onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId)){const r=e.currentTarget.parentElement!.getBoundingClientRect();resize(Math.max(26,Math.min(65,(e.clientX-r.left)/r.width*100)))}}}/>
 <Stage source={p.source} walk={()=>walk({language:"python",source:loop,input:""})} native={real} activeLine={lines[(t.s?.sourceLine||0)-1]||''} t={t} pattern={pattern>=0} grid={grid} setGrid={tile}/>
 </div>
 <Playback t={t} start={()=>start()}/>
 <footer><button onClick={()=>settings.current?.showModal()}><HelpCircle/>Runtime guide</button><span>{learning.warning||hint||previewLabel}</span><button onClick={()=>openStudio(4)}>Trace tutor</button><button onClick={()=>openStudio(1)}>Practice · basics</button><button onClick={()=>openStudio(3)}>Compare · basics</button></footer>
 </div></main>
 </div>}<dialog ref={settings} className="settings"><button aria-label="Close" onClick={()=>settings.current?.close()}><X/></button><h2>Workspace settings</h2>
 <label>Editor size · {font}px <input aria-label="Editor size" type="range" min="12" max="24" value={font} onChange={e=>{scale(+e.target.value);learning.write('font',e.target.value)}}/></label>
 <label><input type="checkbox" checked={reduced} onChange={e=>{reduce(e.target.checked);learning.write('motion',String(e.target.checked))}}/> Reduce motion</label>
 <label>Indent width <select aria-label="Indent width" value={tabSize} onChange={e=>{tabs(+e.target.value);learning.write('tabs',e.target.value)}}><option value="2">2 spaces</option><option value="4">4 spaces</option></select></label>
 <pre className="fontPreview" style={{fontSize:font}}>for n in numbers:{'\n'+' '.repeat(tabSize)}total += n</pre>
 <h3>Real runtime</h3>
 <p>Python uses CPython in a disposable WebAssembly worker. C and C++ use Clang and a WASI system library. The first run downloads the toolchain. Browser jobs have no network or host files. Python records frames and output. Browser Clang shows output writes only, which can be buffered.</p>
 <p>{endpoint(false)?'Run uses the configured isolated service.':'Java uses javac and TeaVM in your browser.'} {endpoint(true)?'Debugger service configured.':'Detailed C, C++ and Java tracing needs the debugger service.'} No third-party packages are fetched at execution time.</p>
 <h3>Teaching · browser</h3><p>All four languages run locally. Java needs WebAssembly GC. Its standard library is partial. Large downloads happen on first use. Python data science packages are unavailable in this build.</p><h3>Step model · basics</h3><p>This optional interpreter models basic syntax for extra expression animations. Use initialized integers, simple strings, braced or indented conditions, loops, functions, recursion and arrays. Open Examples for supported forms. Memory shows logical values.</p><p>Use input() in Python, scanf("%d", &amp;x) in C or cin &gt;&gt; x in C++ with initialized integers. Choose Teaching for Java Scanner.</p>
 <p>Object definitions, imports, arbitrary libraries, native pointers, precise types, floats and block scope are outside this model. Unsupported programs may differ from native behavior. Up to 16,000 source characters, 2,000 events, 40 frames, 512 cells and 8,192 output characters per run. Three-second worker limit.</p>
 <h3>Shortcuts</h3><p>Ctrl / ⌘ Enter visualizes. Outside the editor, Space toggles play and arrows step. Escape leaves focus mode. Click a variable for its history or printed text for its origin.</p>
 {!course&&learning.read('previous:'+l)&&<button style={{float:'none'}} onClick={()=>{const old=learning.read('previous:'+l)!;settings.current?.close();navigate(false,l,0,{language:l,source:old,files:JSON.parse(learning.read('previous:'+l+':files')||'{}'),input:learning.read('previous:'+l+':input')||''})}}>Restore previous playground draft</button>}
 <a href="/classic.html">Open classic workspace</a></dialog></div>
}
function Root(){
 const [mode,page]=useState(authPage)
 const [stage,setStage]=useState<'loading'|'ready'|'error'>('loading')
 function init(){
  setStage('loading')
  restore().then(()=>setStage('ready')).catch(()=>setStage('error'))
 }
 useEffect(()=>{
  init()
  const change=()=>page(authPage())
  window.addEventListener('hashchange',change)
  return ()=>window.removeEventListener('hashchange',change)
 },[])
 useEffect(()=>{
  if(stage==='ready'&&mode&&learning.address)location.replace('#/home')
  if(mode)document.documentElement.dataset.theme=learning.read('theme')==='night'?'night':'day'
 },[stage,mode])
 if(stage==='error')return <main className="accessBody"><h1>Progress unavailable</h1><p>We couldn’t load your cloud workspace. Check your connection and try again.</p><button onClick={init}>Try again</button><button onClick={async()=>{await window.accountSync.logout();location.reload()}}>Continue as guest</button></main>
 if(stage==='loading')return <p role="status" className="accessBody">Opening CodeLens…</p>
 if(mode&&!learning.address)return <Auth key={mode} mode={mode}/>
 return <App/>
}
createRoot(document.getElementById('root')!).render(<Root/>)

