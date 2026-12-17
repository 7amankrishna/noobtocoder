const { test, expect } = require('@playwright/test')
const path = require('node:path')
const url = process.env.LENS_TEST_URL || 'http://localhost:8000/'

const ROUTES = ['/', '#/learn', '#/learn/python/0', '#/lab', '#/practice', '#/work', '#/classroom', '#/settings']

for (const width of [390, 768, 1024, 1440, 1920]) {
  test('responsive routes and zero overflow at ' + width + 'px', async ({ page }) => {
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.addInitScript(() => localStorage.setItem('lens:started', '1'))
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 })

    for (const r of ROUTES) {
      await page.goto(url + r)
      await expect(page.locator('main')).toBeVisible()
      const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
      expect(fits, `Horizontal overflow on ${r} at ${width}px`).toBe(true)
    }

    if (width >= 1024) {
      await page.goto(url)
      await expect(page.locator('.cl-sidebar-nav .cl-nav-item')).toHaveCount(6)
      await expect(page.locator('#studio')).toHaveCount(0)
    } else if (width === 390) {
      await page.goto(url)
      await expect(page.locator('.cl-mobile-nav-item')).toHaveCount(5)
    }

    expect(errors).toEqual([])
  })
}

test('contextual tutor, dark theme & visual capture', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('lens:started', '1')
    localStorage.setItem('lens:v3-mode', 'teacher')
  })
  const shotDir = 'C:/Users/VIRAJ/.gemini/antigravity/brain/5e0edbb1-70bf-480e-91ae-b2a5be1b2aaa/scratch'
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(url)
  await expect(page.locator('.cl-continue-hero')).toBeVisible()
  await page.screenshot({ path: path.join(shotDir, 'home-light-1440.png') })

  await page.goto(url + '#/lab/syntax')
  await page.getByRole('button', { name: 'Tutor', exact: true }).click()
  await expect(page.locator('.cl-tutor-panel')).toBeVisible()
  await page.getByRole('button', { name: 'Visualize', exact: true }).click()
  await expect(page.locator('.cl-tutor-panel')).toContainText('Step 1')
  await page.screenshot({ path: path.join(shotDir, 'lab-tutor-light-1440.png') })

  await page.getByRole('tab', { name: 'Notes' }).click()
  await page.getByLabel('Personal study notes').fill('Loop accumulator test note')

  await page.getByLabel('Toggle theme').click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'night')
  await page.goto(url)
  await page.screenshot({ path: path.join(shotDir, 'home-dark-1440.png') })

  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(url)
  await page.screenshot({ path: path.join(shotDir, 'home-dark-390.png') })
})
