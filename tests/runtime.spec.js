const {test,expect}=require('@playwright/test')
const samples=require('./v3_fixtures.json')
const url=process.env.LENS_TEST_URL||'http://localhost:8000/'
async function fill(page,source){
 await page.locator('.cm-content').click()
 await page.keyboard.press('Control+a')
 await page.keyboard.insertText(source)
}
test('real runtime suite',async({page})=>{
 test.setTimeout(160000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(url)
 await page.getByLabel('Workspace options').click()
 await expect(page.getByLabel('Mode')).toHaveValue('teacher')
 await page.getByLabel('Workspace options').click()
 for(const [language,title,source,stdin,want] of samples){
  if(language==='java')continue
  await page.getByLabel('Language',{exact:true}).selectOption(language)
  await fill(page,source)
  const input=page.locator('#standard-input')
  if(stdin || await input.isVisible())await input.fill(stdin)
  await page.getByRole('button',{name:'Run',exact:true}).click()
  await expect.poll(async()=>await page.getByTestId('output').textContent()||await page.locator('.problem').textContent({timeout:200}).catch(()=>''),{timeout:40000}).toBe(want)
  console.log('RUNTIME VERIFIED',title)
  if(title==='heapq Dijkstra'||language==='c'||language==='cpp'){
   await page.getByRole('button',{name:'Visualize',exact:true}).click()
   await expect(page.getByLabel('Execution timeline')).not.toHaveAttribute('max','0',{timeout:30000})
   await page.getByLabel('Execution timeline').focus()
   await page.keyboard.press('End')
   await expect.poll(()=>page.getByTestId('output').textContent()).toBe(want)
   if(language==='python'){
    await page.getByLabel('More controls').click()
    await page.getByLabel('Previous iteration',{exact:true}).click()
    await expect(page.locator('[data-variable=dist]')).toBeVisible()
   }else await expect(page.locator('.traceNote').first()).toContainText('Partial trace')
  }
 }
 expect(errors).toEqual([])
})
test('real diagnostics and serverless Java',async({page})=>{
 await page.goto(url)
 await fill(page,'print("before")\nprint(1/0)')
 await page.getByRole('button',{name:'Run',exact:true}).click()
 await expect(page.locator('.problem')).toContainText('ZeroDivisionError',{timeout:30000})
 await expect(page.getByTestId('output')).toHaveText('before')
 await page.getByLabel('Language',{exact:true}).selectOption('java')
 await fill(page,samples[3][2])
 await page.getByRole('button',{name:'Run',exact:true}).click()
 await expect(page.getByTestId('output')).toHaveText('[10, 20]',{timeout:45000})
})

test('edited Dijkstra graph and Python types',async({page})=>{
 test.setTimeout(60000)
 await page.goto(url+'#/syntax/python')
 await page.getByLabel('Examples',{exact:true}).selectOption('98')
 await expect(page.locator('.cm-content')).toContainText('import heapq')
 await fill(page,samples[0][2].replaceAll("'D', 5","'D', 1"))
 await page.getByRole('button',{name:'Visualize',exact:true}).click()
 const timeline=page.getByLabel('Execution timeline')
 await expect(timeline).toHaveAttribute('max',/^[1-9]/,{timeout:40000})
 await timeline.press('End')
 await expect(page.getByTestId('output')).toHaveText("{'A': 0, 'B': 3, 'C': 2, 'D': 4}")
 await page.getByLabel('More controls').click()
 await page.getByLabel('Previous iteration',{exact:true}).click()
 await expect(page.locator('[data-variable=dist] small').first()).toHaveText('dict')
})

