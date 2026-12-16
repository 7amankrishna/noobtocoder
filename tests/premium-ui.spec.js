const {test,expect}=require('@playwright/test')
const url='http://localhost:8000/'
for(const width of [360,390,768,1024,1440,1920]){
 test('premium shell '+width,async({page})=>{
  await page.setViewportSize({width,height:844})
  await page.goto(url)
  const navigation=page.getByRole('navigation',{name:'Main navigation'})
  await expect(navigation.getByRole('button',{name:'Classes',exact:true})).toBeVisible()
  await expect(navigation.getByRole('button',{name:'Learn Programming',exact:true})).toBeVisible()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy()
  await page.getByRole('button',{name:'Toggle theme'}).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme','night')
  await page.getByRole('button',{name:'Toggle theme'}).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme','day')
  await navigation.getByRole('button',{name:'Classes',exact:true}).click()
  await expect(page.locator('#studio')).toBeVisible()
  await expect(page.locator('#modern .classroom')).toBeVisible()
  expect(await page.locator('#studio').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBeTruthy()
  await page.locator('#exitStudio').click()
  await expect(page.locator('#studio')).not.toBeVisible()
 })
}
