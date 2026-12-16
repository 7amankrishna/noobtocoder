import {type Frame,type Recording,type Step,type Pass,typeOf} from './model'

function valid(v:unknown,depth=0):boolean{
 if(v===null||typeof v==='number'||typeof v==='boolean'||typeof v==='string'&&v.length<=1500)return true
 if(depth>=3||typeof v!=='object'||!v)return false
 return Object.entries(v).length<=48&&Object.entries(v).every(([k,x])=>k.length<200&&valid(x,depth+1))
}
function passes(value:unknown):Pass[]{
 if(!Array.isArray(value)||value.length>32)return []
 return value.filter(l=>l&&[l.id,l.line,l.iteration,l.frame].every(Number.isSafeInteger)&&(!l.counter||typeof l.counter==='string'))
}
export interface Result {output:string;error:string;stderr?:string;exitCode?:number;writes?:string[]}
const kinds=new Set(['iteration','output','line','call','return','exception','end','error','library','condition'])
export function nativeResult(r:Result,lineCount:number):Recording{
 let output='',error='',serial=0
 const events:Step[]=[]
 const bad=()=>{throw Error('Invalid or incomplete native observation stream. No teaching fallback was used.')}
 if(typeof r.output!=='string'||r.output.length>460800)bad()
 if(r.error)return {events,output:'',error:r.error.slice(0,16384)}
 const rows=r.output.trim().split('\n')
 if(rows.length>502||!r.output.trim())bad()
 for(const raw of rows){
  let row
  try{row=JSON.parse(raw)}catch{throw Error('Observer diagnostic: '+raw.slice(0,300))}
  if(!Array.isArray(row)||(row.length!==5&&row.length!==6))bad()
  const [line,stack,delta,kind,detail,meta]=row
  if(!Number.isSafeInteger(line)||line<1||line>lineCount+1||!Array.isArray(stack)||stack.length>32||typeof delta!=='string'||typeof detail!=='string'||detail.length>1024||!kinds.has(kind))bad()
  const previous=events.at(-1)?.stackFrames||[]
  const frames:Frame[]=stack.map((f:unknown[],j:number)=>{
   if(!Array.isArray(f)||typeof f[0]!=='string'||f[0].length>180||!f[1]||typeof f[1]!=='object'||Array.isArray(f[1]))bad()
   const vars=f[1] as Frame['vars']
   if(Object.keys(vars).length>64||!Object.entries(vars).every(([k,v])=>k.length<=160&&valid(v)))bad()
   const name=String(f[0])
   const id=typeof f[2]==='number'&&Number.isSafeInteger(f[2])?f[2]:previous[j]?.name===name?previous[j].id:++serial
   const refs=f[3]&&typeof f[3]==='object'&&Object.values(f[3]).every(x=>typeof x==='string'&&/^\d+$/.test(x))?f[3] as Record<string,string>:undefined
   const types=f[4]&&typeof f[4]==='object'&&Object.values(f[4]).every(x=>typeof x==='string'&&x.length<=80)?f[4] as Record<string,string>:undefined
   return {name,id,vars,refs,types}
  })
  output+=delta
  if(output.length>16384)bad()
  if(kind==='error')error=detail
  const base:Step={step:events.length+1,sourceLine:line,eventType:kind,stackFrames:frames.length?frames:previous,stdoutDelta:delta,loops:passes(meta?.loops),explanation:detail}
  if(kind==='condition'&&typeof meta?.outcome==='boolean')base.outcome=meta.outcome
  const a=meta?.action
  if(kind==='library'&&a&&typeof a.name==='string'&&typeof a.key==='string'&&valid(a.before)&&valid(a.after))base.action={name:a.name,key:a.key,before:a.before,after:a.after}
  if(kind==='output'&&typeof meta?.from==='string')base.from=meta.from
  const current=frames.at(-1),prior=previous.at(-1)
  if(current&&prior?.id===current.id&&kind!=='error'){
   const changed=Object.keys(current.vars).filter(k=>JSON.stringify(current.vars[k])!==JSON.stringify(prior.vars[k]))
   if(changed.length){
    const name=changed[0],val=current.vars[name]
    base.variable={name,type:current.types?.[name]||typeOf(val),currentValue:val,previousValue:prior.vars[name]}
    if(kind==='line'&&Number.isInteger(meta?.previousLine)&&meta.previousLine>0&&meta.previousLine<=lineCount){
     base.sourceLine=meta.previousLine
     base.eventType=Object.hasOwn(prior.vars,name)?'update':'declare'
     base.explanation='After line '+base.sourceLine+', changed '+changed.join(', ')
    }else base.explanation+=' · changed '+changed.join(', ')
   }
  }
  events.push(base)
 }
 return {events,output,error,diagnostics:r.stderr}
}

export function outputOnly(result:Result,reason:string):Recording{
 const events:Step[]=[]
 const writes=result.writes?.join('')===result.output?result.writes:[result.output]
 for(const delta of writes){
  if(delta)events.push({step:events.length+1,sourceLine:0,eventType:'output',stackFrames:[],loops:[],stdoutDelta:delta,explanation:reason})
 }
 return {events,output:result.output,error:result.error,diagnostics:result.stderr,notice:reason}
}
