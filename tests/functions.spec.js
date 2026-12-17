const { test, expect } = require('@playwright/test')

test('execute edited arguments across all four toolchains', async ({ page }) => {
  test.setTimeout(180000)
  await page.setViewportSize({ width: 1366, height: 850 })
  await page.goto('http://localhost:8000/#/lab/functions')
  for (const language of ['c', 'cpp', 'java', 'python']) {
    await page.getByLabel('Function language').selectOption(language)
    await page.getByRole('textbox', { name: 'Integer · x', exact: true }).fill('-37')
    await page.getByRole('button', { name: 'Run locally' }).click()
    await expect(page.locator('.cl-runner-output pre[aria-live="polite"]')).toHaveText('37', { timeout: 45000 })
    console.log(language, 'passed')
  }
})
