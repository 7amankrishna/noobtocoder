const { test, expect } = require('@playwright/test')

test('browser lab, loop, function and graph', async ({ page: p }) => {
  const errors = []
  p.on('pageerror', e => errors.push(e.message))
  await p.setViewportSize({ width: 1440, height: 900 })
  await p.goto('http://localhost:8000/#/syntax/python')
  await p.locator('.tryLoop').click()
  await expect(p.locator('.cells .touched')).toContainText('4', { timeout: 15000 })
  await expect(p.locator('[data-variable=total] .bigValue')).toHaveText('6')
  await expect(p.locator('[data-testid=output]')).toHaveText('')
  const rail = p.locator('[aria-label="Execution timeline"]')
  await rail.press('End')
  await expect(p.locator('[data-testid=output]')).toHaveText('20')

  await p.keyboard.press('Control+k')
  await p.locator('.cl-command-input-row input').fill('Function Explorer')
  await p.keyboard.press('Enter')
  await p.getByRole('button', { name: 'Run locally' }).click()
  await expect(p.locator('.cl-runner-output pre')).toHaveText('12', { timeout: 12000 })

  await p.getByLabel('Code Lab tool').selectOption('algorithms')
  await expect(p.locator('.weighted')).toBeVisible({ timeout: 12000 })
  expect(errors).toEqual([])
})
