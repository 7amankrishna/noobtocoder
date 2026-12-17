import {initializeApp} from 'firebase/app'
import {GoogleAuthProvider,browserPopupRedirectResolver,signInWithPopup,initializeAuth,browserSessionPersistence,connectAuthEmulator,createUserWithEmailAndPassword,signInWithEmailAndPassword,signOut,sendPasswordResetEmail} from 'firebase/auth'
import {getFirestore,connectFirestoreEmulator,doc,getDoc,runTransaction,collection,getDocs,onSnapshot} from 'firebase/firestore'
const env=import.meta.env
const test=env.DEV && env.VITE_FIREBASE_EMULATOR==='1' && location.hostname==='localhost'
const config=test?{apiKey:'demo',projectId:'demo-codelens',appId:'demo'}:{
 authDomain:env.VITE_FIREBASE_AUTH_DOMAIN||env.VITE_FIREBASE_PROJECT_ID+'.firebaseapp.com',apiKey:env.VITE_FIREBASE_API_KEY,projectId:env.VITE_FIREBASE_PROJECT_ID,appId:env.VITE_FIREBASE_APP_ID}
export const configured=!!(config.apiKey&&config.projectId&&config.appId)
const app=configured?initializeApp(config):null
const auth=app?initializeAuth(app,{persistence:browserSessionPersistence,popupRedirectResolver:browserPopupRedirectResolver}):null
const db=app?getFirestore(app):null
if(test&&db&&auth){
 connectAuthEmulator(auth,'http://localhost:9099',{disableWarnings:true})
 connectFirestoreEmulator(db,'localhost',8085)
}
export const ready=()=>auth!.authStateReady()
export const email=()=>auth?.currentUser?.email
export const uid=()=>auth?.currentUser?.uid
// Google sign-in is available whenever Firebase is configured. The provider must also be enabled in the Firebase console.
export const googleEnabled=configured&&!test
export async function googleLogin(){
 if(!googleEnabled)throw Error('Google sign-in is disabled.')
 const result=await signInWithPopup(auth!,new GoogleAuthProvider(),browserPopupRedirectResolver)
 if(!result.user.email){await signOut(auth!);throw Error('An email address is required.')}
 return result.user.email
}
export const reset=(email:string)=>sendPasswordResetEmail(auth!,email)
export const logout=()=>signOut(auth!)
export async function login(email:string,password:string,register:boolean){
 const fn=register?createUserWithEmailAndPassword:signInWithEmailAndPassword
 await fn(auth!,email,password)
}
export async function read(path:string){
 const snap=await getDoc(doc(db!,path))
 return snap.data()
}
export async function list(path:string){
 return (await getDocs(collection(db!,path))).docs.map(d=>({key:d.id,data:d.data()}))
}
export const watch=(path:string,fn:(body:string,v:number)=>void,error:(e:Error)=>void)=>onSnapshot(doc(db!,path),s=>{
 if(s.exists())fn(s.get('body'),s.get('version'))
},error)
export async function write(path:string,body:unknown,version=0,plain=false){
 const ref=doc(db!,path)
 const data=JSON.stringify(body)
 if(new TextEncoder().encode(data).length>850000)throw Error('Workspace too large. Export and remove old copies first.')
 await runTransaction(db!,async tx=>{
  const s=await tx.get(ref)
  if((s.exists()?s.get('version'):0)!==version)throw Error('A newer copy exists. Reload and compare before saving.')
  tx.set(ref,plain?body as Record<string,string>:{body:data,version:version+1})
 })
 return version+1
}
let version=0
export async function loadProfile(){
 const row=await read('profiles/'+uid())
 version=row?.version||0
 return row?JSON.parse(row.body):null
}
export async function saveProfile(data:unknown){
 version=await write('profiles/'+uid(),data,version)
}

