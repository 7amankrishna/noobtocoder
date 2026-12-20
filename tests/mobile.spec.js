const { test, expect } = require('@playwright/test')
const url = process.env.LENS_TEST_URL || 'http://localhost:8000/'

for (const width of [360, 390]) {
  test('student journey ' + width, async ({ page }) => {
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.setViewportSize({ width, height: 844 })
    const click = name => page.getByRole('button', { name, exact: true }).click()
    const fits = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()

    await page.goto(url)
    await expect(page.locator('.cl-welcome-page')).toBeVisible()
    await click('Get started')
    await click('C++')
    await click('Continue to workspace')
    await expect(page.locator('.home-welcome')).toContainText('C++')
    await fits()

    // Mobile nav has 5 destinations
    await expect(page.locator('.cl-mobile-nav-item')).toHaveCount(5)

    await click('Start guided lesson')
    await expect(page).toHaveURL(/learn\/cpp\/0/)
    await click('Mark complete')
    await click('Home')
    await expect(page.locator('.home-learning-panel')).toContainText('1 / 26 completed')

    await click('More')
    await page.getByRole('button', { name: /Settings & Profile/i }).click()
    await page.getByRole('navigation', {name:'Settings categories'}).getByRole('button', {name:'Account'}).click()
    await click('Python')
    await page.getByLabel('Toggle theme').click()

    await click('Lab')
    await expect(page).toHaveURL(/lab/)
    await fits()

    await click('More')
    await page.getByRole('button', { name: /Classroom/i }).click()
    await expect(page.locator('.cl-classroom-page')).toBeVisible()
    await fits()

    await click('Home')
    await page.reload()
    await expect(page.locator('.home-learning-panel')).toContainText('C++')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'night')
    expect(errors).toEqual([])
  })
}

test('onboarding math, teacher workspace and projects', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const click = name => page.getByRole('button', { name, exact: true }).click()
  await page.goto(url + '#/welcome')
  await click('Change the amount added')
  await expect(page.locator('.cl-formula-bar .is-output')).toHaveText('12')
  await click('Get started')
  await click('Teacher')
  await click('Continue to workspace')
  await expect(page.locator('.cl-greeting h1')).toHaveText('Teaching desk.')

  await click('Lab')
  await click('More')
  await page.getByRole('button', { name: /My Work/i }).click()
  await click('Save current draft')
  await page.locator('#work-new-name').fill('Totals')
  await click('Save copy')

  const search = page.getByLabel('Search saved programs')
  await search.fill('missing')
  await expect(page.locator('.cl-work-item')).toHaveCount(0)
  await search.fill('Totals')
  await expect(page.locator('.cl-work-item')).toHaveCount(1)
  await click('Open')
  await expect(page.locator('.cm-content')).toContainText('total')
})
