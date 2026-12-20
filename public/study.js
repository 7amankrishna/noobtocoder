// Pure learning and comparison logic shared by the browser and test harness.
const tasks = [
 ['Double it',1,'Return twice n.','Try adding n to itself.',[-4,0,3,11],n=>2*n],
 ['Square plus one',1,'Return the square of n plus one.','Multiply before you add.',[0,-3,1,6],n=>n*n+1],
 ['Distance to zero',2,'Return the absolute value of n.','Only negative numbers need their sign changed.',[-12,0,5,-1],Math.abs],
 ['Even detector',2,'Return 1 for even numbers and 0 for odd numbers.','Check the remainder after dividing by 2.',[3,8,0,-4,17],n=>Number(n%2===0)],
 ['Sum to n',3,'Add all integers from 1 through n. Return 0 when n is zero.','Start your total at zero and include n.',[0,1,4,7],n=>n*(n+1)/2],
 ['Countdown sum',3,'Add the positive odd integers up to and including n.','Start at 1 and increase the counter by 2.',[0,1,4,9,12],n=>Math.ceil(n/2)**2],
 ['Factorial',5,'Return the product of 1 through n. Zero factorial is 1.','Start with 1. Stop before multiplying by zero.',[0,1,3,5,6],n=>[1,1,2,6,24,120,720][n]],
 ['Fibonacci',5,'Return term n in 0, 1, 1, 2, 3, 5, … starting at index zero.','Each term after the first two is the sum of its two predecessors.',[0,1,4,6,8],n=>[0,1,1,2,3,5,8,13,21][n]],
 ['Digit sum',3,'Sum the decimal digits of a nonnegative n.','The remainder modulo 10 gives the last digit. Use integer division to remove it.',[0,9,25,107,1234],n=>[...String(n)].reduce((s,x)=>s+Number(x),0)],
 ['Count matches',4,'Count how often n occurs in [4, 2, 4, 7, 4, 2].','Visit each cell and increment the count for each match.',[4,2,7,8],n=>[4,2,4,7,4,2].filter(x=>x===n).length],
 ['First position',9,'Find the first index of n in [3, 8, 3, 6]. Return -1 when absent.','Return on the first match. Put the failure return after the loop.',[3,8,6,10],n=>[3,8,3,6].indexOf(n)],
 ['Maximum',10,'Return the largest of n, 5, 2 and 9.','Keep the largest value seen so far.',[0,9,14,-12],n=>Math.max(9,n)]
]
const routes={
 'Foundations':[0,1,2,3,4,5,6,7,8,9,10],
 'Data structures':[1,2,3,4,6,7,8,5,9,10,0],
 'Algorithms':[1,2,3,4,9,10,5,8,6,7,0]
}
function fresh(){return {goal:'Foundations',rooms:[],mastery:[],completed:[],solved:[],attempts:{},projects:[],drafts:{}}}
// Drafts use the same bounded file schema as saved projects. A whole draft
// (source, helpers, input, selected file) is one atomic profile change.
function validProgramFiles(p){
 const ext={python:'py',java:'java',c:'h',cpp:'hpp'}[p.language]
 return (!p.files||(typeof p.files==='object'&&!Array.isArray(p.files)&&Object.keys(p.files).length<=6&&Object.entries(p.files).every(([k,v])=>/^[a-zA-Z][a-zA-Z0-9_]{0,38}\.[a-z]+$/.test(k)&&!/^main\./i.test(k)&&k.split('.')[1]===ext&&typeof v==='string'&&v.length<=16000)))
  && (p.activeFile===undefined||p.activeFile===''||(typeof p.activeFile==='string'&&Object.hasOwn(p.files||{},p.activeFile)))
}
function validDraft(p,lang){
 return !!p&&p.language===lang&&['python','java','c','cpp'].includes(lang)
  && typeof p.source==='string'&&p.source.length<=16000&&typeof p.input==='string'&&p.input.length<=4096
  && (p.name===undefined||(typeof p.name==='string'&&p.name.length<=60))
  && (p.time===undefined||Number.isSafeInteger(p.time))&&validProgramFiles(p)
}
function validateState(s){
 const ok=(a,n)=>Array.isArray(a)&&a.length<=n&&new Set(a).size===a.length&&a.every(i=>Number.isInteger(i)&&i>=0&&i<n)
 if(!s||!Array.isArray(s.mastery??[])||(s.mastery??[]).length>400||!(s.mastery??[]).every(k=>typeof k==='string'&&/^master:(python|cpp|java|c):\d{1,3}$/.test(k))||!Object.hasOwn(routes,s.goal)||!ok(s.completed,11)||!ok(s.solved,tasks.length)||
    !s.attempts||typeof s.attempts!=='object'||!Object.entries(s.attempts).every(([i,n])=>/^\d+$/.test(i)&&+i<tasks.length&&Number.isSafeInteger(n)&&n>=0)||
    !Array.isArray(s.projects)||s.projects.length>20||!s.projects.every(p=>
     typeof p.name==='string'&&p.name.length<=60&&typeof p.source==='string'&&p.source.length<=16000&&
     typeof p.input==='string'&&p.input.length<=4096&&['python','java','c','cpp'].includes(p.language)&&Number.isSafeInteger(p.time)))
   throw Error('Invalid learning data or project limits exceeded.')
 s.rooms??=[]
 if(!Array.isArray(s.rooms)||s.rooms.length>500||s.rooms.some(x=>typeof x!=='string'||!/^[a-f0-9]{32}$/.test(x)))throw Error('Invalid classroom links')
 for(const p of s.projects)if(!validProgramFiles(p))throw Error('Invalid helper files')
 s.drafts??={}
 if(!s.drafts||typeof s.drafts!=='object'||Array.isArray(s.drafts)||Object.entries(s.drafts).some(([lang,p])=>!validDraft(p,lang)))throw Error('Invalid editor draft or file limits exceeded.')
 s.mastery??=[]
 return s
}
function recommend(s){
 const pending=tasks.map((_,i)=>i).filter(i=>!s.solved.includes(i))
 const retry=pending.filter(i=>s.attempts[i]>0).sort((a,b)=>s.attempts[b]-s.attempts[a])[0]
 if(retry!==undefined)return ['retry',retry]
 for(let i of routes[s.goal]){
  if(!s.completed.includes(i))return ['lesson',i]
  let next=pending.find(k=>tasks[k][1]===i)
  if(next!==undefined)return ['practice',next]
 }
 return ['complete',0]
}
function badges(s){
 return [
  ['First step','Complete one lesson',s.completed.length>0],
  ['Problem solver','Pass your first challenge',s.solved.length>0],
  ['Persistence','Pass a challenge after a retry',s.solved.some(i=>s.attempts[i]>1)],
  ['Loop expert','Solve both summation problems',[4,5].every(i=>s.solved.includes(i))],
  ['Curator','Save three projects',s.projects.length>=3],
  ['Graduate','Complete all lessons',s.completed.length===11],
  ['Full marks','Solve every challenge',s.solved.length===tasks.length]
 ]
}
function harness(language,body,n){
 const call='solve('+n+')'
 if(language==='python')return 'def solve(n):\n'+body.split('\n').map(s=>'    '+s).join('\n')+'\n\nprint('+call+')'
 const fn='int solve(int n) {\n'+body+'\n}\n'
 if(language==='java')return 'public class Main {\nstatic '+fn+'public static void main(String[] args) {\nSystem.out.println('+call+');\n}\n}'
 return '#include <stdio.h>\n'+fn+'int main() {\nprintf("%d\\n", '+call+');\nreturn 0;\n}'
}
function grade(i,results){
 const task=tasks[i]
 return task[4].map((n,k)=>{
  const r=results[k],want=String(task[5](n)),actual=r.error||r.output.trim()
  return {n,want,actual,pass:!r.error&&actual===want}
 })
}
function diffLines(before,after){
 const a=before.split('\n'),b=after.split('\n')
 if(a.length*b.length>500000)throw Error('Compare shorter files (up to 500,000 line pairs).')
 const d=Array.from({length:a.length+1},()=>new Uint16Array(b.length+1))
 for(let i=a.length-1;i>=0;i--)for(let j=b.length-1;j>=0;j--)
  d[i][j]=a[i]===b[j]?1+d[i+1][j+1]:Math.max(d[i+1][j],d[i][j+1])
 let i=0,j=0,rows=[]
 while(i<a.length||j<b.length){
  if(i<a.length&&j<b.length&&a[i]===b[j])rows.push([' ',++i,++j,a[i-1]])
  else if(i<a.length&&(j===b.length||d[i+1][j]>=d[i][j+1]))rows.push(['-',++i,'',a[i-1]])
  else rows.push(['+','',++j,b[j-1]])
 }
 return rows
}
function review(source,events){
 const tips=[],lines=source.split('\n'),seen=new Map()
 for(let [i,line] of lines.entries()){
  let s=line.trim()
  if(!s||/^(#|\/\/)/.test(s))continue
  if(s.length>90)tips.push('Line '+(i+1)+' is long. Split the calculation into named intermediate values.')
  if(/\b(\w+)\s*=\s*\1\s*;?$/.test(s))tips.push('Check line '+(i+1)+' for a redundant assignment.')
  if(s.length>=10&&seen.has(s)&&!/[{}:]$/.test(s))tips.push('Lines '+seen.get(s)+' and '+(i+1)+' repeat text. Consider a helper if their purpose is the same.')
  seen.set(s,i+1)
 }
 const counts=new Map()
 for(const e of events)if(e.eventType==='iteration')counts.set(e.sourceLine,(counts.get(e.sourceLine)||0)+1)
 for(const [line,count] of counts)if(count>=5)tips.push('Line '+line+' entered a loop body '+count+' times. Look for calculations that stay constant across those passes.')
 if(events.some(e=>e.eventType==='error'))tips.unshift('Fix the recorded error first. '+events.find(e=>e.eventType==='error').explanation)
 if(!tips.length)tips.push('No issue found by the basic checks. Test a boundary case such as zero or a one-element array.')
 return tips.slice(0,5)
}
