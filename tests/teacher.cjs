// Deterministic routing, ownership-filtering, revision and analytics tests.
const assert=require('node:assert/strict'), fs=require('node:fs'), ts=require('typescript'), vm=require('node:vm')
function load(path,deps={}){
 const exports={}
 vm.runInNewContext(ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require:name=>deps[name],Date,Map,Set,Object,Array,JSON,Number,Math,String,Promise})
 return exports
}
const routes=load('src/features/teacher/routes.ts')
assert.equal(routes.homeForRole('teacher'),'/teacher')
assert.equal(routes.roleRedirect('teacher','home'),'/teacher')
assert.equal(routes.roleRedirect('teacher','code'),'/teacher')
assert.equal(routes.roleRedirect('teacher','classroom'),'/teacher/classes')
assert.equal(routes.roleRedirect('teacher','lab'),undefined)
assert.equal(routes.roleRedirect('student','teacher'),'/home')
assert.equal(routes.teacherView('invalid'),'overview')
const id='a'.repeat(32),other='b'.repeat(32),root='rooms/'+id
const packet=(x,version=1)=>({body:JSON.stringify(x),version})
const starter={language:'python',source:'print(1)',input:''}
const now=new Date('2026-12-21T12:00:00Z'),due='2026-12-20T12:00:00Z'
const task={title:'Loops',starter,description:'Print one',cases:[],topic:'Loops',due}
const docs={[root]:{owner:'teacher',title:'=unsafe'},['rooms/'+other]:{owner:'someone',title:'Other'}}
const calls=[]
const collections={
 [root+'/members']:[{key:'a',data:{alias:'Alice'}},{key:'b',data:{alias:'Bob'}},{key:'c',data:{alias:'=formula'}}],
 [root+'/tasks']:[{key:'task',data:packet(task)}],
 [root+'/tasks/task/answers']:[{key:'a',data:packet({code:starter,sent:'2026-12-20T10:00:00Z',step:0},2)},{key:'b',data:packet({code:starter,sent:'2026-12-21T10:00:00Z',step:0},1)}],
 [root+'/tasks/task/reviews']:[{key:'a',data:packet({revision:1,score:90,comment:'Stale'})},{key:'b',data:packet({revision:1,score:40,comment:'Needs work',status:'graded'})}]
}
const f={listOwnedRooms:async()=>[{key:id}],read:async p=>docs[p],list:async p=>{calls.push(p);return collections[p]||[]}}
const d=load('src/features/teacher/data.ts',{'../../firebase':f})
;(async()=>{
 const result=await d.loadTeacherData('teacher',[other,id])
 assert.equal(result.rooms.length,1)
 assert(!calls.some(p=>p.includes(other)))
 const summary=d.summarize(result.rooms,now.getTime())
 assert.equal(summary.students,3);assert.equal(summary.expected,3);assert.equal(summary.rate,67)
 assert.equal(summary.pending.length,1);assert.equal(summary.graded.length,1)
 assert.equal(summary.overdue.length,1);assert.equal(summary.support,2)
 assert.equal(summary.topics[0].score,40)
 assert.equal(d.weeklyActivity(summary.rows,now).reduce((n,x)=>n+x.late,0),1)
 assert.equal(d.reviewState({version:1},{revision:1,status:'revision'}),'revision')
 assert.equal(d.reviewState({version:2},{revision:1,status:'revision'}),'pending')
 const csv=d.gradebookCSV(result.rooms)
 assert(csv.includes('"\'=unsafe"'));assert(csv.includes('"\'=formula"'));assert(!csv.includes('Stale'))
 assert.equal(d.csvCell('  =1+1'),'"\'  =1+1"')
 console.log('Teacher feature: routing, owner isolation, latest revisions, analytics, overdue work and CSV safety passed')
})().catch(e=>{console.error(e);process.exitCode=1})
