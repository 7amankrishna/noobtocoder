async function checkLearning(){
 let count=0
 function check(b,m){if(!b)throw Error(m);count++}
 const bodies=[
 ['return n * 2','return n * 2;'],
 ['return n * n + 1','return n * n + 1;'],
 ['if n < 0:\n    return -n\nreturn n','if(n<0){return -n;} return n;'],
 ['if n % 2 == 0:\n    return 1\nreturn 0','if(n%2==0){return 1;}return 0;'],
 ['return n*(n+1)//2','return n*(n+1)/2;'],
 ['s=0\nfor i in range(1,n+1,2):\n    s+=i\nreturn s','int s=0;for(int i=1;i<n+1;i+=2){s+=i;}return s;'],
 ['if n == 0:\n    return 1\nreturn n*solve(n-1)','if(n==0){return 1;} return n*solve(n-1);'],
 ['if n < 2:\n    return n\nreturn solve(n-1)+solve(n-2)','if(n<2){return n;}return solve(n-1)+solve(n-2);'],
 ['s=0\nwhile n>0:\n    s+=n%10\n    n=n//10\nreturn s','int s=0;while(n>0){s+=n%10;n=n/10;}return s;'],
 ['s=0\nfor x in [4,2,4,7,4,2]:\n    if x==n:\n        s+=1\nreturn s','int s=0;int a[6]={4,2,4,7,4,2};for(int i=0;i<6;i++){if(a[i]==n){s++;}}return s;'],
 ['a=[3,8,3,6]\nfor i in range(4):\n    if a[i]==n:\n        return i\nreturn -1','int a[4]={3,8,3,6};for(int i=0;i<4;i++){if(a[i]==n){return i;}}return -1;'],
 ['if n>9:\n    return n\nreturn 9','if(n>9){return n;}return 9;']
 ]
 for(const language of ['python','java','c','cpp'])tasks.forEach((task,i)=>{
  let body=bodies[i][language==='python'?0:1]
  if(language==='java')body=body.replace(/int a\[\d+\]/,'int[] a')
  const results=task[4].map(n=>execute({language,source:harness(language,body,n),mode:'run'}))
  for(const c of grade(i,results))check(c.pass,language+' task '+i+' '+JSON.stringify(c))
  check(grade(i,task[4].map(()=>({output:'99'}))).some(c=>!c.pass),'incorrect answer')
 })
 const s=fresh()
 check(recommend(s)[1]===0,'first lesson')
 s.goal='Algorithms';check(recommend(s)[1]===1,'tailored goal')
 s.completed.push(1);check(recommend(s)[0]==='practice','practice')
 s.attempts[5]=1;check(recommend(s)[0]==='retry','retry')
 s.solved.push(5);s.attempts[5]++
 check(badges(s)[2][2],'persistence')
 check(review('x = x',[])[0].includes('redundant'),'review')
 check(review('',Array(5).fill({eventType:'iteration',sourceLine:3}))[0].includes('5 times'),'iteration review')
 let seed=198
 function randomText(){
  const next=()=>seed=(seed*16807)%2147483647
  return Array.from({length:next()%22},()=>String(next()%7)).join('\n')
 }
 for(let i=0;i<100;i++){
  let a=randomText(),b=randomText(),rows=diffLines(a,b)
  check(rows.filter(r=>r[0]!=='+').map(r=>r[3]).join('\n')===a,'recover original')
  check(rows.filter(r=>r[0]!=='-').map(r=>r[3]).join('\n')===b,'recover changes')
 }
 for(const invalid of [{goal:'oops'},{projects:[{}]},{completed:[99]},{solved:['x']},{attempts:{0:-1}}]){
  let failed=false
  try{validateState({...fresh(),...invalid})}catch{failed=true}
  check(failed,'bad state')
 }
 learning.write('test','private guest')
 learning.enter('test@example.com',s)
 check(learning.read('test')===null,'isolated guest')
 learning.write('test','other')
 learning.write('done:2','yes')
 check(learning.dirty&&s.completed.includes(2),'progress sync pending')
 learning.leave()
 check(learning.read('test')==='private guest'&&learning.read('done:2')!=='yes','guest restored')
 const settings={url:'https://example.supabase.co',key:'sb_publishable_mock'}
 let row=null
 async function send(url,options){
  let result=null
  if(url.includes('/verify'))result={access_token:'test',user:{id:'a'.repeat(36),email:'learner@example.com'}}
  if(url.includes('/rest/')){
   check(options.headers.Authorization==='Bearer test','authorization')
   if(options.method==='GET')result=row?[row]:[]
   else if(options.method==='POST'||url.endsWith('revision=eq.'+row.revision)){
    row=JSON.parse(options.body);result=[row]
   }else result=[]
  }
  return {ok:true,text:async()=>JSON.stringify(result)}
 }
 const a=cloudClient(settings,send),b=cloudClient(settings,send)
 await a.sendCode('learner@example.com');await a.verify('learner@example.com','123456')
 check((await a.load()).projects.length===0,'empty account')
 await a.save(s)
 await b.verify('learner@example.com','123456')
 check((await b.load()).goal==='Algorithms','cloud round trip')
 await a.save(s)
 let conflict=false
 try{await b.save(s)}catch{conflict=true}
 check(conflict,'concurrent edit')
 await a.logout()
 return count
}
