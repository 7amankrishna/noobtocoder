import {parser} from '@lezer/java'
import type {SyntaxNode} from '@lezer/common'
import {type Program,type Recording,type Step,type Value} from './model'
import {outputOnly} from './native'
type Point={line:number;name:string;key:string;op:string}
type Result={stdout:string;stderr:string;error?:string;ok:boolean;offsets:number[];compileMs?:number;runMs?:number}

function prepare(text:string,trace:boolean){
 const root=parser.parse(text).topNode
 const value=(n:SyntaxNode|null)=>n?text.slice(n.from,n.to):''
 const def=(n:SyntaxNode)=>value(n.getChild('Definition'))
 const types=root.getChildren('ClassDeclaration')
 const entry=types.find(n=>n.getChild('ClassBody')?.getChildren('MethodDeclaration').some(m=>def(m)==='main'))||types[0]
 const name=entry?def(entry):'Main'
 const pkg=root.getChild('PackageDeclaration')
 const prefix=pkg?value(pkg.getChild('ScopedIdentifier')||pkg.getChild('Identifier')).replaceAll(' ','')+'.':''
 const points:Point[]=[],insertions:[number,string][]=[]
 const marker='CL'+crypto.randomUUID().replaceAll('-','')
 if(trace&&entry){
  // Observe initialized locals and direct collection operations in ordinary blocks.
  // No expression is evaluated twice. Original line breaks and imports are retained.
  root.cursor().iterate(node=>{
   if(!['LocalVariableDeclaration','ExpressionStatement'].includes(node.name)||node.node.parent?.name!=='Block'||points.length>=100)return
   const n=node.node
   let method=n.parent
   while(method&&method.name!=='MethodDeclaration')method=method.parent
   if(!method)return
   const variable=n.getChild('VariableDeclarator')
   const invoke=(variable||n).getChild('MethodInvocation')
   const op=value(invoke?.getChild('MethodName')||null)
   const key=variable?.getChild('AssignOp')?def(variable):value(invoke?.getChild('Identifier')||n.getChild('AssignmentExpression')?.getChild('Identifier')||null)
   const line=text.slice(0,n.from).split('\n').length
   const index=points.push({line,key,op,name:def(method)})-1
   const capture=key?' + '+marker+'.show('+key+')':''
   insertions.push([n.to,' if ('+marker+'.count++ < 320) java.lang.System.err.println("'+marker+index+':"'+capture+');'])
  })
 }
 for(const [at,code] of insertions.reverse())text=text.slice(0,at)+code+text.slice(at)
 if(points.length)text+='\nclass '+marker+` {
 static int count;
 static String show(Object o){
  if(o==null)return "null";
  Class<?> c=o.getClass();
  if(c==String.class||c==Boolean.class||c==Character.class||c==Integer.class||c==Long.class||c==Double.class||c==Float.class||c==Byte.class||c==Short.class||c==StringBuilder.class){
   String s=o.toString();
   return s.substring(0,Math.min(120,s.length())).replace('\\n',' ').replace('\\r',' ');
  }
  if(c==java.util.ArrayList.class||c==java.util.LinkedList.class||c==java.util.PriorityQueue.class||c==java.util.Stack.class||c==java.util.ArrayDeque.class||c==java.util.HashSet.class||c==java.util.TreeSet.class){
   StringBuilder s=new StringBuilder("[");
   int n=0;
   for(Object x:(java.util.Collection<?>)o){
    if(n++>0)s.append(", ");
    if(n>10){s.append("...");break;}
    s.append(x instanceof String || x instanceof Integer || x instanceof Double ? x : "?");
   }
   return s.append("]").toString().replace('\\n',' ').replace('\\r',' ');
  }
  if(c==java.util.HashMap.class||c==java.util.TreeMap.class){
   StringBuilder s=new StringBuilder("{");
   int n=0;
   for(java.util.Map.Entry<?,?> pair:((java.util.Map<?,?>)o).entrySet()){
    if(n++>0)s.append(", ");
    if(n>8){s.append("...");break;}
    Object k=pair.getKey(),v=pair.getValue();
    s.append(k instanceof Integer||k instanceof String?k:"?").append("=").append(v instanceof Integer||v instanceof String?v:"?");
   }
   return s.append("}").toString().replace('\\n',' ').replace('\\r',' ');
  }
  return "<object>";
 }
}`
 return {points,marker,source:text,entry:(types.find(t=>t.getChild('Modifiers')?.getChild('public'))?.getChild('Definition')?def(types.find(t=>t.getChild('Modifiers')?.getChild('public'))!):name)+'.java',mainClass:prefix+name}
}
function decode(r:Result,plan:ReturnType<typeof prepare>):Recording{
 const events:Step[]=[]
 let pos=0,stderr='',prior='',vars:Record<string,Value>=Object.create(null)
 const {points,marker}=plan
 const push=(point:Point,delta:string,detail:string,action?:Step['action'])=>{
  events.push({step:events.length+1,eventType:delta?'output':action?'library':'line',sourceLine:point.line,stackFrames:[{id:1,name:point.name,vars:{...vars},types:Object.fromEntries(Object.keys(vars).map(k=>[k,"display"]))}],stdoutDelta:delta,loops:[],explanation:detail,action})
 }
 for(const [i,row] of r.stderr.split('\n').entries()){
  const colon=row.indexOf(':')
  const p=row.startsWith(marker)?points[Number(row.slice(marker.length,colon))]:null
  if(!p||i>=r.offsets.length){if(row)stderr+=row+'\n';continue}
  if(prior!==p.name)vars=Object.create(null)
  prior=p.name
  const end=r.offsets[i],after=row.slice(colon+1),before=vars[p.key]??null
  if(p.key)vars[p.key]=after
  push(p,r.stdout.slice(pos,end),p.op?'After '+p.op+'()':'After line '+p.line,p.key&&p.op?{name:p.op,key:p.key,before,after}:undefined)
  pos=end
 }
 const error=!r.ok?r.error||stderr||'Java compilation or execution failed. Check the TeaVM library profile.':''
 const notice='Partial trace · Java samples · last observed values per method. Scope exits and intervening calls may be missed.'
 if(!events.length)return outputOnly({output:r.stdout,error,stderr},notice)
 if(pos<r.stdout.length)push({name:'output',line:0,key:'',op:''},r.stdout.slice(pos),'Remaining output')
 return {output:r.stdout,events,diagnostics:stderr,error,notice}
}

export async function java(p:Program,trace:boolean,signal:AbortSignal,progress:(s:string)=>void):Promise<Recording>{
 const helpers=p.files||{}
 if(Object.keys(helpers).length>6||Object.keys(helpers).some(k=>!/^([A-Za-z][A-Za-z0-9_]{0,38})\.java$/.test(k))||new TextEncoder().encode(p.source+Object.values(helpers).join('')).length>16000||p.input.length>4096)throw Error('Invalid project or source limit exceeded')
 const plan=prepare(p.source,trace)
 if(Object.hasOwn(helpers,plan.entry))throw Error("Duplicate Java entry filename.")
 progress('Loading javac and TeaVM…')
 const stop=AbortSignal.any([signal,AbortSignal.timeout(60000)])
 const get=async(path:string)=>{
  const response=await fetch('/java/'+path,{signal:stop,credentials:'omit'})
  if(!response.ok)throw Error('Java asset unavailable · '+path)
  return response
 }
 const bridge=await (await get('bridge.js')).text()
 const assets:Record<string,ArrayBuffer>=Object.fromEntries(await Promise.all(['compiler.wasm','compiler.wasm-deobfuscator.wasm','compile-classlib-teavm.bin','runtime-classlib-teavm.bin'].map(async file=>['assets/'+file,await (await get('teavm/'+file)).arrayBuffer()])))
 stop.throwIfAborted()
 const frame=document.createElement('iframe')
 frame.hidden=true;frame.setAttribute('sandbox','allow-scripts')
 const {port1,port2}=new MessageChannel()
 let id=0
 try{
  const result=await new Promise<Result>((resolve,reject)=>{
   const timer=(ms:number)=>{clearTimeout(id);id=window.setTimeout(()=>reject(Error('Java time limit reached. Worker stopped.')),ms)}
   timer(34000)
   stop.addEventListener('abort',()=>reject(Error('Cancelled')),{once:true})
   port1.onmessage=({data})=>{
    if(data.type==='running'){progress('Running Java…');timer(5000)}
    if(data.type==='init-error')reject(Error(data.error))
    if(data.type==='result')resolve(data)
   }
   frame.onload=()=>frame.contentWindow?.postMessage({bridge,assets,entry:plan.entry,helpers,run:{cmd:'run',source:plan.source,input:p.input,mainClass:plan.mainClass}},'*',[port2,...Object.values(assets)])
   frame.src='/java-frame.html'
   progress('Compiling Java in this browser…')
   document.body.append(frame)
  })
  if(!result.ok&&trace&&plan.points.length&&result.runMs===undefined){
   const base=await java(p,false,signal,progress)
   return outputOnly({output:base.output,error:base.error,stderr:base.diagnostics},'Output only · Java observation probes could not compile.')
  }
  if(typeof result.stdout!=='string'||typeof result.stderr!=='string'||result.stdout.length>16384||result.stderr.length>98304)throw Error(String(result.error||'Java result limit exceeded').slice(0,600))
  if(trace)return decode(result,plan)
  return {events:[],output:result.stdout,error:result.ok?'':result.error||result.stderr||'TeaVM could not compile or run this program.',diagnostics:result.stderr}
 }finally{clearTimeout(id);port1.postMessage('stop');port1.close();frame.remove()}
}
