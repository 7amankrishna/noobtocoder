const { test, expect } = require('@playwright/test')

test.beforeEach(async ({ page }, info) => {
  if (!info.title.startsWith('native line')) {
    await page.addInitScript(() => localStorage.setItem('lens:v3-mode', 'teacher'))
  }
})

const url = 'http://localhost:8000/'

async function fill(page, source) {
  const cm = page.locator('.cm-content')
  await cm.click()
  await page.keyboard.press('Control+a')
  await page.keyboard.insertText(source)
}

for (const width of [1366, 390]) {
  test('V2 trace ' + width, async ({ page }) => {
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.setViewportSize({ width, height: width === 390 ? 844 : 850 })
    await page.goto(url + '#/syntax/python')
    await expect(page.locator('.cm-content')).toBeAttached()
    if (width === 390) await page.getByRole('tab', { name: 'Visualize', exact: true }).click()
    await expect(page.locator('[data-testid=output]')).toHaveText('1\n3\n')
    await page.waitForTimeout(400)
    if (width === 1366) {
      const y = await page.evaluate(() => [
        document.querySelector('.cm-line.executing').getBoundingClientRect().top,
        [...document.querySelectorAll('.cm-lineNumbers .cm-gutterElement')].find(el => el.textContent === '5').getBoundingClientRect().top
      ])
      expect(Math.abs(y[0] - y[1])).toBeLessThan(3)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
    if (width === 390) await page.getByRole('tab', { name: 'Code', exact: true }).click()
    await fill(page, 'for i in range(1, 6):\n    print(i)')
    if (width === 390) await page.getByRole('tab', { name: 'Visualize', exact: true }).click()
    await page.getByLabel('Speed', { exact: true }).selectOption('16')
    if (width === 390) await page.getByRole('tab', { name: 'Code', exact: true }).click()
    await page.getByRole('button', { name: 'Visualize', exact: true }).click()
    const output = page.getByTestId('output')
    await expect(output).toHaveText('1\n2\n3\n4\n5\n')
    await page.getByLabel('More controls').click()
    await page.getByLabel('Previous iteration', { exact: true }).click()
    await expect(output).toHaveText('1\n2\n3\n4\n')
    await page.locator('[data-origin]').nth(1).click()
    expect(await output.textContent()).toBe('1\n2\n')
    await page.locator('[data-variable=i]').click()
    await expect(page.locator('.changes button')).toHaveCount(5)
    await page.getByLabel('Close history').click()
    if (width === 1366) {
      await page.getByRole('button', { name: 'Program Library', exact: true }).click()
      await expect(page.locator('#learn-goal-select')).toBeVisible()
    }
    expect(errors).toEqual([])
  })
}

test('course transfer and runtime error', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 850 })
  await page.goto(url + '#/learn/python/1')
  await page.locator('#guess').fill('30')
  await page.getByText('Check & watch').click()
  await expect(page.locator('.cl-predict-status')).toContainText('Correct')
  await page.getByText('Try in Code Lab').click()
  await expect(page.locator('.cm-content')).toContainText('a = 10')
  await fill(page, 'a = 10\nb = 0\nprint(a / b)')
  await page.getByRole('button', { name: 'Visualize', exact: true }).click()
  await expect(page.locator('.problem')).toContainText('divide by zero')
  await expect(page.locator('.cm-line.fault')).toContainText('print')
  await expect(page.locator('.slot')).toHaveCount(2)
})

test('breakpoints, replay and cancellation', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 850 })
  await page.goto(url + '#/syntax/python')
  await expect(page.locator('.cm-line.executing')).toBeVisible()
  await page.locator('.cm-lineNumbers .cm-gutterElement').filter({ hasText: /^4$/ }).click()
  await page.getByLabel('Speed', { exact: true }).selectOption('16')
  await page.getByRole('button', { name: 'Visualize', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible()
  await expect(page.locator('.cm-line.executing')).toHaveText(/total = total/)
  await page.getByLabel('More controls').click()
  await page.getByText('Run to breakpoint').click()
  await expect(page.getByTestId('output')).toHaveText('1\n')
  await page.getByLabel('More controls').click()
  await page.getByLabel('Restart').click()
  expect(await page.getByTestId('output').textContent()).toBe('')
  await fill(page, 'for i in range(1, 4):\n    for j in range(i):\n        print("*", end="")\n    print()')
  await page.getByRole('button', { name: 'Run', exact: true }).click()
  await expect(page.getByTestId('output')).toHaveText('*\n**\n***\n')
})

test('measure replay, accessible controls and color themes', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 850 })
  await page.goto(url + '#/syntax/python')
  await expect(page.locator('.cm-line.executing')).toBeVisible()
  await page.getByLabel('Toggle theme').click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'night')
  await fill(page, 'for i in range(300):\n    print(i)')
  await page.getByRole('button', { name: 'Visualize', exact: true }).click()
  await expect(page.locator('.rail')).toContainText('120')
  await page.getByRole('button', { name: 'Pause', exact: true }).click()
  const perf = await page.evaluate(async () => {
    const bar = document.querySelector('[aria-label="Execution timeline"]')
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
    const frames = []
    for (let i = 0; i < 30; i++) {
      const start = performance.now()
      set.call(bar, Math.floor((i * bar.max) / 30))
      bar.dispatchEvent(new Event('input', { bubbles: true }))
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
      frames.push(performance.now() - start)
    }
    return [bar.max, frames.sort((a, b) => a - b)[15], frames[28]]
  })
  console.log('REPLAY_MEASUREMENTS', JSON.stringify(perf))
  await page.getByLabel('Workspace options').click()
  await page.getByLabel('Focus mode').click()
  await expect(page.locator('.cl-sidebar')).toBeHidden()
  await page.keyboard.press('Escape')
  await expect(page.locator('.cl-sidebar')).toBeVisible()
})

test('native line observations and invalid response handling', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 850 })
  await page.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript', body: "window.TRACE_API='http://localhost:8000'" }))
  const lines = [
    [1, [['main', {}]], '', 'line', 'Before assignment'],
    [2, [['main', { x: 9 }]], '', 'line', 'Before print'],
    [2, [], '9\n', 'end', 'Program finished']
  ]
  let invalid = false
  await page.route('**/trace', r =>
    r.fulfill({ json: { output: invalid ? '[2,{},null,null,null]' : lines.map(x => JSON.stringify(x)).join('\n'), error: '' } })
  )
  await page.goto(url + '#/syntax/python')
  page.on('dialog', d => d.accept())
  await page.getByLabel('Speed', { exact: true }).selectOption('16')
  await page.getByRole('button', { name: 'Visualize', exact: true }).click()
  await expect(page.getByTestId('output')).toHaveText('9')
  await expect(page.locator('[data-variable=x]')).toBeVisible()
  invalid = true
  await page.getByRole('button', { name: 'Visualize', exact: true }).click()
  await expect(page.locator('.problem')).toContainText('Invalid')
})

test('BFS links, comparison and a saved draft in V2', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 850 })
  await page.goto(url + '#/syntax/python')
  await page.getByLabel('Examples', { exact: true }).selectOption('22')
  await page.getByLabel('Speed', { exact: true }).selectOption('16')
  await page.getByRole('button', { name: 'Visualize', exact: true }).click()
  await expect(page.locator('svg.graph')).toBeVisible()
  await page.getByLabel('Execution timeline').focus()
  await page.keyboard.press('End')
  await expect(page.getByTestId('output')).toHaveText('0\n1\n2\n3\n')
  await page.getByLabel('Workspace options').click()
  await page.getByLabel('Save copy', { exact: true }).click()
  await page.getByRole('button', { name: 'Save program', exact: true }).click()
  await page.getByLabel('Code Lab tool').selectOption('compare')
  await page.getByRole('tab', { name: /Diff with Editor/i }).click()
  await page.getByLabel('Baseline source').selectOption('0')
  await expect(page.locator('.cl-diff-stats')).toContainText('+0 added · −0 removed')
})

test('compare all languages and preserve language mastery', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 850 })
  await page.goto(url + '#/learn/python/5')
  await page.getByText('Mark complete', { exact: true }).click()
  await expect(page.getByText('✓ Completed', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Compare languages', exact: true }).click()
  await expect(page.locator('.cl-compare-out pre.answer')).toHaveText(['24', '24', '24', '24'])
  await page.getByRole('button', { name: 'Open Java' }).click()
  await expect(page.getByText('Mark complete', { exact: true })).toBeVisible()
  await page.getByLabel('Language', { exact: true }).selectOption('python')
  await expect(page.getByText('✓ Completed', { exact: true })).toBeVisible()
})

test('grid follows a custom nested pattern with whitespace and newline', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 850 })
  await page.goto(url + '#/syntax/python')
  await fill(page, 'for i in range(1, 4):\n    for j in range(i):\n        print("*", end="")\n    print()')
  await page.getByLabel('Pattern grid').click()
  await page.getByRole('button', { name: 'Visualize', exact: true }).click()
  await expect(page.locator('.rail')).not.toContainText('/ 0')
  await page.getByLabel('Execution timeline').focus()
  await page.keyboard.press('End')
  await expect(page.locator('.paperGrid span')).toHaveCount(6)
  expect(await page.getByTestId('output').textContent()).toBe('*\n**\n***\n')
  await page.locator('[data-origin]').nth(2).click()
  await expect(page.locator('.scope button')).toHaveCount(2)
  await expect(page.locator('.paperGrid span')).toHaveCount(2)
})
