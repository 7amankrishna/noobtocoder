const { test, expect } = require('@playwright/test')
const site = process.env.LENS_TEST_URL || 'http://localhost:8000/'

const cases = [
  ['python', 'a = int(input())\nb = int(input())\nprint(a + b)', '23\n19', '42'],
  ['c', '#include <stdio.h>\nint main() { int a, b; scanf("%d %d", &a, &b); printf("%d", a+b); return 0; }', '23 19', '42'],
  ['cpp', '#include <iostream>\nusing namespace std;\nint main() { int a, b; cin >> a >> b; cout << a+b; return 0; }', '23 19', '42'],
  ['java', 'import java.util.Scanner;\nclass Main { public static void main(String[] args) { Scanner sc = new Scanner(System.in); int a = sc.nextInt(); int b = sc.nextInt(); System.out.println(a+b); } }', '23\n19', '42']
]

async function openEditor(page, language, source) {
  await page.addInitScript(() => localStorage.setItem('lens:started', '1'))
  await page.goto(site + '#/lab/syntax/' + language)
  const code = page.getByLabel('Source code', { exact: true })
  await code.click()
  await page.keyboard.press('Control+a')
  await page.keyboard.insertText(source)
}

for (const width of [390, 1440]) {
  for (const [language, source, value, expected] of cases) {
    test(`${language} stdin automatically appears and Enter runs at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await openEditor(page, language, source)
      const input = page.getByLabel('Standard input', { exact: true })
      await expect(input).toBeVisible()
      await page.getByRole('button', { name: 'Run', exact: true }).click()
      await expect(page.getByText('Waiting for input.', { exact: false })).toBeVisible()
      await expect(input).toBeFocused()
      await input.fill(value)
      await input.press('Enter')
      if (width === 390) await expect(page.locator('.cl-ide-shell')).toHaveAttribute('data-mobile-tab', 'console')
      await expect(page.getByTestId('output')).toHaveText(expected)
      await expect(page.locator('.problem')).toHaveCount(0)
    })
  }
}

test('mobile: visualize waits, Shift+Enter adds a line and submit keeps requested mode', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openEditor(page, 'python', cases[0][1])
  const input = page.getByLabel('Standard input', { exact: true })
  await page.getByRole('button', { name: 'Visualize', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Visualize with input' })).toBeVisible()
  await input.fill('23')
  await input.press('Shift+Enter')
  await input.pressSequentially('19')
  await expect(input).toHaveValue('23\n19')
  await page.getByRole('button', { name: 'Visualize with input' }).click()
  await expect(page.locator('.cl-ide-shell')).toHaveAttribute('data-mobile-tab', 'visualize')
  await expect(page.locator('.rail input')).not.toHaveAttribute('max', '0')
  await page.locator('.rail input').press('End')
  await expect(page.getByTestId('output')).toHaveText('42')
})

test('non-input code does not show the panel and runs without waiting', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await openEditor(page, 'python', 'print("input()") # input()')
  await expect(page.getByLabel('Standard input', { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Run', exact: true }).click()
  await expect(page.getByTestId('output')).toHaveText('input()')
})

test('entering input without clicking Run first launches the program', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openEditor(page, 'python', 'print(int(input()) * 2)')
  const input = page.getByLabel('Standard input', { exact: true })
  await input.fill('21')
  await input.press('Enter')
  await expect(page.getByTestId('output')).toHaveText('42')
})
