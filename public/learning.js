const learning=(()=>{
 let state=fresh(),address='',dirty=false,cache=new Map(),storageError=''
 try{
  let raw=localStorage.getItem('lens:learning-v2')
  const saved=raw?JSON.parse(raw):null
  const needsMigration=!saved||!Object.hasOwn(saved,'drafts')
  if(saved)state=validateState(saved)
  else for(let i=0;i<11;i++)if(localStorage.getItem('lens:done:'+i)==='yes')state.completed.push(i)
  // Existing guest drafts were stored as separate browser keys. Migrate only
  // valid drafts, retain the original keys as a recovery copy, and never
  // migrate them into an account unless the learner opts into guest import.
  let migrated=false
  if(needsMigration)for(const language of ['python','java','c','cpp']){
   if(state.drafts?.[language])continue
   const key='lens:play:'+language,source=localStorage.getItem(key)
   if(source===null)continue
   try{
    const draft={language,source,input:localStorage.getItem(key+':input')||'',files:JSON.parse(localStorage.getItem(key+':files')||'{}'),activeFile:''}
    if(validDraft(draft,language)){state.drafts={...state.drafts,[language]:draft};migrated=true}
   }catch{}
  }
  if(migrated)localStorage.setItem('lens:learning-v2',JSON.stringify(validateState(state)))
 }catch{storageError='Cannot read saved progress. Export work before leaving.'}
 function commit(){
  if(address){
   dirty=true
   if(typeof document!=='undefined')document.dispatchEvent(new Event('lens-dirty'))
   return
  }
  try{localStorage.setItem('lens:learning-v2',JSON.stringify(validateState(state)));storageError=''}
  catch{storageError='Local save failed. Export work before leaving.'}
 }
 let guest=state
 return {
  get state(){return state},get address(){return address},get dirty(){return dirty},get warning(){return storageError},
  enter(email,s){state=validateState(s);address=email;dirty=false;cache.clear()
   for(const [k,v] of Object.entries(s.preferences||{}))if(typeof v==='string'&&/^(role|v2-lang|track|resume:(python|java|c|cpp))$/.test(k))cache.set(k,v)
  },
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
   }else if(address){
    if(cache.get(k)===v)return
    cache.set(k,v)
    if(/^(role|v2-lang|track|resume:(python|java|c|cpp))$/.test(k)){
     state.preferences={...state.preferences,[k]:v};commit()
    }
   }
   else try{localStorage.setItem('lens:'+k,v)}catch{storageError='Cannot save drafts on this device.'}
  }
 }
})()

