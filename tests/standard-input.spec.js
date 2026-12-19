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

const prompted = [
  ['c', '#include <stdio.h>\nint main() { int a; printf("Enter the value of a: "); scanf("%d",&a); printf("%d",a); return 0; }', 'Enter the value of a:', 'Enter the value of a: 7'],
  ['cpp', '#include <iostream>\nusing namespace std;\nint main() { int a; cout << "Enter a number: "; cin >> a; cout << a; return 0; }', 'Enter a number:', 'Enter a number: 7'],
  ['python', 'a = int(input("Enter your age: "))\nprint(a)', 'Enter your age:', 'Enter your age: 7'],
  ['java', 'import java.util.Scanner;\nclass Main { public static void main(String[] args) { Scanner s = new Scanner(System.in); System.out.print("Enter your score: "); int a = s.nextInt(); System.out.print(a); } }', 'Enter your score:', 'Enter your score: 7']
]
for (const width of [390, 1440]) {
  for (const [language, source, prompt, output] of prompted) {
    test(`${language}: prompt label and input placement at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 })
      await openEditor(page, language, source)
      const field = page.getByLabel(prompt, { exact: true })
      await expect(field).toBeVisible()
      const panel = await page.getByRole('form', { name: 'Program input' }).boundingBox()
      const panes = await page.locator('.cl-lab-regions').boundingBox()
      if (width <= 800) expect(panel.y).toBeGreaterThanOrEqual(panes.y + panes.height - 1)
      else expect(panel.y + panel.height).toBeLessThanOrEqual(panes.y + 1)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
      await page.getByRole('button', { name: 'Run', exact: true }).click()
      await expect(field).toBeFocused()
      await expect(field).toBeInViewport()
      await field.fill('7')
      await field.press('Enter')
      await expect(page.getByTestId('output')).toHaveText(output)
    })
  }
}

test('input UI disappears after editing out the input operation, even with a saved value', async ({ page }) => {
  await openEditor(page, 'python', 'print("Type a:")\na = input()')
  await expect(page.getByLabel('Type a:', { exact: true })).toBeVisible()
  await page.locator('#standard-input').fill('123')
  await page.getByLabel('Source code', { exact: true }).click()
  await page.keyboard.press('Control+a')
  await page.keyboard.insertText('print("Type a:") # input()')
  await expect(page.locator('#standard-input')).toHaveCount(0)
  await expect(page.locator('.sourceFoot button[aria-controls="standard-input"]')).toHaveCount(0)
  await page.getByRole('button', { name: 'Run', exact: true }).click()
  await expect(page.getByTestId('output')).toHaveText('Type a:')
})

test('multiple prompt messages are shown in source order', async ({ page }) => {
  await openEditor(page, 'c', '#include <stdio.h>\nint main() { int a,b; printf("Enter a: "); scanf("%d",&a); printf("Enter b: "); scanf("%d",&b); printf("%d",a+b); return 0; }')
  await expect(page.getByLabel('Enter a:', { exact: true })).toBeVisible()
  await expect(page.locator('.cl-standard-input-prompts li')).toHaveText(['Enter b:'])
  await page.locator('#standard-input').fill('2 5')
  await page.locator('#standard-input').press('Enter')
  await expect(page.getByTestId('output')).toHaveText('Enter a: Enter b: 7')
})

test('print-only and stream setup do not expose an input box', async ({ page }) => {
  await openEditor(page, 'java', 'import java.util.Scanner; class Main { public static void main(String[] args) { Scanner sc = new Scanner(System.in); System.out.println("hello"); } }')
  await expect(page.locator('#standard-input')).toHaveCount(0)
  await expect(page.locator('.sourceFoot button[aria-controls="standard-input"]')).toHaveCount(0)
  await page.getByRole('button', { name: 'Run', exact: true }).click()
  await expect(page.getByTestId('output')).toHaveText('hello')
})

test('lesson editor uses the same prompt-aware input panel', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(site + '#/learn/python/0')
  const code = page.getByLabel('Source code', { exact: true })
  await code.click()
  await page.keyboard.press('Control+a')
  await page.keyboard.insertText('print(input("Enter your name: "))')
  const field = page.getByLabel('Enter your name:', { exact: true })
  await expect(field).toBeVisible()
  const panel = await page.getByRole('form', { name: 'Program input' }).boundingBox()
  const panes = await page.locator('.cl-lesson-panes').boundingBox()
  expect(panel.y).toBeGreaterThanOrEqual(panes.y + panes.height - 1)
  await field.fill('Aman')
  await field.press('Enter')
  await expect(page.getByTestId('output')).toHaveText('Enter your name: Aman')
})
