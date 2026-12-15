const learning=(()=>{
 let state=fresh(),address='',dirty=false,cache=new Map(),storageError=''
 try{
  let raw=localStorage.getItem('lens:learning-v2')
  if(raw)state=validateState(JSON.parse(raw))
  else for(let i=0;i<11;i++)if(localStorage.getItem('lens:done:'+i)==='yes')state.completed.push(i)
 }catch{storageError='Cannot read saved progress. Export work before leaving.'}
 function commit(){
  if(address){dirty=true;return}
  try{localStorage.setItem('lens:learning-v2',JSON.stringify(validateState(state)));storageError=''}
  catch{storageError='Local save failed. Export work before leaving.'}
 }
 let guest=state
 return {
  get state(){return state},get address(){return address},get dirty(){return dirty},get warning(){return storageError},
  enter(email,s){address=email;state=validateState(s);dirty=false;cache.clear()},
  leave(){address='';state=guest;cache.clear();dirty=false},
  saved(){dirty=false},
  commit,
  read(k){
   if(k.startsWith('master:'))return state.mastery.includes(k)?'yes':'no'
   if(k.startsWith('done:'))return state.completed.includes(+k.slice(5))?'yes':'no'
   if(address)return cache.get(k)??null
   try{return localStorage.getItem('lens:'+k)}catch{return null}
  },
  write(k,v){
   if(k.startsWith('master:')){state.mastery=state.mastery.filter(x=>x!==k);if(v==='yes')state.mastery.push(k);commit();return}
   if(k.startsWith('done:')){
    let i=+k.slice(5)
    state.completed=state.completed.filter(n=>n!==i)
    if(v==='yes')state.completed.push(i)
    commit()
   }else if(address)cache.set(k,v)
   else try{localStorage.setItem('lens:'+k,v)}catch{storageError='Cannot save drafts on this device.'}
  }
 }
})()
