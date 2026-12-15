import {type Frame,type Recording,type Step,type Value} from './model'

// Treat the entire response, including debugger output, as untrusted data.
function valid(v:unknown,depth=0):v is Value{
 return v===null||typeof v==='boolean'||typeof v==='string'&&v.length<=1500||
 typeof v==='number'&&Number.isFinite(v)||depth<2&&Array.isArray(v)&&v.length<=48&&v.every(x=>valid(x,depth+1))
}
const kinds=new Set(['line','call','return','exception','end','error'])
export function nativeResult(r:{output:string,error:string},lineCount:number):Recording{
 let output='',error='',serial=0
 const events:Step[]=[]
 const bad=()=>{throw Error('Invalid or incomplete native observation stream. No teaching fallback was used.')}
 if(typeof r.output!=='string'||r.output.length>460800)bad()
 if(r.error)return {events,output:'',error:(r.output+' '+r.error).slice(0,8192)}
 const rows=r.output.trim().split('\n')
 if(rows.length>502||!r.output.trim())bad()
 for(const raw of rows){
  let row
  try{row=JSON.parse(raw)}catch{throw Error('Observer diagnostic: '+raw.slice(0,300))}
  if(!Array.isArray(row)||row.length!==5)bad()
  const [line,stack,delta,kind,detail]=row
  if(!Number.isSafeInteger(line)||line<1||line>lineCount+1||!Array.isArray(stack)||stack.length>32||typeof delta!=='string'||typeof detail!=='string'||detail.length>1024||!kinds.has(kind))bad()
  const previous=events.at(-1)?.stackFrames||[]
  const frames:Frame[]=stack.map((f:unknown[],j:number)=>{
   if(!Array.isArray(f)||typeof f[0]!=='string'||f[0].length>180||!f[1]||typeof f[1]!=='object'||Array.isArray(f[1]))bad()
   const vars=f[1] as Record<string,Value>
   if(Object.keys(vars).length>64||!Object.entries(vars).every(([k,v])=>k.length<=160&&valid(v)))bad()
   const name=String(f[0])
   const id=typeof f[2]==='number'&&Number.isSafeInteger(f[2])?f[2]:previous[j]?.name===name?previous[j].id:++serial
   return {name,id,vars}
  })
  output+=delta
  if(output.length>8192)bad()
  if(kind==='error')error=detail
  events.push({step:events.length+1,sourceLine:line,eventType:kind,stackFrames:frames.length?frames:previous,stdoutDelta:delta,loops:[],explanation:detail})
 }
 return {events,output,error}
}
