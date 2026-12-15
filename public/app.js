'use strict'
const $=id=>document.getElementById(id), code=$('code'), lang=$('lang'), examples=$('examples'), screenOut=$('console')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
let tab=1,view=0,key='',cursor=0,events=[],timer,worker,watch,playing=false,breaks=new Set(),target=null,request
const eventAt=()=>events[cursor-1],depth=e=>e?.stackFrames.length||1
function save(k,v){try{localStorage.setItem('lens:'+k,v)}catch{$('save').textContent='Storage unavailable'}}
function read(k){try{return localStorage.getItem('lens:'+k)}catch{return null}}
function sync(){
 $('paint').scrollTop=$('gutter').scrollTop=code.scrollTop
 $('paint').scrollLeft=code.scrollLeft
}
function paint(){
 let lines=code.value.split('\n')
 $('paint').innerHTML=lines.map(s=>'<div>'+esc(s).replace(/("[^"]*"|'[^']*')|\b(if|else|for|in|while|int|def|return|void|static|public|class|print|range|break|continue|new|printf|cout|using|namespace)\b|\b\d+\b/g,(s,a,b)=>a?'<em>'+s+'</em>':b?'<i>'+s+'</i>':'<span>'+s+'</span>')+'</div>').join('')
 $('gutter').innerHTML=lines.map((_,i)=>'<button tabindex="-1" title="Toggle breakpoint" class="'+(breaks.has(i+1)?'bp':'')+'">'+(i+1)+'</button>').join('')
 sync()
}
$('gutter').onclick=e=>{if(e.target.tagName!=='BUTTON')return;let n=+e.target.textContent;if(!breaks.delete(n))breaks.add(n);paint();highlight()}
code.onscroll=sync
function highlight(){
 $('paint').querySelector('.here')?.classList.remove('here')
 let l=eventAt()?.sourceLine
 if(!l)return
 $('paint').children[l-1]?.classList.add('here')
 let y=(l-1)*25+16
 if(y<code.scrollTop||y+25>code.scrollTop+code.clientHeight)code.scrollTop=Math.max(0,y-code.clientHeight/2)
 sync()
}
function terminal(input=false){
 $('input').hidden=!input;screenOut.hidden=input
 $('stdin').classList.toggle('selected',input);$('stdout').classList.toggle('selected',!input)
}
$('stdin').onclick=()=>{terminal(true);$('input').focus()}
$('stdout').onclick=()=>terminal()
function pause(){clearTimeout(timer);playing=false;$('play').textContent='▶ Play'}
function stop(){
 pause();worker?.terminate();worker=null;clearTimeout(watch);request?.abort();request=null
 $('status').textContent='Local interpreter'
}
function clearRun(){
 stop();cursor=0;events=[];screenOut.textContent='';screenOut.className='';paint();render()
}
function feedback(s,bad=false){
 terminal();screenOut.textContent=s;screenOut.classList.toggle('err',bad)
 screenOut.scrollTop=screenOut.scrollHeight
}
function record(mode='trace',autoplay=true,source=code.value,done=null){
 clearRun();terminal();$('status').textContent='Running…'
 const problem=msg=>{stop();feedback(msg,true)}
 try{
 worker=new Worker('worker.js')
 worker.onerror=()=>problem('Worker unavailable. Serve the site over HTTP or HTTPS.')
 watch=setTimeout(()=>problem('Three-second limit reached.'),3000)
 worker.onmessage=({data:r})=>{
  stop()
  if(done&&!r.error){done(r.output);return}
  events=r.events
  if(mode==='run'||!events.length){
   feedback(r.output+(r.error?'\n'+r.error:''),!!r.error);$('status').textContent=r.error?'Error':'Run finished'
   $('message').textContent=r.error||'Run finished. Choose Visualize to inspect each operation.'
  }else{
   cursor=r.error?events.length:0;render()
   if(r.error)feedback(r.output+'\n'+r.error,true)
   else if(autoplay)play()
  }
  if(target!==null&&!r.error)$('result').textContent=r.output===target?'Matched!':'Output differs from the target.'
 }
 worker.postMessage({mode,language:lang.value,source,input:$('input').value})
 }catch(e){problem(e.message)}
}
function cards(vars,e){
 return Object.entries(vars).map(([name,v])=>{
  const hot=e.variable?.name===name||e.access?.name===name
  const cells=a=>'<div class="cells">'+a.map((x,i)=>'<div class="cell '+(hot&&e.access?.index===i?'hot':'')+'">'+esc(x)+'<small>'+i+'</small></div>').join('')+'</div>'
  const type=Array.isArray(v)?'array':Number.isInteger(v)?'int':typeof v
  return '<div class="card '+(hot?'hot':'')+'">'+esc(name)+'<small>'+type+'</small>'+
   (Array.isArray(v)?v.some(Array.isArray)?v.map(x=>cells(Array.isArray(x)?x:[x])).join(''):cells(v):'<div class="val">'+esc(JSON.stringify(v))+'</div>')+
   (hot&&e.variable?.previousValue!==undefined?'<small>was '+esc(JSON.stringify(e.variable.previousValue))+'</small>':'')+'</div>'
 }).join('')
}
function links(v){
 if(!Array.isArray(v.data))return ''
 let node=i=>'<span class="node '+(i===v.node?'hot':'')+'">#'+i+' · '+esc(v.data[i])+'</span>'
 if(Array.isArray(v.next)&&Number.isInteger(v.head)){
  let seen=new Set(),s='head',i=v.head
  while(Number.isInteger(i)&&i>=0&&i<v.data.length&&!seen.has(i)){
   seen.add(i);s+=' → '+node(i);i=v.next[i]
  }
  return '<div class="links">'+s+' → '+(i===-1?'null':seen.has(i)?'↻ #'+i:'invalid index')+'</div>'
 }
 if(Array.isArray(v.left)&&Array.isArray(v.right))return '<div class="links">'+v.data.map((_,i)=>node(i)+' → L '+esc(v.left[i])+' · R '+esc(v.right[i])).join('<br>')+'</div>'
 return ''
}
function render(){
 let e=eventAt(),f=e?.stackFrames.at(-1),v=f?.vars||{},output=events.slice(0,cursor).map(x=>x.stdoutDelta).join('')
 $('timeline').max=events.length;$('timeline').value=cursor
 $('step').textContent='Step '+cursor+' / '+events.length
 $('line').textContent=e?'Line '+e.sourceLine:'Ready'
 $('meta').textContent=['LIVE VARIABLES','CALL STACK','LOGICAL MEMORY'][view]+'   /   '+(f?.name||'main')+(e?'   ·   '+e.eventType:'')
 $('back').disabled=$('restart').disabled=!cursor
 $('over').disabled=$('next').disabled=cursor===events.length
 $('out').disabled=depth(e)<2
 $('play').disabled=!events.length
 let s=''
 if(e&&view===0&&tab===2)s='<div id="grid">'+[...output].map(ch=>ch==='\n'?'<br>':'<span>'+esc(ch===' '?'·':ch)+'</span>').join('')+'</div><div class="frame">Row '+output.split('\n').length+' · Column '+(output.split('\n').at(-1).length+1)+' · spaces shown as dots</div>'
 if(e&&view===0)s+=links(v)+cards(v,e)
 if(e&&view!==0)s=(view===2?'<small>Conceptual values by scope · no physical addresses</small>'+links(v):'')+[...e.stackFrames].reverse().map((frame,i)=>'<div class="frame '+(!i?'hot':'')+'"><b>'+esc(frame.name)+' · frame '+(depth(e)-i)+'</b><br>'+esc(JSON.stringify(frame.vars))+'</div>').join('')
 $('scene').innerHTML=s||'<div class="frame">'+(e?'No variables in this frame yet.':events.length?'Trace ready. Press Next to begin.':'Choose Visualize to watch your code run.')+'</div>'
 const detail=$('detail').selectedIndex
 $('message').textContent=!e?'Start with Visualize, then pause or step through the recording.':detail===2?JSON.stringify({...e,stackFrames:undefined}):detail===1?e.eventType+' · '+e.explanation:({declare:'Create a variable and store its first value. ',update:'Replace the stored value. ',operation:'Calculate the result. ',call:'Open a new local scope. ',iteration:'Start the next pass. ',output:'Send text to the console. '}[e.eventType]||'')+e.explanation
 if(events.length){feedback(output+(e?.eventType==='error'?'\n'+e.explanation:''),e?.eventType==='error');$('status').textContent=cursor===events.length?'Trace ended':'Trace replay'}
 highlight()
}
function jump(i){pause();cursor=Math.max(0,Math.min(events.length,i));render()}
function play(){
 if(playing){pause();return}
 if(!events.length)return
 if(cursor===events.length)cursor=0
 playing=true;$('play').textContent='Ⅱ Pause'
 function tick(){
  let speed=+$('speed').value
  do{
   let prev=eventAt();cursor++
   if(breaks.has(eventAt().sourceLine)&&prev?.sourceLine!==eventAt().sourceLine){pause();break}
  }while(!speed&&cursor<events.length)
  render()
  if(cursor>=events.length)pause()
  if(playing)timer=setTimeout(tick,800/speed)
 }
 tick()
}
$('play').onclick=play;$('stop').onclick=stop
$('run').onclick=()=>record('run');$('visualize').onclick=()=>record()
$('timeline').oninput=e=>jump(+e.target.value)
$('next').onclick=()=>jump(cursor+1);$('back').onclick=()=>jump(cursor-1);$('restart').onclick=()=>jump(0)
for(let k of ['over','out'])$(k).onclick=()=>{
 let i=cursor+1,d=depth(eventAt())-(k==='out'?1:0)
 while(i<events.length&&depth(events[i-1])>d)i++
 jump(i)
}
for(let x of [.1,.25,.5,1,2,5,10,0])$('speed').add(new Option(x?x+'×':'Instant',x,false,x===1))
$('detail').onchange=render
function changeView(i){
 view=i;[...$('views').children].slice(0,3).forEach((b,j)=>b.classList.toggle('selected',i===j));render()
}
;[...$('views').children].slice(0,3).forEach((b,i)=>b.onclick=()=>changeView(i))
$('full').onclick=()=>{document.body.classList.toggle('expand');sync()}
$('divider').onpointerdown=e=>{
 const d=$('divider');d.setPointerCapture(e.pointerId)
 d.onpointermove=ev=>{let r=$('work').getBoundingClientRect();$('work').style.setProperty('--split',Math.max(28,Math.min(70,100*(ev.clientX-r.left)/r.width))+'%');sync()}
 d.onlostpointercapture=()=>d.onpointermove=null
}

function persist(){save(key,code.value);save(key+':in',$('input').value)}
function loadExample(reset=false){
 let i=+examples.value,n=Math.min(6,Math.max(1,Math.floor(+$('rows').value)||4)),pat=tab===2
 $('rows').value=n
 key=lang.value+':'+(pat?'pattern:'+n:'lesson')+':'+i
 target=null;breaks.clear()
 let src=lesson(lang.value,i,pat?i:-1,n)
 code.value=reset?src:read(key)??src
 $('input').value=reset?'':read(key+':in')??''
 code.scrollTop=code.scrollLeft=0
 $('file').textContent=({python:'main.py',java:'Main.java',cpp:'main.cpp',c:'main.c'})[lang.value]
 $('guide').hidden=tab===1
 $('guide').innerHTML=pat?'Watch each print add to the grid. Try changing the inner loop bound.':lessons[i].slice(1).map((s,j)=>'<b>'+['Concept','Experiment','Practice','Challenge'][j]+'</b> '+s).join(' &nbsp; ')+' <button id="complete"></button>'
 if(!pat){
  let b=$('complete'),k='done:'+i
  const update=()=>b.textContent=read(k)==='yes'?'✓ Completed':'Mark complete'
  b.onclick=()=>{save(k,read(k)==='yes'?'no':'yes');update()};update()
 }
 clearRun();changeView(0);persist()
 if(!reset&&code.value===src)record('trace',false)
}
function section(i){
 tab=i
 const nav=[...document.querySelectorAll('nav button')]
 nav.forEach((b,j)=>b.classList.toggle('active',i===j))
 document.querySelector('h1').textContent=nav[i].textContent
 $('rowsBox').hidden=$('reverse').hidden=i!==2
 examples.replaceChildren()
 ;(i===2?patterns:lessons.map(l=>l[0])).forEach((s,k)=>{if(i!==3||[4,6,7,8,10].includes(k))examples.add(new Option(s,k))})
 examples.value=[0,1,1,6][i];loadExample()
}
document.querySelectorAll('nav button').forEach((b,i)=>b.onclick=()=>section(i))
$('reset').onclick=()=>{if(confirm('Replace this draft and input with the example?'))loadExample(true)}
examples.onchange=lang.onchange=$('rows').onchange=()=>loadExample()
$('reverse').onclick=()=>{
 const src=lesson(lang.value,0,+examples.value,+$('rows').value)
 record('run',false,src,output=>{
  target=output
  $('guide').innerHTML='<b>Recreate this output</b><pre>'+esc(output)+'</pre><span id="result">Write your solution and press Run.</span>'
  key+=':challenge';code.value=read(key)??'';clearRun()
 })
}
code.oninput=$('input').oninput=()=>{clearRun();persist()}
code.onkeydown=e=>{if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();code.setRangeText('    ',code.selectionStart,code.selectionEnd,'end');code.oninput()}}
document.onkeydown=e=>{
 if(document.querySelector('dialog').open)return
 if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();record();return}
 if(['INPUT','TEXTAREA','SELECT','BUTTON'].includes(e.target.tagName))return
 let b=({' ':'play',ArrowRight:'next',ArrowLeft:'back'})[e.key]
 if(b){e.preventDefault();$(b).click()}
}
$('theme').onclick=()=>save('theme',document.body.classList.toggle('night')?'night':'light')
document.body.classList.toggle('night',read('theme')==='night')
$('motion').checked=read('motion')==='true'
$('motion').onchange=()=>{document.body.classList.toggle('reduce',$('motion').checked);save('motion',$('motion').checked)}
$('motion').onchange()
$('limits').onclick=$('help').onclick=()=>document.querySelector('dialog').showModal()
if(window.RUN_API){
 $('native').hidden=false
 $('native').onclick=async()=>{
  if(!confirm('Send this program and input to '+window.RUN_API+' for native execution?'))return
  clearRun();const r=request=new AbortController()
  $('status').textContent='Native run…'
  watch=setTimeout(()=>{if(request===r){stop();feedback('Server request timed out',true)}},20000)
  try{
   let res=await fetch(window.RUN_API+'/run',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({language:lang.value,source:code.value,input:$('input').value}),signal:r.signal})
   let data=await res.json()
   if(request===r)feedback((data.output||'')+(data.error||''),!!data.error)
  }catch(e){if(request===r)feedback(e.message,true)}
  finally{if(request===r){stop();$('status').textContent='Native run'}}
 }
}
section(1)
