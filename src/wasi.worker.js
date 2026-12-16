// Disposable browser Worker. Only WASI descriptors are exposed to WebAssembly.
import {WASI,File,OpenFile,Directory,PreopenDirectory,ConsoleStdout} from '@bjorn3/browser_wasi_shim'
import observer from '../server/tracing/pytrace.py?raw'

const encode=s=>new TextEncoder().encode(s)
const decode=b=>new TextDecoder().decode(b)
const root=new Map()
async function unpack(name){
 const res=await fetch('/runtimes/'+name+'.pack',{credentials:'omit'})
 if(!res.ok)throw Error('Unavailable runtime asset: '+name)
 const data=new Uint8Array(await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
 const n=new DataView(data.buffer).getUint32(0,true)
 const entries=JSON.parse(decode(data.subarray(4,n+4)))
 let binary
 for(const [path,[start,size]] of Object.entries(entries)){
  const bytes=data.subarray(4+n+start,4+n+start+size)
  if(path==='module'||path==='python.wasm'){binary=bytes;continue}
  let dir=root
  const parts=path.split('/')
  for(const part of parts.slice(0,-1)){
   if(!dir.has(part))dir.set(part,new Directory(new Map()))
   dir=dir.get(part).contents
  }
  dir.set(parts.at(-1),new File(bytes))
 }
 return binary
}

// Restrict the declared, non-shared linear memory before compilation.
function bounded(bytes,maxPages){
 let p=8
 const read=()=>{let n=0,shift=0,b
  do{if(p>=bytes.length||shift>28)throw Error('Invalid wasm section');b=bytes[p++];n+=(b&127)*2**shift;shift+=7}while(b&128)
  return n}
 const write=n=>n<128?[n]:[(n&127)|128,...write(Math.floor(n/128))]
 while(p<bytes.length){
  const start=p,kind=bytes[p++],length=read(),end=p+length
  if(kind!==5){p=end;continue}
  const count=read(),flags=read(),min=read(),max=flags===1?Math.min(read(),maxPages):maxPages
  if(count!==1||flags>1||min>max||p!==end)throw Error('Unsupported linear memory or memory limit exceeded')
  const body=[1,1,...write(min),...write(max)],section=[5,...write(body.length),...body]
  const out=new Uint8Array(start+section.length+bytes.length-end)
  out.set(bytes.subarray(0,start));out.set(section,start);out.set(bytes.subarray(end),start+section.length)
  return out
 }
 throw Error('Expected a self-contained WASI program')
}

function streams(limit){
 const bytes=new Uint8Array(limit)
 let size=0
 const writes=[],decoder=new TextDecoder()
 return {fd:new ConsoleStdout(chunk=>{
  if(size+chunk.length>limit)throw Error('Output limit exceeded')
  bytes.set(chunk,size);size+=chunk.length
  if(limit===16384&&writes.length<1024)writes.push(decoder.decode(chunk,{stream:true}))
 }),writes,text:()=>decode(bytes.subarray(0,size))}
}
async function invoke(binary,args,input,compiler=false,tracing=false){
 const out=streams(tracing?460800:16384),err=streams(16384)
 const fds=[new OpenFile(new File(encode(input),{readonly:true})),out.fd,err.fd,new PreopenDirectory('/',root)]
 const wasi=new WASI(args,['PYTHONHOME=/','PYTHONUTF8=1','PWD=/','LANG=C.UTF-8','TMPDIR=/'],fds)
 const api={...wasi.wasiImport}
 // No host descriptors or persistent files. Only the compiler needs write access.
 for(const name of Object.keys(api)){
  if(name.startsWith('sock_')||['fd_allocate','fd_filestat_set_size','fd_pwrite','fd_renumber'].includes(name))api[name]=()=>76
 }
 for(const name of ['sock_accept','sock_send','sock_recv','sock_shutdown'])api[name]=()=>76
 if(!compiler){
  for(const method of ['path_create_directory','path_symlink','path_link','path_remove_directory','path_unlink_file','path_rename'])api[method]=()=>76
  const open=api.path_open
  api.path_open=(...a)=>a[4]&13?76:open(...a)
  const write=api.fd_write
  api.fd_write=(fd,...a)=>fd===1||fd===2?write(fd,...a):76
 }
 // Restrict guest seeks and transfer sizes independently of guest memory.
 const seek=api.fd_seek
 api.fd_seek=(fd,n,whence,p)=>n>16777216n||n< -16777216n?28:seek(fd,n,whence,p)
 const unstable={...api}
 // Preview 0 has a smaller link-count field and a different seek enum.
 for(const name of ['fd_filestat_get','path_filestat_get']){
  unstable[name]=(...a)=>{
   const p=a.at(-1),buf=new Uint8Array(wasi.inst.exports.memory.buffer)
   const saved=buf.slice(p+56,p+64),result=api[name](...a)
   if(result===0){
    buf.copyWithin(p+20,p+24,p+28)
    buf.copyWithin(p+24,p+32,p+64)
    buf.set(saved,p+56)
   }
   return result
  }
 }
 unstable.fd_seek=(fd,offset,whence,ptr)=>api.fd_seek(fd,offset,[1,2,0][whence],ptr)
 if(compiler){
  unstable.fd_fdstat_get=(fd,p)=>{
   const ret=api.fd_fdstat_get(fd,p)
   if(!ret&&fd>=3){
    const mem=new DataView(wasi.inst.exports.memory.buffer)
    mem.setBigUint64(p+8,0x1fffffffn,true)
    mem.setBigUint64(p+16,0x1fffffffn,true)
   }
   return ret
  }

 }
 const mod=await WebAssembly.compile(bounded(binary,compiler?4096:2048))
 const instance=await WebAssembly.instantiate(mod,{wasi_snapshot_preview1:api,wasi_unstable:unstable})
 let status
 try{status=wasi.start(instance)}
 catch(e){return {output:out.text(),error:err.text()+'\n'+e.message,exitCode:1}}
 return {output:out.text(),error:status?err.text()||'Program exited with status '+status:'',stderr:err.text(),writes:out.writes,exitCode:status}
}

async function execute({language,source,input='',trace=false,files={}}){
 const modules=Object.entries(files)
 const ext={python:'py',c:'h',cpp:'hpp'}[language]
 if(modules.length>6||modules.some(([k,v])=>!/^([a-zA-Z][a-zA-Z0-9_]{0,38})\.[a-z]+$/.test(k)||k.split('.')[1]!==ext||/^main\./i.test(k)||typeof v!=='string'))throw Error('Invalid project files')
 function mount(){for(const [k,v] of modules)root.set(k,new File(encode(v)))}
 if(encode(source+Object.values(files).join('')).length>16000||input.length>4096)throw Error('Source or input limit exceeded')
 if(language==='python'){
  const binary=await unpack('cpython-31317')
  mount()
  root.set('main.py',new File(encode(source)))
  root.set('observe.py',new File(encode(observer)))
  postMessage({phase:'running'})
  return invoke(binary,['python','-B','-S','-u',trace?'/observe.py':'/main.py'],input,false,trace)
 }
 if(!['c','cpp'].includes(language))throw Error('Use the configured sandbox service for this runtime.')
 const cpp=language==='cpp',name=cpp?'main.cpp':'main.c'
 const [compiler,linker]=await Promise.all([unpack('clang'),unpack('wasm-ld'),unpack('sysroot')])
 postMessage({phase:'compiling'})
 mount()
 root.set(name,new File(encode(source)))
 const compile=await invoke(compiler,['clang','-cc1','-triple','wasm32-unknown-wasi','-isysroot','/sys',
  ...(cpp?['-internal-isystem','/sys/include/c++/v1']:[]),'-internal-isystem','/sys/include','-internal-isystem','/sys/lib/clang/8.0.1/include',
  '-I','/','-ferror-limit','8','-O1','-emit-obj','-o','/program.o','-x',cpp?'c++':'c',cpp?'-std=c++17':'-std=c11','/'+name],'',true)
 if(compile.error)return {...compile,error:'Clang: '+compile.error}
 const extra=['/sys/lib/clang/8.0.1/lib/wasi/libclang_rt.builtins-wasm32.a']
 const link=await invoke(linker,['wasm-ld','--no-threads','-z','stack-size=1048576',
  '-L/sys/lib/wasm32-wasi','/sys/lib/wasm32-wasi/crt1.o','/program.o','-lc',...(cpp?['-lc++','-lc++abi']:[]),...extra,'-o','/program.wasm'],'',true)
 if(link.error)return {...link,error:'Linker: '+link.error}
 const binary=root.get('program.wasm')?.data
 if(!binary)throw Error('Linker did not generate a program')
 root.clear()
 postMessage({phase:'running'})
 const result=await invoke(binary,['program'],input)
 result.stderr=compile.stderr+link.stderr+result.stderr
 return result
}
self.onmessage=async({data})=>{
 try{postMessage(await execute(data))}
 catch(e){postMessage({output:'',error:e.message,exitCode:1})}
}
