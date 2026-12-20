const { test, expect } = require('@playwright/test')
const url = process.env.LENS_TEST_URL || 'http://localhost:8000/'

const profile = {
  xp: 50, dailyGoal: 50, dailyXp: 10, dailyDay: '', streak: 1, activeDays: 1, lastActiveDay: '',
  achievements: { 'first-steps': 1735689600000 },
  counters: { bugsFixed: 12, codingSolved: 0, programsRun: 0, projects: 0, exercisesDone: 1 },
  voice: { enabled: true, rate: 1, lang: 'en' }, placement: {}, version: 1,
}

test('badge gallery sorts, filters, shows tiers and persists the showcase on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript((profile) => {
    localStorage.setItem('lens:started', '1')
    if (!localStorage.getItem('codelook:v1')) localStorage.setItem('codelook:v1', JSON.stringify({ profile, mastery: {}, mistakes: [], seen: {} }))
  }, profile)
  await page.goto(url + '#/code/progress/python')
  const gallery = page.getByRole('region', { name: 'Achievements', exact: true })
  await expect(gallery.getByText('1 of 11 earned')).toBeVisible()
  const tiles = gallery.locator('.achievement-tile')
  await expect(tiles).toHaveCount(11)
  await expect(tiles.first()).toHaveAttribute('data-achievement', 'first-steps')
  await expect(gallery.locator('.medal-progress')).toHaveCount(2)
  const columns = await gallery.locator('.achievement-grid').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length)
  expect(columns).toBe(3)
  await gallery.getByRole('button', { name: 'In progress', exact: true }).click()
  await expect(tiles).toHaveCount(2)
  await gallery.getByRole('button', { name: /Bug Hunter/ }).click()
  await expect(gallery.getByRole('heading', { name: 'Bug Hunter' })).toBeVisible()
  await expect(gallery.getByRole('list', { name: 'Achievement tiers' }).locator('.is-complete')).toHaveCount(1)
  await gallery.getByRole('button', { name: 'Back to badges' }).click()
  await gallery.getByRole('button', { name: 'Earned', exact: true }).click()
  await expect(tiles).toHaveCount(1)
  await gallery.getByRole('button', { name: /First Steps/ }).click()
  await expect(gallery.getByText(/Unlocked/)).toBeVisible()
  await gallery.getByRole('button', { name: 'Feature on profile' }).click()
  await expect(gallery.getByRole('button', { name: 'Remove from showcase' })).toBeVisible()
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('codelook:v1')).profile.featuredAchievements)).toEqual(['first-steps'])
  await page.goto(url + '#/settings/account')
  await expect(page.locator('.achievement-showcase-grid')).toContainText('First Steps')
  await page.getByRole('button', { name: 'Manage achievement showcase' }).click()
  await expect(gallery).toBeVisible()
})

test('desktop badge gallery changes columns and follows selected theme tokens', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 1000 })
  await page.goto(url + '#/code/progress/python')
  const grid = page.locator('.achievement-grid')
  await expect(grid).toBeVisible()
  expect(await grid.evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBeGreaterThanOrEqual(5)
  const medal = grid.locator('.medal-face').first()
  const before = await medal.evaluate(el => getComputedStyle(el).backgroundColor)
  await page.evaluate(() => { document.documentElement.dataset.theme = 'night'; document.documentElement.dataset.palette = 'graphite' })
  expect(await medal.evaluate(el => getComputedStyle(el).backgroundColor)).not.toBe(before)
  await page.getByRole('button', { name: 'Earned', exact: true }).click()
  await expect(page.getByText('Your earned badges will appear here.')).toBeVisible()
})
