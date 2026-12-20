const {test,expect}=require('@playwright/test')
const url=process.env.LENS_TEST_URL||'http://localhost:8000/'
for(const width of [390,1366])test('current student learning workflow '+width,async({page})=>{
 await page.setViewportSize({width,height:844})
 await page.goto(url+'#/learn/python/0')
 await expect(page.getByRole('button',{name:'Mark complete',exact:true})).toBeVisible()
 await page.getByRole('button',{name:'Mark complete',exact:true}).click()
 await page.goto(url+'#/home')
 await expect(page.locator('.home-learning-panel')).toContainText('1 / 26 completed')
 await page.reload()
 await expect(page.locator('.home-learning-panel')).toContainText('1 / 26 completed')
 await page.getByRole('button',{name:'Continue lesson',exact:true}).click()
 await expect(page).toHaveURL(/learn\/python\//)
})
