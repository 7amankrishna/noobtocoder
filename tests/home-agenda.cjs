const assert = require('node:assert/strict')
const fs = require('node:fs')
const ts = require('typescript')
const vm = require('node:vm')
const exportsObject = {}
const js = ts.transpileModule(fs.readFileSync('src/pages/homeAgenda.ts', 'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
vm.runInNewContext(js, { exports: exportsObject, Date, Promise, Map, Set, Number, Infinity, JSON, String })
const { loadClassAgenda, deadlineLabel } = exportsObject
const row = value => ({body:JSON.stringify(value)})
const now = new Date(2026,11,20,10)
const past = new Date(2026,11,19,10).toISOString(), soon = new Date(2026,11,20,18).toISOString(), later = new Date(2026,11,22,10).toISOString()
const docs = {
 'rooms/student': {title:'C class',owner:'teacher'},
 'rooms/teacher': {title:'Python class',owner:'me'},
 'rooms/student/tasks/submitted/answers/me': {version:1},
 'rooms/student/tasks/graded/answers/me': {version:2},
 'rooms/student/tasks/graded/reviews/me':row({revision:2,score:93,comment:'Good work'}),
 'rooms/student/tasks/oldgrade/answers/me':{version:2},
 'rooms/student/tasks/oldgrade/reviews/me':row({revision:1,score:50})
}
const task = (key,due) => ({key,data:row({title:key,due})})
const lists = {
 'rooms/student/tasks': [task('no due',''),task('later',later),task('submitted',past),task('graded',past),task('oldgrade',past),task('soon',soon),task('overdue',past)],
 'rooms/teacher/tasks': [task('review',later),task('finished',soon)],
 'rooms/teacher/tasks/review/answers':[ {key:'a',data:{version:1}}, {key:'b',data:{version:2}} ],
 'rooms/teacher/tasks/review/reviews':[ {key:'a',data:row({revision:1})} ],
 'rooms/teacher/tasks/finished/answers':[ {key:'a',data:{version:1}} ],
 'rooms/teacher/tasks/finished/reviews':[ {key:'a',data:row({revision:1})} ]
}
;(async () => {
 const f = {read:async path=>docs[path],list:async path=>lists[path]||[]}
 const {items,incomplete}=await loadClassAgenda(f,'me',['student','missing','teacher'])
 assert.equal(incomplete,true)
 assert.equal(JSON.stringify(items.filter(a=>a.status==='pending').map(a=>a.id)),JSON.stringify(['overdue','soon','later','no due']))
 assert.equal(JSON.stringify(items.filter(a=>a.status==='feedback').map(a=>[a.id,a.score,a.comment])),JSON.stringify([['graded',93,'Good work']]))
 assert.equal(JSON.stringify(items.filter(a=>a.status==='review').map(a=>[a.id,a.reviewCount])),JSON.stringify([['review',1]]))
 assert.equal(deadlineLabel(Date.parse(past),now).tone,'overdue')
 assert.match(deadlineLabel(Date.parse(soon),now).label,/Due today/)
 assert.equal(deadlineLabel(undefined,now).label,'No deadline')
 const cancelled=await loadClassAgenda(f,'me',['student'],()=>true)
 assert.equal(cancelled.items.length,0)
 console.log('Home agenda: ordering, pending filtering, feedback, review revisions and partial failure passed')
})().catch(e=>{console.error(e);process.exitCode=1})
