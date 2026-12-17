import {useState} from 'react'
import {ArrowRight} from 'lucide-react'

const modes=['Linked list','Stack','Queue','Binary search tree','Hash table','Graph']
type Edge=[number,number]
type Snapshot={data:number[];edges:Edge[];note:string;order:number[]}
const initial:Snapshot={data:[],edges:[],note:'Insert a value to begin.',order:[]}
function tree(data:number[]){
 const edges:Edge[]=[],depth=new Map<number,number>()
 data.forEach((v,i)=>{
  let n=data[0],d=0
  while(n!==v){
   const link=edges.find(([p,c])=>p===n&&(c<n)===(v<n))
   d++
   if(!link){edges.push([n,v]);break}
   n=link[1]
  }
  depth.set(v,d)
 })
 return {edges,depth}
}
const bucket=(v:number)=>(v%7+7)%7
export default function Structures({close}:{close:()=>void}){
 const [mode,pick]=useState(0),[value,change]=useState(''),[other,end]=useState('')
 const [steps,save]=useState([initial]),[at,seek]=useState(0)
 const {data,edges,note,order}=steps[at]
 const stack=mode===1,queue=mode===2,bst=mode===3,hash=mode===4,graph=mode===5
 const x=Number(value),y=Number(other),valid=/^-?\d{1,3}$/.test(value)
 const sorted=data.slice().sort((a,b)=>a-b),t=tree(data)
 const links=bst?t.edges:edges
 function record(note:string,order:number[]=[],values=data,pairs=edges){
  save([...steps.slice(0,at+1),{note,order,data:values,edges:pairs}]);seek(at+1)
 }
 const insert=stack?'Push':queue?'Enqueue':'Insert',remove=stack?'Pop':queue?'Dequeue':'Delete'
 function add(){
  if(data.includes(x))return record('Keys must be unique in this exercise.',[x])
  record(insert+' '+x+(hash?' into bucket '+bucket(x):''),[x],[...data,x])
 }
 function del(){
  const n=stack?data[data.length-1]:queue?data[0]:x
  if(!data.includes(n))return record(n+' is absent.')
  const values=data.filter(k=>k!==n)
  if(bst){
   const sub=t.edges.filter(([p])=>p===n)
   if(sub.length===2){
    const next=sorted[sorted.indexOf(n)+1]
    values.splice(values.indexOf(next),1)
    values.splice(data.indexOf(n),0,next)
   }
  }
  record(remove+' '+n,[],values,edges.filter(e=>!e.includes(n)))
 }
 function traverse(search=false){
  let path=stack?[...data].reverse():bst?sorted:hash?[...data].sort((a,b)=>bucket(a)-bucket(b)):data
  if(graph){
   const start=valid&&data.includes(x)?x:data[0]
   path=[start]
   for(const n of path)for(const [a,b] of edges){
    if(a===n&&!path.includes(b))path.push(b)
    if(b===n&&!path.includes(a))path.push(a)
   }
  }
  if(search&&bst){
   path=[]
   let n:number|undefined=data[0]
   while(n!==undefined){
    path.push(n)
    if(n===x)break
    const current:number=n
    n=t.edges.find(([a,b])=>a===current&&(b<a)===(x<a))?.[1]
   }
  }
  if(search&&hash)path=path.filter(v=>bucket(v)===bucket(x))
  if(search&&graph)path=[...data]
  const idx=path.indexOf(x)
  if(search&&idx>=0)path=path.slice(0,idx+1)
  record(search?(idx<0?'No match for ':'Found ')+x:graph?'Breadth-first traversal':bst?'In-order traversal':'Traversal',path)
 }
 function cell(v:number){return <b key={v} className={order.includes(v)?'visited':''}>{v}</b>}
 const point=(v:number)=>{
  const a=2*Math.PI*data.indexOf(v)/data.length
  return bst?[34+sorted.indexOf(v)*56,36+62*t.depth.get(v)!]:[330+253*Math.sin(a),183-140*Math.cos(a)]
 }
 return <><header><b>Data structures</b><button onClick={close}>Close</button></header>
 <section className="structureLab">
 <aside>{modes.map((name,i)=><button key={name} aria-pressed={mode===i} onClick={()=>{pick(i);save([initial]);seek(0);change('');end('')}}>{name}</button>)}<small>Switching structures starts a new exercise.</small></aside>
 <article><h2>{modes[mode]}</h2><div className="row">
 <input aria-label="Integer key" placeholder="Key" value={value} onChange={e=>change(e.target.value)}/>
 <button className="primary" disabled={!valid||data.length>=12} onClick={add}>{insert}</button>
 <button disabled={!data.length||(!valid&&!stack&&!queue)} onClick={del}>{remove}</button>
 <button disabled={!valid||!data.length} onClick={()=>traverse(true)}>Search</button>
 <button disabled={!data.length} onClick={()=>traverse()}>{graph?'BFS':'Traverse'}</button>
 {graph&&<><input aria-label="Second key" placeholder="To" value={other} onChange={e=>end(e.target.value)}/><button disabled={!valid||!other||!data.includes(y)||!data.includes(x)||x===y} onClick={()=>{
 const existing=edges.find(e=>e.includes(x)&&e.includes(y))
 record((existing?'Disconnect ':'Connect ')+x+' and '+y,[x,y],data,existing?edges.filter(e=>e!==existing):[...edges,[x,y]])
 }}>Toggle edge</button></>}</div>
 <small>Up to 12 unique integers from −999 to 999. {hash?'Bucket = key mod 7. Collisions use chaining.':graph?'Use two existing keys for an undirected edge. BFS starts at the selected key or first vertex.':''}</small>
 <div className="structureCanvas">
 {!data.length?<p>Empty {modes[mode].toLowerCase()}</p>:bst||graph?<svg viewBox={'0 0 690 '+(bst?80+Math.max(...t.depth.values())*62:366)}>
 {links.map(([a,b])=><line key={a+':'+b} x1={point(a)[0]} y1={point(a)[1]} x2={point(b)[0]} y2={point(b)[1]} stroke="currentColor"/>)}
 {data.map(v=><g key={v} transform={'translate('+point(v).join(' ')+')'}><circle r="23" fill={order.includes(v)?'#B49A65':'var(--pale)'} stroke="currentColor"/><text textAnchor="middle" y="5" fill={order.includes(v)?'#141C18':'currentColor'}>{v}</text></g>)}</svg>:hash?<div>{Array.from({length:7},(_,i)=><div className="chain" key={i}>{i}<ArrowRight/>{data.filter(v=>bucket(v)===i).map(cell)}</div>)}</div>:<div className={'chain '+(stack?'vertical':'')}>{stack?'Top':queue?'Front':'Head'}{(stack?[...data].reverse():data).map(v=><span key={v}>{!stack&&<ArrowRight/>}{cell(v)}</span>)}{stack?'Base':queue?'Rear':'→ null'}</div>}
 </div>
 <p role="status">{note} {order.length>1&&' · '+order.join(' → ')}</p>
 <div className="row"><button disabled={!at} onClick={()=>seek(at-1)}>Previous</button>Operation {at} / {steps.length-1}<button disabled={at===steps.length-1} onClick={()=>seek(at+1)}>Next</button><button onClick={()=>{save([initial]);seek(0)}}>Reset</button></div>
 </article></section></>
}
