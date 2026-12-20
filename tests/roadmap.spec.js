const { test, expect } = require('@playwright/test')
const url = process.env.LENS_TEST_URL || 'http://localhost:8000/'

for (const width of [1366, 390]) {
  test('language paths ' + width, async ({ page }) => {
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.setViewportSize({ width, height: 840 })
    await page.goto(url + '#/learn')
    const search = page.getByLabel('Search curriculum')
    for (const [l, label, word] of [
      ['java', 'Java', 'Overload a fare'],
      ['c', 'C', 'Dispatch a callback'],
      ['cpp', 'C++', 'Transfer ownership'],
      ['python', 'Python', 'Stream sensor']
    ]) {
      await page.getByRole('tab', { name: label, exact: true }).click()
      await expect(page.locator('.cl-stage-group')).toHaveCount(7)
      await expect(page.locator('.cl-stage-items button')).toHaveCount(49)
      await search.fill(word)
      await expect(page.locator('.cl-curriculum-preview h2')).toContainText(word)
      await page.locator('.cl-curriculum-preview').getByText('Mark complete').click()
      await expect(page.locator('.cl-learn-progress-meta')).toContainText('1 / 49 programs completed')
      await search.fill('')
    }
    await page.locator('.cl-curriculum-preview').getByText('Open in Code Lab').click()
    await expect(page.locator('.cm-content')).toContainText('def pairs')
    await page.goto(url + '#/learn/python')
    await expect(page.locator('.cl-learn-progress-meta')).toContainText('1 / 49 programs completed')
    expect(errors).toEqual([])
  })
}

test('helper files run in browser and persist', async ({ page }) => {
  test.setTimeout(130000)
  await page.setViewportSize({ width: 1366, height: 850 })
  await page.goto(url + '#/syntax/python')
  const source = page.locator('.cm-content')
  async function fill(s) {
    await source.click()
    await page.keyboard.press('Control+a')
    await page.keyboard.insertText(s)
  }
  for (const [l, entry, helper] of [
    ['python', 'from helper import answer\nprint(answer())', 'def answer(): return 42'],
    ['c', '#include <stdio.h>\n#include "helper.h"\nint main(void){printf("%d",answer());}', 'static int answer(void){return 42;}'],
    ['cpp', '#include <iostream>\n#include "helper.hpp"\nint main(){std::cout<<answer();}', 'inline int answer(){return 42;}']
  ]) {
    await page.getByLabel('Language', { exact: true }).selectOption(l)
    await fill(entry)
    await page.getByLabel('Add helper file').click()
    await page.getByRole('button', { name: 'Create file' }).click()
    await fill(helper)
    await page.reload()
    await expect(page.getByLabel('Project file')).toBeVisible()
    await page.getByRole('button', { name: 'Run', exact: true }).click()
    await expect
      .poll(async () => (await page.getByTestId('output').textContent()) || (await page.locator('.problem').first().textContent({ timeout: 100 }).catch(() => '')), {
        timeout: 40000
      })
      .toMatch(/^42\s*$/)
  }
})

test('functions verify changed code and award progress', async ({ page }) => {
  test.setTimeout(80000)
  await page.setViewportSize({ width: 1366, height: 850 })
  await page.goto(url + '#/practice')
  await page.getByLabel('Search challenges').fill('Round up delivery')
  await page.locator('.cl-practice-row').first().click()
  const code = page.locator('#practice-code-box .cm-content')
  const run = page.getByRole('button', { name: 'Run Tests', exact: true })
  await code.fill('print(1)')
  await run.click()
  await expect(page.locator('.cl-test-results')).toContainText('Expected', { timeout: 40000 })
  page.once('dialog', dialog => dialog.accept())
  await page.getByRole('button', { name: 'Reset', exact: true }).click()
  await run.click()
  await expect(page.locator('.cl-test-results')).toContainText('Passed', { timeout: 35000 })
  await expect(page.locator('.cl-practice-status')).toContainText('All test cases passed')
})
