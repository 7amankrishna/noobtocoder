const {test,expect}=require('@playwright/test')
const url=process.env.LENS_TEST_URL||'http://localhost:8000/'
for(const width of [1366,390])test('language paths '+width,async({page})=>{
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.setViewportSize({width,height:840})
 await page.goto(url)
 const launch=()=>page.getByRole('button',{name:/My learning/i}).first().click()
 await launch()
 const choose=page.getByLabel('Roadmap language')
 const search=page.getByLabel('Search roadmap')
 for(const [l,word] of [['java','Overload a fare'],['c','Dispatch a callback'],['cpp','Transfer ownership'],['python','Stream sensor']]){
  await choose.selectOption(l)
  await expect(page.locator('.units details')).toHaveCount(7)
  await expect(page.locator('.units button')).toHaveCount(42)
  await search.fill(word)
  await expect(page.locator('#labCard h2')).toContainText(word)
  await page.locator('#labCard').getByText('Mark complete').click()
  await expect(page.locator('.road')).toContainText('1 / 42 complete')
 }
 await page.locator('#labCard').getByText('Try in Syntax in Action').click()
 await expect(page.locator('.cm-content')).toContainText('def pairs')
 await page.reload()
 await launch()
 await expect(page.locator('.road')).toContainText('1 / 42 complete')
 expect(await page.locator('#studio').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBeTruthy()
 expect(errors).toEqual([])
})
test('helper files run in browser and persist',async({page})=>{
 test.setTimeout(130000)
 await page.goto(url)
 const source=page.locator('.cm-content')
 async function fill(s){await source.click();await page.keyboard.press('Control+a');await page.keyboard.insertText(s)}
 for(const [l,entry,helper] of [['python','from helper import answer\nprint(answer())','def answer(): return 42'],['c','#include <stdio.h>\n#include "helper.h"\nint main(void){printf("%d",answer());}','static int answer(void){return 42;}'],['cpp','#include <iostream>\n#include "helper.hpp"\nint main(){std::cout<<answer();}','inline int answer(){return 42;}']]){
  await page.getByLabel('Language',{exact:true}).selectOption(l)
  await fill(entry)
  page.once('dialog',d=>d.accept(d.defaultValue()))
  await page.getByLabel('Add helper file').click()
  await fill(helper)
  await page.reload()
  await expect(page.getByLabel('Project file')).toBeVisible()
  await page.getByRole('button',{name:'Run',exact:true}).click()
  await expect.poll(async()=>await page.getByTestId('output').textContent()||await page.locator('.problem').first().textContent({timeout:100}).catch(()=>''),{timeout:40000}).toMatch(/^42\s*$/)
 }
})