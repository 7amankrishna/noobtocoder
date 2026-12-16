// Explicitly selected repository fixtures only. Fresh loopback API required.
const {chromium,expect}=require('@playwright/test')
const samples=require('./v3_fixtures.json')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage()
  page.on('dialog',async d=>{
   if(d.type()==='confirm'&&d.message().includes('http://localhost:8080'))await d.accept()
   else await d.dismiss()
  })
  await page.goto('http://localhost:8000/')
  for(const idx of [4,0,5,7]){
   const [language,title,source,stdin,want]=samples[idx]
   await page.getByLabel('Language',{exact:true}).selectOption(language)
   await page.locator('.cm-content').click()
   await page.keyboard.press('Control+a')
   await page.keyboard.insertText(source)
   const input=page.getByLabel('Standard input')
   if(!await input.isVisible())await page.locator('.sourceFoot button').click()
   await input.fill(stdin)
   for(const name of ['Run','Visualize']){
    const response=page.waitForResponse(r=>r.request().method()==='POST'&&r.url().endsWith(name==='Run'?'/run':'/trace'))
    await page.getByRole('button',{name,exact:true}).click()
    const r=await response
    expect(r.status()).toBe(200)
    if(name==='Visualize'){
     const slider=page.getByLabel('Execution timeline')
     await expect(slider).toHaveAttribute('max',/^[1-9]/)
     await slider.press('End')
    }
    await expect.poll(()=>page.getByTestId('output').textContent()).toBe(want)
    console.log('VERIFIED',language,name,title)
   }
  }
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
