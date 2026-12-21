const {test,expect}=require('@playwright/test')
const base=process.env.LENS_TEST_URL||'http://localhost:5173/'
const room='a'.repeat(32)
// Local Vite's Firebase boundary is mocked with deterministic classroom records.
// No production Firebase project or user data is touched by this suite.
const fixture=`
let account=localStorage.getItem('teacher-test:account')||undefined
let profile=JSON.parse(localStorage.getItem('teacher-test:profile')||'null')
const root='rooms/'+${JSON.stringify(room)},task=root+'/tasks/loops'
const packet=(x,version=1)=>({body:JSON.stringify(x),version})
const starter={language:'python',source:'print(1)',input:'',files:{}}
const docs={
 [root]:{owner:'teacher-test',title:'Algorithms'},
 [task]:packet({title:'Loop exercise',description:'Print one.',topic:'Loops',starter,cases:[{input:'',output:'1\\n'}],due:'2025-12-31T12:00:00Z'}),
 [root+'/members/s1']:{alias:'Aarav Sharma'},
 [root+'/members/s2']:{alias:'Mira Kumar'},
 [task+'/answers/s1']:packet({code:starter,sent:new Date().toISOString(),step:0},1)
}
export const configured=true,googleEnabled=false
export const ready=async()=>{},uid=()=>account,email=()=>account?'teacher@example.test':undefined
export const observeAuth=fn=>{fn(account);return()=>{}}
export const login=async()=>{account='teacher-test';localStorage.setItem('teacher-test:account',account)}
export const googleLogin=login,reset=async()=>{},logout=async()=>{account=undefined;localStorage.removeItem('teacher-test:account')}
export const loadProfile=async()=>profile,saveProfile=async data=>{profile=structuredClone(data);localStorage.setItem('teacher-test:profile',JSON.stringify(profile))}
export const read=async path=>docs[path]
export const list=async path=>Object.entries(docs).filter(([key])=>key.startsWith(path+'/')&&key.split('/').length===path.split('/').length+1).map(([key,data])=>({key:key.split('/').at(-1),data}))
export const listOwnedRooms=async()=>[{key:${JSON.stringify(room)},data:docs[root]}]
export const write=async(path,data,version=0,plain=false)=>{docs[path]=plain?data:packet(data,version+1);return version+1}
export const watch=()=>()=>{}
export const publishTeacherAssignment=async(r,t,body,hidden)=>{docs['rooms/'+r+'/tasks/'+t]=packet(body)}
export const saveTeacherReview=async(r,t,s,revision,body,v)=>{docs['rooms/'+r+'/tasks/'+t+'/reviews/'+s]=packet(body,v+1)}
export const recordDevice=async()=>{},markDeviceSignedOut=async()=>{},renameDevice=async()=>{},watchDevices=()=>()=>{}
`
for(const width of [360,390,1440])test('teacher signup, overview, mobile navigation and grade publication '+width,async({page})=>{
 test.skip(process.env.LENS_TEACHER_MOCK!=='1','Requires Vite dev with emulator flag and mock boundary')
 await page.setViewportSize({width,height:844})
 await page.route('**/src/firebase.ts*',route=>route.fulfill({contentType:'text/javascript',body:fixture}))
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.goto(base+'#/signup')
 await page.getByRole('group',{name:'Workspace role'}).getByRole('button',{name:'Teacher'}).click()
 await page.locator('#email').fill('teacher@example.test')
 await page.locator('#password').fill('test-password')
 await page.locator('#repeat').fill('test-password')
 await page.getByRole('button',{name:'Create account',exact:true}).click()
 await expect(page).toHaveURL(/#\/teacher$/)
 await expect(page.getByText('1 to review',{exact:true})).toBeVisible()
 await expect(page.getByText('1 overdue',{exact:true})).toBeVisible()
 await expect(page.getByRole('navigation',{name:width<=800?'Teacher mobile navigation':'Teacher navigation'})).toBeVisible()
 await expect(page.locator('.cl-mobile-nav')).toHaveCount(0)
 const fits=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)
 expect(await fits()).toBe(true)
 await page.locator('.tw-review-row').getByRole('button',{name:'Review',exact:true}).first().click()
 await expect(page.getByRole('heading',{name:'Aarav Sharma'})).toBeVisible()
 await page.getByLabel('Score / 100').fill('85')
 await page.getByLabel('Feedback',{exact:true}).fill('Good work.')
 await page.getByRole('button',{name:'Publish grade'}).click()
 await expect(page.getByText('Graded',{exact:true}).first()).toBeVisible()
 expect(await fits()).toBe(true)
 await page.goto(base+'#/code')
 await expect(page).toHaveURL(/#\/teacher$/)
 await expect(page.getByRole('heading',{name:'Overview',exact:true})).toBeVisible()
 expect(errors).toEqual([])
})
