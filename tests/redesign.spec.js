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
      await expect(page.locator('.cl-sidebar-nav .cl-nav-item')).toHaveCount(7)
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
  await expect(page.locator('.home-welcome')).toBeVisible()
  await page.screenshot({ path: path.join(shotDir, 'home-light-1440.png') })

  await page.goto(url + '#/lab/syntax')
  await page.getByLabel('Workspace options').click()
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

test('auth pages reachable from topbar, settings, and mobile more', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('lens:started', '1'))
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(url)

  await page.locator('.cl-topbar-auth').getByRole('link', { name: 'Log in' }).click()
  await expect(page.locator('.access h1')).toHaveText('Welcome back.')

  await page.getByRole('link', { name: 'Forgot password?' }).click()
  await expect(page.locator('.access h1')).toHaveText('Reset your password.')

  await page.getByRole('link', { name: 'Back to login' }).click()
  await page.getByRole('link', { name: 'Sign up' }).click()
  await expect(page.locator('.access h1')).toHaveText('Create your account.')

  await page.getByRole('link', { name: 'Back to workspace' }).click()
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('navigation', {name:'Settings categories'}).getByRole('button', {name:'Account'}).click()
  await page.getByRole('button', { name: 'Log in', exact: true }).click()
  await expect(page.locator('.access h1')).toHaveText('Welcome back.')

  // Mobile reachability
  await page.setViewportSize({ width: 360, height: 844 })
  await page.goto(url)
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
  expect(fits).toBe(true)
  await page.locator('.cl-topbar-auth').getByRole('link', { name: 'Sign up' }).click()
  await expect(page.locator('.access h1')).toHaveText('Create your account.')
})

test('20 program limit and overwrite support in Code Lab & My Work', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('lens:started', '1')
    const projects = Array.from({ length: 20 }, (_, i) => ({
      name: `Program ${i + 1}`,
      language: 'python',
      source: `print(${i + 1})`,
      input: '',
      time: Date.now()
    }))
    localStorage.setItem('lens:learning-v2', JSON.stringify({
      goal: 'Foundations',
      rooms: [],
      mastery: [],
      completed: [],
      solved: [],
      attempts: {},
      projects
    }))
  })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(url + '#/work')
  await expect(page.locator('.cl-work-page')).toContainText('20 / 20 programs')

  await page.goto(url + '#/lab/syntax')
  await page.getByLabel('Workspace options').click()
  await page.getByLabel('Save copy', { exact: true }).click()
  await expect(page.getByRole('dialog')).toContainText('20 / 20 programs used')
  await page.getByRole('button', { name: 'Save program', exact: true }).click()
  await expect(page.getByRole('dialog')).toContainText('20-program cloud sync limit reached')

  await page.locator('#save-overwrite-select').selectOption('0')
  await page.getByRole('button', { name: 'Save program', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})
