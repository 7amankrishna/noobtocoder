const {test,expect}=require('@playwright/test')

// Real Firebase SDK persistence, tested only with disposable emulator accounts.
test('session survives closing/reopening and explicit logout clears all tabs',async({browser})=>{
 test.skip(process.env.LENS_EMULATOR!=='1','Local Firebase only')
 test.setTimeout(90000)
 const origin=process.env.LENS_TEST_URL||'http://localhost:8000/'
 const email='persistent-'+Date.now()+'@example.test'
 const context=await browser.newContext({viewport:{width:390,height:844}})
 let reopened
 try{
  const page=await context.newPage()
  await page.goto(origin+'#/signup')
  await page.locator('#email').fill(email)
  await page.locator('#password').fill('test-only-987')
  await page.locator('#repeat').fill('test-only-987')
  await page.getByRole('button',{name:'Create account',exact:true}).click()
  await expect(page).toHaveURL(/#\/home/,{timeout:20000})
  await page.goto(origin+'#/settings/account')
  await expect(page.locator('.pref-account-card')).toContainText(email,{timeout:20000})
  await page.reload()
  await expect(page.locator('.pref-account-card')).toContainText(email,{timeout:20000})

  // Reproduce the previous version's session-only persistence with a
  // disposable emulator login. The next startup must promote it to LOCAL.
  await page.evaluate(()=>{
   const key=Object.keys(localStorage).find(k=>k.startsWith('firebase:authUser:'))
   if(!key)throw Error('Expected a durable Firebase session')
   sessionStorage.setItem(key,localStorage.getItem(key))
   localStorage.removeItem(key)
   location.reload()
  })
  await expect(page.locator('.pref-account-card')).toContainText(email,{timeout:20000})
  await expect.poll(()=>page.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('firebase:authUser:')))).toBe(true)
  const durableState=await context.storageState({indexedDB:true})
  await context.close()

  // A fresh browser context imports only persistent storage, not sessionStorage.
  reopened=await browser.newContext({viewport:{width:390,height:844},storageState:durableState})
  const first=await reopened.newPage()
  await first.goto(origin+'#/settings/account')
  await expect(first.locator('.pref-account-card')).toContainText(email,{timeout:20000})
  const second=await reopened.newPage()
  await second.goto(origin+'#/settings/account')
  await expect(second.locator('.pref-account-card')).toContainText(email,{timeout:20000})
  first.on('dialog',d=>d.accept())
  await first.getByRole('button',{name:'Sign out',exact:true}).click()
  await expect(first).toHaveURL(/welcome/)
  await expect(second.locator('.pref-account-card')).toContainText('Guest learner',{timeout:20000})
  await second.reload()
  await expect(second.locator('.pref-account-card')).toContainText('Guest learner',{timeout:20000})
 }finally{
  await context.close().catch(()=>{})
  await reopened?.close()
 }
})
