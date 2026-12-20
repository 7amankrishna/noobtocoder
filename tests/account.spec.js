const {test,expect}=require('@playwright/test')
const url=process.env.LENS_TEST_URL||'http://localhost:8000/'
test('guest account settings preserve local work and expose sign-in',async({page})=>{
 await page.addInitScript(()=>{
  if(!localStorage.getItem('lens:learning-v2'))localStorage.setItem('lens:learning-v2',JSON.stringify({goal:'Foundations',rooms:[],mastery:[],completed:[],solved:[],attempts:{},projects:[{name:'Working copy',language:'python',source:'print(42)',input:'',time:1000}]}))
 })
 await page.goto(url+'#/settings/account')
 const settings=page.locator('.pref-page')
 await expect(settings).toContainText('Guest learner')
 await expect(settings.getByRole('button',{name:'Log in',exact:true})).toBeVisible()
 await settings.getByRole('button',{name:/Saved programs/}).click()
 await expect(page.locator('.cl-work-page')).toContainText('Working copy')
 await page.goto(url+'#/settings/account')
 await settings.getByRole('button',{name:'Log in',exact:true}).click()
 await expect(page).toHaveURL(/login/)
 await expect(page.getByRole('heading',{name:'Welcome back.'})).toBeVisible()
})
