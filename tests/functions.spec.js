const {test,expect}=require('@playwright/test')
test('execute edited arguments across all four toolchains',async({page})=>{
 test.setTimeout(180000)
 await page.goto('http://localhost:8000/#/home')
 await page.getByRole('button',{name:'Function Explorer'}).click()
 const box=page.locator('.functions')
 for(const language of ['c','cpp','java','python']){
  await box.locator('select').selectOption(language)
  await box.locator('article input').fill('-37')
  await box.getByRole('button',{name:'Run locally'}).click()
  await expect(box.locator('pre').last()).toHaveText('37',{timeout:45000})
  console.log(language,'passed')
 }
})
