// CodeLens teaching VM. No eval, host API lookup or user-defined JS.
function execute({language:L,source,input='',mode='trace'}) {
 const py=L==='python', java=L==='java', cpp=L==='cpp'
 const events=[], frames=[{id:0,name:'main',vars:Object.create(null)}], functions=new Map()
 const loops=[]
 let sequence=0
 function origin(x){return x?.[0]==='var'?x[1]:x?.[0]==='index'?rootName(x):undefined}
 let line=1,output='',budget=30000,size=0,error='',tokens=[],p=0
 const fail=m=>{throw Error(m)}, check=()=>{if(--budget<0)fail('Instruction limit reached. Check your loop conditions.')},
 top=()=>frames.at(-1), own=(o,k)=>Object.hasOwn(o,k), show=v=>typeof v==='string'?v:JSON.stringify(v)
 function emit(eventType,explanation,extra={}){
  if(mode==='run')return
  const raw=JSON.stringify({step:events.length+1,language:L,sourceLine:line,eventType,explanation,loops,stackFrames:frames,stdoutDelta:'',...extra})
  if(events.length>=2000||(size+=raw.length)>3000000)fail('Trace limit reached. Try fewer iterations or Run.')
  events.push(JSON.parse(raw))
 }
 function write(s,from){
  if(output.length+s.length>8192)fail('Output limit reached.')
  output+=s
  emit('output','Print '+JSON.stringify(s),{stdoutDelta:s,from})
 }
 const peek=(n=0)=>tokens[p+n]?.[0],take=()=>{if(!peek())fail('Unexpected end of code');line=tokens[p][1];return tokens[p++][0]},
 eat=t=>peek()===t&&(take(),true),need=t=>eat(t)||fail('Expected '+t+' near '+(peek()||'end')),
 id=()=>{let k=take();if(!/^[a-zA-Z_]\w*$/.test(k))fail('Expected a name, found '+k);return k}
 function tokenize(){
  let ind=[0]
  source.replace(/\r/g,'').split('\n').forEach((s,i)=>{
   line=i+1
   let a=[], re=/\s+|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[A-Za-z_]\w*|\d+(?:\.\d+)?|==|!=|<=|>=|\+\+|--|\+=|-=|\*=|\/=|<<|>>|&&|\|\||\/\/|./g
   for(let [v] of s.matchAll(re)){
    if(v===(py?'#':'//'))break
    if(!v.trim())continue
    a.push(v)
   }
   if(!a.length||(!py&&/^#\s*include\s*<(stdio.h|iostream)>$/.test(s.trim())))return
   let add=t=>tokens.push([t,line])
   if(py){
    let n=s.match(/^\s*/)[0].replace(/\t/g,'    ').length
    while(n<ind.at(-1)){ind.pop();add('}')}
    if(n>ind.at(-1)){if(tokens.at(-1)?.[0]!==':')fail('Unexpected indentation');ind.push(n);tokens.at(-1)[0]='{'}
    if(a.at(-1)!==':')a.push(';')
   }
   a.forEach(add)
  })
  if(py)while(ind.length>1){ind.pop();tokens.push(['}',line])}
  if(tokens.length>5000)fail('Too many tokens')
 }
 const prec=new Map(['or ||','and &&','== != < > <= >=','+ -','* / // %'].flatMap((g,i)=>g.split(' ').map(k=>[k,i+1])))
 function list(end){
  let a=[]
  if(!eat(end)){do{
   if(py&&peek()==='end'&&peek(1)==='='){take();take();a.push(['end',expr()])}
   else a.push(expr())
  }while(eat(','));need(end)}
  return a
 }
 function expr(min=0){
  let t=take(),x
  if(t==='('&&peek()==='char'&&peek(1)===')'){take();take();x=['char',expr(6)]}
  else if(t==='('){x=expr();need(')')}
  else if(['-','!','not','+'].includes(t))x=['neg',t,expr(t==='not'?3:6)]
  else if(t==='['||t==='{')x=['array',list(t==='['?']':'}')]
  else if(/^\d/.test(t))x=['lit',Number(t)]
  else if(/^['"]/.test(t))x=['lit',JSON.parse(t[0]==='"'?t:'"'+t.slice(1,-1).replace(/"/g,'\\"')+'"')]
  else if(['True','False','true','false'].includes(t))x=['lit',t.toLowerCase()==='true']
  else if(t==='new'&&java){need('int');need('[');let n=peek()===']'?null:expr();need(']');x=n?['zeros',n]:expr(6)}
  else if(/^\w+$/.test(t))x=['var',t]
  else fail('Unsupported expression near '+t)
  for(;;){
   if(eat('[')){x=['index',x,expr()];need(']')}
   else if(eat('.')){let k=id();x=eat('(')?['method',x,k,list(')')]:['field',x,k]}
   else if(eat('('))x=['call',x,list(')')]
   else if(prec.get(peek())>=min){let op=take();x=['op',op,x,expr(prec.get(op)+1)]}
   else return x
  }
 }
 function type(){
  while(['public','static','final','const'].includes(peek()))take()
  if(!['int','void','double','float','char','String','boolean','bool','long','string'].includes(peek()))return ''
  let t=take()
  while(peek()==='['&&peek(1)===']'){take();take();t+='[]'}
  return t
 }
 function simple(){
  let typ=type(),x=expr(6),n
  if(typ&&x[0]==='index'){n=x[2];x=x[1]}
  if(['=','+=','-=','*=','/=','++','--'].includes(peek())){
   let op=take()
   return ['set',x,op,op==='++'||op==='--'?['lit',1]:expr(),typ,n]
  }
  if(typ&&n)return ['set',x,'=',['zeros',n],typ]
  if(typ)fail('Initialize '+x[1]+' with a value for visualization')
  while(prec.has(peek()))fail('Use an assignment or a function call')
  return ['eval',x]
 }
 function block(){
  need('{');let a=[]
  while(!eat('}'))a.push(stmt())
  return a
 }
 function stmt(){
  let l=tokens[p]?.[1];line=l
  if(eat(';'))return [l,'skip']
  if(eat('if')||eat('elif')){
   let e=expr(),a=block(),b=peek()==='elif'?[stmt()]:eat('else')?(peek()==='if'?[stmt()]:block()):[]
   return [l,'if',e,a,b]
  }
  if(eat('while'))return [l,'loop',null,expr(),null,block()]
  if(eat('for')){
   if(py){let k=id();need('in');return [l,'each',k,expr(),block()]}
   need('(');let init=simple();need(';');let cond=expr();need(';');let inc=simple();need(')')
   return [l,'loop',init,cond,inc,block()]
  }
  let a
  if(eat('return'))a=['return',peek()===';'?['lit',null]:expr()]
  else if(['break','continue'].includes(peek()))a=[take()]
  else if(cpp&&eat('cin')){need('>>');a=['input',id()]}
  else if(L==='c'&&eat('scanf')){need('(');need('"%d"');need(',');need('&');a=['input',id()];need(')')}
  else if(cpp&&eat('cout')){let parts=[];while(eat('<<'))parts.push(expr());a=['cout',parts]}
  else a=simple()
  need(';');return [l,...a]
 }
 function program(){
  let body=[],wrapped=false
  while(peek()){
   let start=p
   if(java&&peek()==='public'&&peek(1)==='class')take()
   if(java&&eat('class')){id();need('{');wrapped=true;continue}
   if(wrapped&&eat('}')){wrapped=false;continue}
   if(cpp&&eat('using')){need('namespace');need('std');need(';');continue}
   let t=py?eat('def'):type()
   if(t&&peek(1)==='('){
    let k=id();need('(');let args=[]
    if(!eat(')')){
     if(!py&&peek()==='void'&&peek(1)===')')take()
     else do{if(!py)type();args.push(id())}while(eat(','))
     need(')')
    }
    let b=block()
    if(!py&&k==='main')body=b
    else functions.set(k,{args,b})
   }else{p=start;body.push(stmt())}
  }
  if(wrapped)fail('Missing closing brace')
  return body
 }

 let inputIndex=0,lines=input.replace(/\r/g,'').split('\n')
 if(lines.at(-1)==='')lines.pop()
 const truth=v=>Array.isArray(v)?v.length>0:!!v
 function valid(v){
  if(typeof v==='number'&&(!Number.isFinite(v)||Math.abs(v)>Number.MAX_SAFE_INTEGER))fail('Number outside teaching range')
  if(typeof v==='string'&&v.length>8192)fail('String too large')
  if(Array.isArray(v)&&v.length>512)fail('Array exceeds 512 cells')
  return v
 }
 function bounded(n){if(!Number.isInteger(n)||n<0||n>512)fail('Expected a length from 0 to 512');return n}
 function calc(op,a,b){
  if((op==='/'||op==='//'||op==='%')&&b===0){emit('operation',show(a)+' '+op+' 0',{operation:{op,a,b}});fail('Cannot divide by zero')}
  let v
  switch(op){
   case '==':v=a===b;break
   case '!=':v=a!==b;break
   case '<':v=a<b;break
   case '>':v=a>b;break
   case '<=':v=a<=b;break
   case '>=':v=a>=b;break
   case '+':
    if(Array.isArray(a)||Array.isArray(b))fail('Array addition is unsupported')
    if(py&&typeof a!==typeof b)fail('Convert values to the same type before addition')
    v=a+b;break
   case '-':v=a-b;break
   case '*':v=py&&typeof a==='string'?a.repeat(bounded(b)):a*b;break
   case '/':v=!py&&Number.isInteger(a)&&Number.isInteger(b)?Math.trunc(a/b):a/b;break
   case '//':v=Math.floor(a/b);break
   case '%':v=py?a-Math.floor(a/b)*b:a%b;break
   default:fail('Unsupported operator '+op)
  }
  valid(v);emit('operation',show(a)+' '+op+' '+show(b)+' → '+show(v),{operation:{a,op,b,result:v}})
  return v
 }
 function location(x){
  if(x[0]==='var')return [top().vars,x[1]]
  if(x[0]!=='index')fail('Expected a variable or indexed cell')
  let a=value(x[1]),k=value(x[2])
  if(!Array.isArray(a)&&typeof a!=='string')fail('Expected an array or string')
  if(py&&k<0)k+=a.length
  if(!Number.isInteger(k)||k<0||k>=a.length)fail('Index '+k+' outside length '+a.length)
  return [a,k]
 }
 function assign(x,op,y,typ,n){
  let v=value(y),[o,k]=location(x),old=o[k]
  if(typeof o==='string')fail('Strings cannot be edited by index here')
  if(op!=='='){if(!own(o,k))fail('Initialize '+k+' first');v=calc(op[0],old,v)}
  if(n&&typ==='char'&&typeof v==='string'){
   const capacity=bounded(value(n))
   if(v.length>=capacity)fail('Leave one cell for the null terminator')
   v=[...v,...Array(capacity-v.length).fill('\\0')];n=null
  }
  if(n&&v.length!==value(n))fail('Supply one initializer per cell')
  if(Array.isArray(o)&&Array.isArray(v))fail('Only scalar cell writes are supported')
  if(!py&&typ==='int'&&!Number.isInteger(v)&&!Array.isArray(v))fail('Expected an integer')
  o[k]=v
  let name=x[0]==='var'?k:rootName(x)+'['+k+']'
  emit(old===undefined?'declare':'update',name+' ← '+show(v),{from:origin(y),variable:{name,type:typ||kind(v),previousValue:old,currentValue:v},...(Array.isArray(o)?{access:{name:rootName(x),index:k}}:{})})
 }
 function rootName(x){while(x[0]==='index')x=x[1];return x[1]}
 function kind(v){return Array.isArray(v)?'array':Number.isInteger(v)?'int':typeof v}
 function display(v){return py&&typeof v==='boolean'?(v?'True':'False'):show(v)}
 function call(k,a,argsAst=[]){
  if(functions.has(k)){
   if(frames.length>=40)fail('Call depth limit reached')
   let {args,b}=functions.get(k)
   if(args.length!==a.length)fail('Check arguments to '+k)
   let caller=line
   frames.push({id:++sequence,name:k,vars:Object.assign(Object.create(null),Object.fromEntries(args.map((s,i)=>[s,a[i]])))})
   emit('call','Enter '+k+' with '+a.map(show).join(', '))
   let result=run(b)?.v??null
   emit('return',k+' returns '+show(result),{result});frames.pop();line=caller;emit('resume','Resume '+top().name)
   return result
  }
  if(py&&k==='range'){
   let [start,end,step=1]=a.length===1?[0,a[0]]:a
   if(!step||!a.every(Number.isInteger)||a.length>3||!a.length)fail('Check range arguments')
   return Array.from({length:bounded(Math.max(0,Math.ceil((end-start)/step)))},(_,i)=>start+step*i)
  }
  if(java&&k==='readInt')fail('Use native Run for Java Scanner input')
  if(py&&k==='input'){
   if(a.length)write(show(a[0]))
   if(!lines.length)fail('Add a line of standard input')
   emit('input','Read one input line');return lines.shift()
  }
  if(py&&k==='int'){if(!/^[+-]?\d+$/.test(String(a[0])))fail('Expected an integer');return valid(Number(a[0]))}
  if(py&&k==='chr'&&Number.isInteger(a[0]))return String.fromCodePoint(a[0])
  if(py&&k==='str')return display(a[0])
  if(py&&k==='len'&&a[0]?.length!==undefined)return a[0].length
  if(py&&k==='print'){write(a.map(display).join(' ')+'\n',a.length===1?origin(argsAst[0]):undefined);return null}
  if((L==='c'||cpp)&&k==='printf'){
   let i=1
   if(typeof a[0]!=='string'||/%(?![dsic%])/.test(a[0]))fail('Use %d, %i or %s')
   let s=a[0].replace(/%[disc%]/g,m=>m==='%%'?'%':i<a.length?display(a[i++]):fail('Missing printf argument'))
   write(s,a.length===2?origin(argsAst[1]):undefined);return s.length
  }
  fail('Unsupported function '+k)
 }
 function value(x){
  check()
  let [tag,a,b,c]=x
  switch(tag){
   case 'char':return String.fromCharCode(value(a))
   case 'lit':return valid(a)
   case 'array':{
    let vals=valid(a.map(value))
    if(vals.some(v=>Array.isArray(v)&&v.some(Array.isArray)))fail('Use at most two dimensions')
    if(vals.reduce((n,v)=>n+(Array.isArray(v)?v.length:1),0)>512)fail('Matrix too large')
    return vals
   }
   case 'zeros':if(!java)fail('Initialize all array cells explicitly');return Array(bounded(value(a))).fill(0)
   case 'var':{
    if(cpp&&a==='endl')return '\n'
    for(let f of [top(),frames[0]])if(own(f.vars,a)){
     let v=f.vars[a];emit('read','Read '+a+' → '+show(v),{from:a});return v
    }
    fail('Unknown name '+a)
   }
   case 'index':{let [o,k]=location(x);emit('access','Read cell '+k+' → '+show(o[k]),{access:{name:rootName(x),index:k}});return o[k]}
   case 'neg':{let v=value(b);return a==='-'?-v:a==='+'?+v:!truth(v)}
   case 'op':{
    let left=value(b)
    if(a==='and')return truth(left)?value(c):left
    if(a==='or')return truth(left)?left:value(c)
    if(a==='&&')return truth(left)&&truth(value(c))
    if(a==='||')return truth(left)||truth(value(c))
    return calc(a,left,value(c))
   }
   case 'field':if(java&&b==='length')return value(a).length;break
   case 'method':{
    if(java&&a[0]==='field'&&a[1][1]==='System'&&a[2]==='out'&&['print','println'].includes(b)){
     write(c.map(value).map(display).join('')+(b==='println'?'\n':''),c.length===1?origin(c[0]):undefined);return null
    }
    if(java&&['length','charAt'].includes(b)){
     const word=value(a)
     if(typeof word!=='string')fail('Expected a String')
     if(b==='length'&&!c.length)return word.length
     if(b==='charAt'&&c.length===1){const i=value(c[0]);if(!Number.isInteger(i)||i<0||i>=word.length)fail('Index outside length '+word.length);return word[i]}
     fail('Check String method arguments')
    }
    if(py&&['append','pop'].includes(b)){
     let arr=value(a)
     if(!Array.isArray(arr))fail('Expected a list')
     let v=null
     if(b==='append'&&c.length===1){let item=value(c[0]);if(Array.isArray(item))fail('Append a scalar');arr.push(item);valid(arr)}
     else if(b==='pop'&&!c.length&&arr.length)v=arr.pop()
     else fail('Check list method arguments and length')
     emit('update',b+' → '+show(arr));return v
    }
    break
   }
   case 'call':
    if(py&&a[1]==='print'&&b.at(-1)?.[0]==='end'){
     write(b.slice(0,-1).map(value).map(display).join(' ')+value(b.at(-1)[1]),b.length===2?origin(b[0]):undefined);return null
    }
    if(a[0]==='var')return call(a[1],b.map(value),b)
  }
  fail('Unsupported expression or method')
 }
 function run(body){
  for(let [l,t,a,b,c,d,e] of body){
   line=l;check()
   if(t==='skip')continue
   if(t==='set')assign(a,b,c,d,e)
   if(t==='input'){
    let v=input.trim().split(/\s+/)[inputIndex++]
    if(!v||!Number.isSafeInteger(Number(v)))fail('Supply an integer in standard input')
    top().vars[a]=Number(v);emit('input','Read '+a+' = '+v)
   }
   if(t==='eval')value(a)
   if(t==='cout')for(let part of a)write(display(value(part)),origin(part))
   if(t==='return')return {v:value(a)}
   if(t==='break'||t==='continue')return {flow:t}
   if(t==='if'){
    let ok=truth(value(a));emit('condition',ok?'True · enter the branch':'False · skip this branch',{outcome:ok,skipped:(ok?c:b).map(stmt=>stmt[0])})
    let r=run(ok?b:c);if(r)return r
   }
   if(t==='each'||t==='loop'){
    let seq=t==='each'?value(b):null,i=0
    if(t==='each'&&!Array.isArray(seq)&&typeof seq!=='string')fail('Expected a range, list or string')
    if(t==='loop'&&a)run([[l,...a]])
    const counter=t==='each'?a:a?.[0]==='set'?a[1][1]:undefined
    const loop={id:++sequence,line:l,iteration:0,counter,frame:top().id}
    loops.push(loop)
    emit('loopStart',t==='each'?'Start a loop over '+seq.length+' items':'Check the loop before each pass')
    while(true){
     line=l;check()
     let ok=t==='each'?i<seq.length:truth(value(b))
     if(!ok){emit('loopEnd',t==='each'?'No items remain. Exit the loop.':'The condition is false. Exit the loop.',{outcome:false});break}
     let previous=top().vars[counter]
     if(t==='each')top().vars[a]=seq[i]
     loop.iteration=i+1
     emit('iteration','Iteration '+(++i)+(t==='each'?' · '+a+' = '+show(seq[i-1]):' · condition true'),{iteration:i,outcome:true,...(t==='each'?{variable:{name:a,previousValue:previous,currentValue:seq[i-1],type:kind(seq[i-1])}}:{})})
     let r=run(t==='each'?c:d)
     if(r?.flow==='break'){line=l;emit('break','Exit the loop early');break}
     if(r&&!r.flow){loops.pop();return r}
     line=l;emit('iterationEnd','Pass '+i+' finished. Return to line '+l+'.')
     if(t==='loop'&&c)run([[l,...c]])
    }
    loops.pop()
   }
  }
 }
 try{
  if(!['python','java','cpp','c'].includes(L)||source.length>16000||input.length>4096)fail('Check language or input size')
  tokenize();let body=program();run(body);emit('end','Program finished')
 }catch(e){error='Line '+line+' · '+e.message;try{emit('error',error)}catch{}}
 return {events,output,error,capabilities:{engine:'teaching-v2',loops:true,origins:true,native:false,addresses:false}}
}
