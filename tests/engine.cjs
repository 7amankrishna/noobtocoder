const fs=require('node:fs')
const vm=require('node:vm')
const app=['engine','samples'].map(name=>fs.readFileSync('public/'+name+'.js','utf8')).join('\n')
const checks=`let count=0
function assert(ok,label){if(!ok)throw Error(label);count++}
const expected=['Hello!\\n5\\n','30\\n','Positive\\n','10\\n','1\\n','24\\n','8\\n3\\n6\\n1\\n','9\\n','2\\n','2\\n','1\\n3\\n6\\n8\\n',
'****\\n****\\n****\\n****\\n','*\\n**\\n***\\n****\\n','****\\n***\\n**\\n*\\n','   *\\n  ***\\n *****\\n*******\\n','   *\\n  ***\\n *****\\n*******\\n *****\\n  ***\\n   *\\n','1\\n12\\n123\\n1234\\n','A\\nAB\\nABC\\nABCD\\n','****\\n*  *\\n*  *\\n****\\n','1 \\n1 1 \\n1 2 1 \\n1 3 3 1 \\n','1 \\n2 3 \\n4 5 6 \\n7 8 9 10 \\n']
for(const language of ['python','c','cpp','java']){
 expected.forEach((want,i)=>{
  const source=lesson(language,i,i-11)
  const r=execute({language,source})
  assert(!r.error&&r.output===want,language+' example '+i+' '+r.error)
  assert(r.events.map(e=>e.stdoutDelta).join('')===want,'output replay')
  assert(r.events.every((e,j)=>e.step===j+1&&e.sourceLine>=1&&e.sourceLine<=source.split('\\n').length),'locations')
  const fast=execute({language,source,mode:'run'})
  assert(!fast.error&&!fast.events.length&&fast.output===want,'run')
  if(i===5)assert(Math.max(...r.events.map(e=>e.stackFrames.length))===5,'recursive depth')
  if(i===4)assert(r.events[0].stackFrames[0].vars.data[0]===8&&r.events.at(-1).stackFrames[0].vars.data[0]===1,'snapshot independence')
 })
 for(let n of [1,6])for(let p=0;p<10;p++){
  let r=execute({language,source:lesson(language,0,p,n)})
  assert(!r.error&&r.output.trimEnd().split('\\n').length===(p===4?2*n-1:n),language+' '+p+' '+n+' '+r.error)
 }
}
for(const [language,source,input,want] of [
 ['python','n = int(input())\\nwhile n > 0:\\n    print(n)\\n    n -= 2','5','5\\n3\\n1\\n'],
 ['java','class Main { static int twice(int x){return x+x;} public static void main(String[] args){int y=twice(7);System.out.print(y);} }','','14'],
 ['c','int main(){int x=0; scanf("%d", &x); if(x>1){printf("%d",x%3);} return 0;}','17','2'],
 ['cpp','int main(){int n=0;cin >> n;while(n>1){n=n/2;}cout << n;}','12','1'],
 ['python','a = [[1,2],[3,4]]\\na[1][1] = 9\\nprint(a[1][1])','','9\\n']
]){
 let r=execute({language,source,input});assert(!r.error&&r.output===want,language+' custom '+r.error)
}
for(let source of ['x = 1 / 0','while True:\\n    x = 2','print(missing)','x = [2]\\nprint(x[1])','def f():\\n    return f()\\nf()','import os','print("hi"','x = 2\\n'.repeat(3000),'print(a)']){
 assert(!!execute({language:'python',source}).error,'reject '+source.slice(0,20))
}
return count
`
console.log(vm.runInNewContext(app+'\n(function(){'+checks+'})()',{}, {timeout:10000}),'assertions passed')
