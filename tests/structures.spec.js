const { test, expect } = require('@playwright/test')

test('structure operations and history', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 850 })
  await page.goto('http://localhost:8000/#/lab/data-structures')
  const lab = page.locator('.structureLab')
  const click = name => lab.getByRole('button', { name, exact: true }).click()
  for (const name of ['Linked list', 'Stack', 'Queue', 'Binary search tree', 'Hash table', 'Graph']) {
    await click(name)
    for (const v of ['8', '4', '10']) {
      await lab.getByLabel('Integer key').fill(v)
      await click(name === 'Stack' ? 'Push' : name === 'Queue' ? 'Enqueue' : 'Insert')
    }
    if (name === 'Graph') {
      await lab.getByLabel('Second key').fill('8')
      await click('Toggle edge')
      await click('BFS')
      await expect(lab.getByRole('status')).toContainText('10 → 8')
    }
    await lab.getByLabel('Integer key').fill('8')
    await click(name === 'Stack' ? 'Pop' : name === 'Queue' ? 'Dequeue' : 'Delete')
    await click('Previous')
    await click('Next')
    await click('Search')
    await expect(lab.getByRole('status')).toContainText(name === 'Stack' ? 'Found 8' : 'No match for 8')
  }
})
