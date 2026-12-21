import {initializeApp} from 'firebase/app'
import {getAuth,connectAuthEmulator,createUserWithEmailAndPassword} from 'firebase/auth'
import {getFirestore,connectFirestoreEmulator,setDoc,getDoc,doc,getDocs,collection,query,where,updateDoc,serverTimestamp,Timestamp} from 'firebase/firestore'
import assert from 'node:assert/strict'
for(const i of [1,2,3]){
 const app=initializeApp({apiKey:'demo',projectId:'demo-codelens'},String(i))
 const auth=getAuth(app)
 connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true})
 const db=getFirestore(app)
 connectFirestoreEmulator(db,'127.0.0.1',8085)
 let id=(await createUserWithEmailAndPassword(auth,i+'@test.example','local-demo')).user.uid
 globalThis['u'+i]={id,read:p=>getDoc(doc(db,p)),write:(p,data)=>setDoc(doc(db,p),data),update:(p,data)=>updateDoc(doc(db,p),data),list:p=>getDocs(collection(db,p)),owned:()=>getDocs(query(collection(db,'rooms'),where('owner','==',id)))}
}
const denied=p=>assert.rejects(p,e=>e.code==='permission-denied')
const room='rooms/'+'a'.repeat(32),task=room+'/tasks/demo',answer=task+'/answers/'+u2.id,review=task+'/reviews/'+u2.id
const v={version:1,body:'{}'}
await u1.write('profiles/'+u1.id,v)
await denied(u2.read('profiles/'+u1.id))
await denied(u1.write('profiles/'+u1.id,v))
// Device presence must never be visible or writable by another account.
const devices='profiles/'+u1.id+'/devices',device=devices+'/'+('a'.repeat(32))
const report={name:'Android phone',kind:'phone',platform:'Android',browser:'Chrome',lastSeenAt:serverTimestamp(),signedOut:false}
await u1.write(device,report)
assert.equal((await u1.read(device)).data().name,'Android phone')
assert.equal((await u1.list(devices)).size,1)
await denied(u2.read(device))
await denied(u2.list(devices))
await denied(u2.write(devices+'/'+('b'.repeat(32)),report))
await denied(u2.update(device,{nickname:'intruder'}))
await denied(u1.write(devices+'/'+('c'.repeat(32)),{...report,rawUserAgent:'private data'}))
await denied(u1.write(devices+'/'+('d'.repeat(32)),{...report,lastSeenAt:Timestamp.fromMillis(0)}))
await denied(u1.write(devices+'/'+('e'.repeat(32)),{...report,kind:'invalid'}))
await denied(u1.update(device,{signedOut:true}))
await u1.update(device,{nickname:'My phone'})
await u1.update(device,{lastSeenAt:serverTimestamp(),signedOut:true})
assert.equal((await u1.read(device)).data().signedOut,true)

await u1.write(room,{title:'demo',owner:u1.id})
await denied(u2.list('rooms'))
assert.equal((await u1.owned()).size,1)
assert.equal((await u2.owned()).size,0)
const tools='profiles/'+u1.id+'/teacherTools/workspace'
await u1.write(tools,v)
await denied(u2.read(tools))
await denied(u2.write(tools,{...v,version:2}))
await u1.write(task,v)
await denied(u2.read(task))
await u2.write(room+'/members/'+u2.id,{alias:'Sam'})
await u2.read(task)
const checks=task+'/private/checks'
await u1.write(checks,v)
await u1.read(checks)
await denied(u2.read(checks))
await denied(u2.write(checks,{...v,version:2}))
await denied(u2.write(room+'/tasks/fake',v))
await u2.write(answer,v)
await u1.read(answer)
await u3.write(room+'/members/'+u3.id,{alias:'Kai'})
await denied(u3.read(answer))
await denied(u3.write(answer,{...v,version:2}))
await denied(u2.write(review,v))
await u1.write(review,v)
await u2.read(review)
await denied(u3.read(review))
await u2.write(room+'/board/shared',v)
await u1.write(room+'/board/shared',{...v,version:2})
await denied(u3.write(room+'/board/shared',v))
console.log('VERIFIED classroom permissions, privacy and revision checks')
process.exit(0)
