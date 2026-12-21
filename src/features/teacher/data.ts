import type { Program, Lang } from '../../model'
import { list, listOwnedRooms, read } from '../../firebase'

export type Case = { input:string; output:string }
export type Assignment = {id:string; title:string; description:string; hint?:string; due?:string; starter:Program; cases:Case[]; topic?:string; createdAt?:string; hiddenCount?:number}
export type Answer = {id:string; version:number; code:Program; sent?:string; step:number}
export type Review = {version:number; revision:number; score:number; comment:string; rubric?:number[]; status?:'graded'|'revision'; inlineComments?:{line:number; comment:string}[]}
export type TaskData = Assignment & {answers:Answer[]; reviews:Record<string,Review>}
export type Classroom = {id:string; title:string; members:Record<string,string>; tasks:TaskData[]}
export type Notice = {text:string; link:string; date:number}
export type ReviewRow = {room:Classroom; task:TaskData; answer:Answer; name:string; review?:Review}
export type Plan = {id:string; title:string; date:string; roomId:string; done:boolean; notes:string}
export type Template = {id:string; title:string; description:string; topic:string; language:Lang; source:string; cases:Case[]}
export type TeacherTools = {plans:Plan[];templates:Template[]}
export const emptyTools:TeacherTools={plans:[],templates:[]}
const validLang=['python','c','cpp','java']

export function parsePacket<T>(data:Record<string,unknown>):T {
 if(typeof data.body!=='string')throw Error('Invalid classroom data')
 return JSON.parse(data.body) as T
}
export function validProgram(value:unknown):value is Program {
 const p=value as Program
 return !!p&&validLang.includes(p.language)&&typeof p.source==='string'&&typeof p.input==='string'&&(!p.files||typeof p.files==='object'&&!Array.isArray(p.files)&&Object.values(p.files).every(v=>typeof v==='string'))
}
function assignment(id:string,data:Record<string,unknown>):Assignment {
 const t=parsePacket<Assignment>(data)
 if(!t||!validProgram(t.starter)||typeof t.title!=='string'||!Array.isArray(t.cases)||t.cases.some(c=>typeof c?.input!=='string'||typeof c?.output!=='string'))throw Error('Invalid assignment')
 return {...t,id}
}
async function mapLimit<T,U>(items:T[],fn:(x:T)=>Promise<U>,limit=4):Promise<U[]> {
 const result:U[]=new Array(items.length)
 let i=0
 await Promise.all(Array.from({length:Math.min(limit,items.length)},async()=>{while(i<items.length){const index=i++;result[index]=await fn(items[index])}}))
 return result
}
export async function loadTeacherData(user:string,savedRooms:string[]):Promise<{rooms:Classroom[];discoveryLimited:boolean}> {
 let discoveryLimited=false
 let ownedIds:string[]=[]
 try{ownedIds=(await listOwnedRooms(user)).map(row=>row.key)}catch{discoveryLimited=true}
 const ids=[...new Set([...ownedIds,...savedRooms])].filter(id=>/^[a-f0-9]{32}$/.test(id))
 const rooms=await mapLimit(ids,async id=>{
  const root='rooms/'+id
  const room=await read(root)
  if(!room||room.owner!==user)return null
  const [memberRows,taskRows]=await Promise.all([list(root+'/members'),list(root+'/tasks')])
  const members=Object.fromEntries(memberRows.map(({key,data})=>[key,String(data.alias||'Student')]))
  const tasks=await mapLimit(taskRows,async({key,data})=>{
   const t=assignment(key,data),path=root+'/tasks/'+key
   const [answers,reviews]=await Promise.all([list(path+'/answers'),list(path+'/reviews')])
   return {...t,answers:answers.map(({key:id,data})=>{
    const a=parsePacket<Answer>(data)
    if(!validProgram(a.code)||!Number.isInteger(data.version))throw Error('Invalid submission')
    return {...a,id,version:Number(data.version)}
   }),reviews:Object.fromEntries(reviews.map(({key:id,data})=>{
    const review=parsePacket<Review>(data)
    if(!Number.isInteger(review.revision)||!Number.isFinite(review.score)||review.score<0||review.score>100||!Number.isInteger(data.version))throw Error('Invalid assessment')
    return [id,{...review,version:Number(data.version)}]
   }))}
  },3)
  return {id,title:String(room.title),members,tasks}
 },3)
 return {rooms:rooms.filter((room):room is Classroom=>room!==null),discoveryLimited}
}
export function reviewState(answer:Answer,review?:Review){
 if(!review||review.revision!==answer.version)return 'pending'
 return review.status==='revision'?'revision':'graded'
}
export function reviewRows(rooms:Classroom[]):ReviewRow[]{
 return rooms.flatMap(room=>room.tasks.flatMap(task=>task.answers.map(answer=>({room,task,answer,name:room.members[answer.id]||'Student',review:task.reviews[answer.id]}))))
 .sort((a,b)=>(Date.parse(b.answer.sent||'')||0)-(Date.parse(a.answer.sent||'')||0))
}
export function summarize(rooms:Classroom[],now=Date.now()){
 const rows=reviewRows(rooms)
 const students=new Set(rooms.flatMap(r=>Object.keys(r.members)))
 const expected=rooms.reduce((n,r)=>n+r.tasks.length*Object.keys(r.members).length,0)
 const submitted=rows.filter(r=>Object.hasOwn(r.room.members,r.answer.id)).length
 const pending=rows.filter(r=>reviewState(r.answer,r.review)==='pending')
 const graded=rows.filter(r=>reviewState(r.answer,r.review)==='graded')
 const overdue=rooms.flatMap(room=>room.tasks.flatMap(task=>task.due&&Date.parse(task.due)<now?Object.entries(room.members).filter(([id])=>!task.answers.some(a=>a.id===id)).map(([id,name])=>({room,task,id,name})):[]))
 const support=new Set([...overdue.map(r=>r.id),...graded.filter(r=>r.review!.score<50).map(r=>r.answer.id),...rows.filter(r=>reviewState(r.answer,r.review)==='revision').map(r=>r.answer.id)])
 const topics=new Map<string,number[]>()
 for(const row of graded){const topic=row.task.topic?.trim()||'Uncategorized';const set=topics.get(topic)||[];set.push(row.review!.score);topics.set(topic,set)}
 return {students:students.size,classes:rooms.length,expected,submitted,rate:expected?Math.round(100*submitted/expected):null,pending,graded,overdue,support:support.size,topics:[...topics].map(([topic,scores])=>({topic,score:Math.round(scores.reduce((a,b)=>a+b,0)/scores.length),count:scores.length})),rows}
}
export function weeklyActivity(rows:ReviewRow[],now=new Date()){
 return Array.from({length:7},(_,i)=>{
  const day=new Date(now);day.setDate(day.getDate()-6+i);day.setHours(0,0,0,0)
  const end=new Date(day);end.setDate(end.getDate()+1)
  const entries=rows.filter(r=>{const time=Date.parse(r.answer.sent||'');return time>=day.getTime()&&time<end.getTime()})
  return {label:day.toLocaleDateString(undefined,{weekday:'short'}),onTime:entries.filter(r=>!r.task.due||Date.parse(r.answer.sent||'')<=Date.parse(r.task.due)).length,late:entries.filter(r=>!!r.task.due&&Date.parse(r.answer.sent||'')>Date.parse(r.task.due)).length}
 })
}
export function csvCell(value:unknown){
 let str=String(value??'')
 // Spreadsheet formula injection protection, including leading whitespace.
 if(/^\s*[=+\-@]/.test(str)||/^[\t\r\n]/.test(str))str="'"+str
 return '"'+str.replaceAll('"','""')+'"'
}
export function gradebookCSV(rooms:Classroom[]){
 const header=['Class','Assignment','Student','Status','Score','Revision','Feedback']
 const rows=rooms.flatMap(room=>room.tasks.flatMap(task=>Object.entries(room.members).map(([id,name])=>{
  const a=task.answers.find(x=>x.id===id),r=task.reviews[id];const status=a?reviewState(a,r):'missing'
  return [room.title,task.title,name,status,status==='graded'?r.score:'',a?.version||'',a&&r?.revision===a.version?r.comment:'']
 })))
 return [header,...rows].map(row=>row.map(csvCell).join(',')).join('\r\n')
}
