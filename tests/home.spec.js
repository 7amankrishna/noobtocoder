const { test, expect } = require('@playwright/test')
const url = process.env.LENS_TEST_URL || 'http://localhost:8000/'

for (const width of [360, 390, 768, 1024, 1440]) {
  test('Home is adaptive and fits at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.addInitScript(() => {
      localStorage.setItem('lens:started', '1')
      localStorage.setItem('lens:v2-lang', 'c')
    })
    await page.goto(url + '#/home')
    await expect(page.getByRole('region', { name: 'Start learning' })).toBeVisible()
    await expect(page.getByRole('region', { name: 'Your learning' })).toHaveCount(0)
    await expect(page.getByRole('region', { name: 'Recent work' })).toHaveCount(0)
    await expect(page.getByRole('progressbar')).toHaveCount(0)
    await expect(page.getByText('Up next in', { exact: false })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Log in to join a class' })).toBeVisible()
    await page.getByRole('button', { name: 'Start guided lesson' }).click()
    await expect(page).toHaveURL(/learn\/c\/0/)
    await expect(page.getByRole('button', { name: 'Mark complete' })).toBeVisible()
    await page.goto(url + '#/home')
    await expect(page.getByRole('region', { name: 'Your learning' })).toBeVisible()
    await expect(page.locator('.home-track')).toHaveCount(1)
    await expect(page.getByRole('progressbar')).toHaveCount(1)
    await expect(page.getByRole('button', { name: 'Continue lesson' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    expect(errors).toEqual([])
  })
}

test('Resume an actual visited lesson, hide unused languages and sort recent projects', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('lens:started', '1')
    localStorage.setItem('lens:v2-lang', 'python')
    localStorage.setItem('lens:resume:c', '17')
    localStorage.setItem('lens:resume:cpp', '999')
    localStorage.setItem('lens:learning-v2', JSON.stringify({ goal:'Foundations', rooms:[], mastery:['master:c:0'], completed:[], solved:[], attempts:{}, projects:[
      {name:'Older.c',language:'c',source:'int main(){}',input:'',time:1000},
      {name:'Newest.c',language:'c',source:'int main(){}',input:'',time:2000}
    ] }))
  })
  await page.goto(url + '#/home')
  await expect(page.locator('.home-track')).toHaveCount(1)
  await expect(page.locator('.home-track')).toContainText('String length & indexing')
  await expect(page.getByRole('region', { name: 'Recent work' }).locator('button.home-simple-row').first()).toContainText('Newest.c')
  await page.getByRole('button', { name: 'Continue lesson' }).click()
  await expect(page).toHaveURL(/learn\/c\/17/)
})

test('teacher Home skips beginner learning and exposes classroom tools', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('lens:role', 'teacher'))
  await page.goto(url + '#/home')
  await expect(page.getByRole('heading', { name: 'Teaching desk.' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Teaching tools' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Start learning' })).toHaveCount(0)
  await page.getByRole('button', { name: /Manage classrooms/ }).click()
  await expect(page).toHaveURL(/classroom/)
})
