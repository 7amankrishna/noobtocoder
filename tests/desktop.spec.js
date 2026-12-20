const { test, expect } = require('@playwright/test')
const url = process.env.LENS_TEST_URL || 'http://localhost:8000/'

for (const width of [820, 1024, 1280, 1440, 1920]) {
  test('desktop workflow ' + width, async ({ page }) => {
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.setViewportSize({ width, height: width === 1280 ? 720 : width < 1400 ? 768 : width === 1440 ? 900 : 1080 })
    const click = name => page.getByRole('button', { name, exact: true }).click()
    const fits = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)

    await page.goto(url + '#/welcome')
    await click('Get started')
    await click('Continue to workspace')
    await fits()

    // Sidebar has 7 primary destinations
    await expect(page.locator('.cl-sidebar-nav .cl-nav-item')).toHaveCount(7)

    await click('Start guided lesson')
    await expect(page).toHaveURL(/learn\/python\/0/)
    await fits()

    await click('Mark complete')
    await click('Home')
    await expect(page.locator('.home-learning-panel')).toContainText('1 / 26 completed')

    await click('Program Library')
    await expect(page.locator('.cl-curriculum-preview')).toBeVisible()
    await fits()

    await click('Settings')
    await page.getByRole('navigation', {name:'Settings categories'}).getByRole('button', {name:'Account'}).click()
    await click('Teacher')
    await click('Home')
    await expect(page.locator('.cl-greeting h1')).toHaveText('Teaching desk.')

    await click('Classroom')
    await expect(page.locator('.cl-classroom-page')).toBeVisible()
    await fits()

    await click('Code Lab')
    await fits()

    const divider = page.getByRole('separator', { name: 'Resize panes' })
    await divider.press('ArrowRight')
    await expect(divider).toHaveAttribute('aria-valuenow', '47')
    await page.reload()
    await expect(divider).toHaveAttribute('aria-valuenow', '47')

    await page.getByLabel('Workspace options').click()
    await page.getByLabel('Focus mode').click()
    await expect(page.locator('.cl-sidebar')).toBeHidden()
    await page.keyboard.press('Escape')
    await expect(page.locator('.cl-sidebar')).toBeVisible()

    await page.getByLabel('Toggle theme').click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'night')

    // Browser back/forward navigation
    await page.goBack()
    await expect(page).toHaveURL(/classroom/)
    await page.goForward()
    await expect(page).toHaveURL(/lab/)

    expect(errors).toEqual([])
  })
}
