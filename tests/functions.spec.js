const {test,expect}=require('@playwright/test')
test('execute edited arguments across all four toolchains',async({page})=>{
 test.setTimeout(180000)
 await page.goto('http://localhost:8000/#/home')
 await page.getByRole('button',{name:'Function Explorer'}).click()
 const box=page.getByRole('dialog').filter({has:page.getByLabel('Function language')})
 for(const language of ['c','cpp','java','python']){
  await box.getByLabel('Function language').selectOption(language)
  await box.getByRole('textbox',{name:'Integer · x',exact:true}).fill('-37')
  await box.getByRole('button',{name:'Run locally'}).click()
  await expect(box.locator('pre[aria-live="polite"]')).toHaveText('37',{timeout:45000})
  console.log(language,'passed')
 }
})
