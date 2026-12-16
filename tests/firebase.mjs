import {initializeApp} from 'firebase/app'
import {getAuth,connectAuthEmulator,createUserWithEmailAndPassword} from 'firebase/auth'
import {getFirestore,connectFirestoreEmulator,setDoc,getDoc,doc,getDocs,collection} from 'firebase/firestore'
import assert from 'node:assert/strict'
for(const i of [1,2,3]){
 const app=initializeApp({apiKey:'demo',projectId:'demo-codelens'},String(i))
 const auth=getAuth(app)
 connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true})
 const db=getFirestore(app)
 connectFirestoreEmulator(db,'127.0.0.1',8085)
 let id=(await createUserWithEmailAndPassword(auth,i+'@test.example','local-demo')).user.uid
 globalThis['u'+i]={id,read:p=>getDoc(doc(db,p)),write:(p,data)=>setDoc(doc(db,p),data),list:p=>getDocs(collection(db,p))}
}
const denied=p=>assert.rejects(p,e=>e.code==='permission-denied')
const room='rooms/'+'a'.repeat(32),task=room+'/tasks/demo',answer=task+'/answers/'+u2.id,review=task+'/reviews/'+u2.id
const v={version:1,body:'{}'}
await u1.write('profiles/'+u1.id,v)
await denied(u2.read('profiles/'+u1.id))
await denied(u1.write('profiles/'+u1.id,v))
await u1.write(room,{title:'demo',owner:u1.id})
await denied(u2.list('rooms'))
await u1.write(task,v)
await denied(u2.read(task))
await u2.write(room+'/members/'+u2.id,{alias:'Sam'})
await u2.read(task)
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
