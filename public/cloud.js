// A sign-in lives in memory only. Writes use optimistic concurrency.
function cloudClient(settings,send=fetch){
 const {url,key}=settings
 if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)||!/^sb_publishable_[\w-]+$/.test(key))throw Error('Check Supabase URL and publishable key.')
 let token='',user='',version=null
 async function api(route,method='GET',body){
  const headers={apikey:key,'Content-Type':'application/json'}
  if(token)headers.Authorization='Bearer '+token
  if(route.startsWith('/rest/'))headers.Prefer='return=representation'
  const r=await send(url+route,{method,headers,body:JSON.stringify(body),signal:AbortSignal.timeout(15000),redirect:'error'})
  const text=await r.text()
  if(!r.ok)throw Error(r.status===409?'Cloud copy changed. Reload before saving.':r.status===401?'Session expired. Export unsaved changes before signing in again.':r.status===429?'Too many requests. Wait before retrying.':'Cloud request failed ('+r.status+'). Check your code, connection and setup.')
  return text?JSON.parse(text):null
 }
 return {
  sendCode(email){return api('/auth/v1/otp','POST',{email,create_user:true})},
  async verify(email,code){
   const r=await api('/auth/v1/verify','POST',{email,token:code,type:'email'})
   if(!r?.access_token||!/^[0-9a-f-]{36}$/i.test(r.user?.id))throw Error('Invalid sign-in response')
   token=r.access_token;user=r.user.id
   return r.user.email
  },
  async load(){
   if(!user)throw Error('Sign in first')
   const rows=await api('/rest/v1/learning_spaces?select=revision,payload&owner=eq.'+user)
   const data=rows.length?validateState(rows[0].payload):fresh()
   version=rows[0]?.revision??0
   return data
  },
  async save(data){
   if(!user||version===null)throw Error('Load the cloud workspace first')
   const row={payload:validateState(data),revision:version+1}
   const result=version===0?
    await api('/rest/v1/learning_spaces','POST',{...row,owner:user}):
    await api('/rest/v1/learning_spaces?owner=eq.'+user+'&revision=eq.'+version,'PATCH',row)
   if(result?.length!==1||result[0].revision!==version+1)throw Error('Cloud copy changed. Export your work before reloading.')
   version++
  },
  async logout(){try{await api('/auth/v1/logout?scope=local','POST')}finally{token='';user='';version=null}}
 }
}
