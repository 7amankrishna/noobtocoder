const {test,expect}=require('@playwright/test')
test('simulated OTP, save, restore and sign out preserve guest isolation',async({page})=>{
 const id=n=>page.locator('#'+n)
 const tab=name=>id('studioTabs').getByRole('button',{name,exact:true}).click()
 let row
 await page.route('**/config.js',route=>route.fulfill({contentType:'text/javascript',body:"window.LENS_CLOUD={url:'https://mock.supabase.co',key:'sb_publishable_test'}"}))
 await page.route('https://mock.supabase.co/**',route=>{
  const request=route.request(),url=request.url()
  let json={}
  if(url.includes('/verify'))json={access_token:'test',user:{id:'b'.repeat(36),email:'user@example.org'}}
  if(url.includes('/rest/')){
   if(request.method()==='POST')row=request.postDataJSON()
   json=row?[row]:[]
  }
  return route.fulfill({json,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET, POST, PATCH, OPTIONS'}})
 })
 await page.goto('http://localhost:8000/classic.html')
 await id('code').fill('print("guest")')
 await id('learningButton').click()
 await tab('Account')
 await id('mail').fill('user@example.org')
 await id('otp').click()
 await id('pin').fill('123456')
 await id('verify').click()
 await expect(id('identity')).toContainText('user@example.org')
 await tab('Projects')
 await id('addProject').click()
 await tab('Account')
 await id('upload').click()
 await expect(id('notice')).toContainText('Cloud save confirmed')
 expect(row.payload.projects[0].source).not.toContain('guest')
 page.on('dialog',dialog=>dialog.accept())
 await id('reloadCloud').click()
 await expect(id('notice')).toContainText('Cloud copy loaded')
 await id('logout').click()
 await expect(id('identity')).toContainText('Guest')
 await id('exitStudio').click()
 await expect(id('code')).toHaveValue('print("guest")')
})
