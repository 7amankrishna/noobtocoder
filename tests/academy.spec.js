const { test, expect } = require('@playwright/test')
const { topics } = require('../public/curriculum/python/manifest.json')
const root = (process.env.ACADEMY_URL || 'http://localhost:8000') + '/#/code/learn/python'
const bin = process.env.CHROMIUM_PATH
if (bin) test.use({ launchOptions: { executablePath: bin } })
test.describe.configure({ mode: 'parallel' })
for (const [width, height] of [
  [390, 844],
  [820, 1024],
  [1440, 960],
]) {
  test.describe(String(width), () => {
    test.use({ hasTouch: width < 1000, isMobile: width < 1000 })
    test('CodeLook study journey ' + width, async ({ page: p }, info) => {
      test.setTimeout(180000)
      p.setDefaultTimeout(6000)
      const errors = []
      p.on('pageerror', (e) => errors.push(e.message))
      await p.setViewportSize({ width, height })
      await p.addInitScript(() => {
        // No system speech service in headless Chromium. Exercise the real tutor against a controllable speech sink.
        window.calls = []
        Object.defineProperty(window, 'speechSynthesis', {
          value: {
            speak(u) {
              window.calls.push(u.text)
            },
            pause() {
              window.calls.push('pause')
            },
            resume() {
              window.calls.push('resume')
            },
            cancel() {
              window.calls.push('cancel')
            },
          },
        })
      })
      const $ = (q) => p.locator(q)
      const btn = (name) => p.getByRole('button', { name, exact: true })
      const click = (name) => btn(name).click()
      const shot = async (name) => {
        await p.evaluate(() => document.fonts.ready)
        await expect.poll(() => p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
        await p.screenshot({
          path: process.env.SHOTS
            ? process.env.SHOTS + '/' + width + '/' + name + '.png'
            : info.outputPath(name + '.png'),
          animations: 'disabled',
        })
      }
      await p.goto(root)
      await expect($('.ck-road li')).toHaveCount(topics.length)
      await shot('dashboard')
      await $('.ck-placement').click()
      await expect($('.ck-exercise')).toBeVisible()
      await click('Leave the assessment')
      await $('.ck-tabs button').nth(1).click()
      await expect(p.getByText('Daily revision', { exact: true })).toBeVisible()
      await $('.ck-tabs button').nth(2).click()
      await expect($('.ck-tool-cards')).toBeVisible()
      await $('.ck-tabs button').first().click()
      await click('Start lesson')
      await expect($('.cl-sidebar')).toHaveCount(0)
      await click('Pause')
      await click('Resume')
      await click('Stop')
      await click('Listen')
      await click('Stop')
      expect(await p.evaluate(() => window.calls)).toEqual(expect.arrayContaining(['pause', 'resume', 'cancel']))
      await $('.ck-voice summary').click()
      await p.getByLabel('Reading speed').selectOption('1.25')
      await p.getByRole('button', { name: /Auto-narrate/ }).click()
      await $('.ck-voice summary').click()
      await p.evaluate(() => window.scrollTo(0, 0))
      await shot('introduction')
      const seen = new Set()
      for (const [idx, t] of topics.slice(0, 5).entries()) {
        if (idx) await p.goto(root + '/' + t.id)
        await $('.ck-actionbar button').click()
        const pool = require('../public/curriculum/python/' + t.id + '/exercises.json').exercises
        const ordered = [...pool.filter((e) => e.level <= 2), ...pool.filter((e) => e.level > 2)]
        for (const [n, e] of ordered.entries()) {
          const f = e.format
          await expect($('.ck-exercise h2')).toHaveText(e.prompt)
          await expect($('.ck-exercise')).toHaveAttribute('data-format', f)
          const check = btn('Check answer')
          const opt = (i) => $('.ck-option').nth(i)
          if (!seen.has(f)) console.log(width, f)
          if (!idx && !n) {
            await expect(check).toBeDisabled()
            await click('Hint')
            await expect($('.ck-hint')).toContainText(e.hint)
            await opt(1).press('Enter')
            await check.click()
            await expect($('.ck-feedback.is-bad')).toBeVisible()
            await click('Try again')
          }
          if (f === 'quiz' || f === 'compare') await opt(e.answer).press('Space')
          if (f === 'predict' || f === 'recursion') {
            if (f === 'recursion') {
              for (let k = 0; k < 3; k++) await click('Next step')
              await expect($('.ck-stack code')).toHaveCount(4)
            }
            if (e.choices) await opt(e.choices.indexOf(e.answer)).click()
            else await p.getByLabel('Program output').fill(e.answer)
          }
          if (f === 'fill')
            for (const [i, b] of e.blanks.entries()) await p.getByLabel('Blank ' + (i + 1)).fill(b.answer)
          if (f === 'arrange' || f === 'pseudocode') {
            const rows = $('.ck-line-row')
            if (width === 1440 && f === 'arrange') {
              const first = await rows.first().getAttribute('data-line')
              await rows.first().dragTo(rows.nth(1))
              await expect(rows.nth(1)).toHaveAttribute('data-line', first)
            }
            for (let i = 0; i < e.lines.length; i++) {
              const ids = await rows.evaluateAll((els) => els.map((x) => Number(x.dataset.line)))
              for (let j = ids.indexOf(i); j > i; j--) await btn('Move line ' + (j + 1) + ' up').press('Enter')
            }
          }
          if (f === 'debug') {
            await $('.ck-debug')
              .nth(e.bugLine - 1)
              .click()
            await p.getByLabel(/Try a correction/).fill(e.fix || 'fix')
            await opt(e.reasonAnswer).click()
          }
          if (f === 'match')
            for (const [i, pair] of e.pairs.entries()) {
              await $('.ck-match-col').first().locator('button').nth(i).click()
              await $('.ck-match-col').last().getByText(pair.right, { exact: true }).click()
            }
          if (f === 'trace') {
            await click('Next step')
            await expect($('.ck-vars')).toContainText(Object.values(e.table[1].vars)[0])
            for (const [i, a] of e.asks.entries()) await $('.ck-ask input').nth(i).fill(a.answer)
          }
          if (f === 'code') await p.getByLabel('Program editor').fill(e.solution)
          if (f === 'explain') await p.getByLabel('Your reasoning').fill(e.modelAnswer)
          await expect(check).toBeEnabled()
          if (!seen.has(f)) {
            await p.evaluate(() => window.scrollTo(0, 0))
            await shot(f)
            const action = $('.ck-actionbar')
            const bounds = await action.boundingBox()
            expect(Math.abs(bounds.y + bounds.height - height)).toBeLessThan(2)
            if (
              await $('.ck-exercise').evaluate(
                (el) =>
                  el.getBoundingClientRect().bottom >
                  document.querySelector('.ck-actionbar').getBoundingClientRect().top,
              )
            ) {
              await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
              await shot(f + '-scroll')
            }
            seen.add(f)
          }
          await check.click()
          await expect($('.ck-feedback')).toBeVisible()
          if (f === 'explain') await click('My explanation matches')
          else await expect($('.ck-feedback')).toHaveClass(/is-good/)
          if (f === 'code') {
            await expect($('.ck-case.is-pass')).toHaveCount(e.cases.length)
            await expect
              .poll(() =>
                $('.ck-feedback').evaluate(
                  (el) =>
                    el.getBoundingClientRect().bottom <=
                    document.querySelector('.ck-actionbar').getBoundingClientRect().top,
                ),
              )
              .toBe(true)
            await shot('passed')
          }
          if (idx > 0 && f === ['', 'compare', 'recursion', 'match', 'explain'][idx]) break
          await $('.ck-actionbar .ck-btn-primary').click()
        }
        if (!idx) {
          await expect($('.ck-summary-card')).toBeVisible()
          await click('Back to the path')
        }
      }
      expect(seen.size).toBe(12)
      await click('Back to the learning path')
      await $('.ck-tabs button').last().click()
      await expect($('.ck-totals b').first()).not.toHaveText('0')
      const xp = await $('.ck-totals b').first().textContent()
      await p.reload()
      await expect($('.ck-totals b').first()).toHaveText(xp)
      await shot('progress')
      await $('.ck-tabs button').first().click()
      await click('Continue learning')
      await p.reload()
      await p.getByRole('button', { name: /Resume ·/ }).click()
      // Promotion may reorder unseen exercises on resume.
      await expect($('.ck-player-top strong')).toHaveText('1 of 2')
      const remaining =
        require('../public/curriculum/python/efficiency-and-automation/exercises.json').exercises.slice(-2)
      for (let step = 0; step < 2; step++) {
        const prompt = await $('.ck-exercise h2').innerText()
        const index = remaining.findIndex((e) => e.prompt === prompt)
        expect(index).toBeGreaterThanOrEqual(0)
        const [entry] = remaining.splice(index, 1)
        if (step === 0) {
          if (entry.format === 'quiz') await $('.ck-option').nth(entry.answer).click()
          else await p.getByLabel('Program editor').fill(entry.solution)
          await click('Check answer')
          await click('Continue')
        }
      }
      await click('Back to the learning path')
      await p.getByLabel('Course language').selectOption('java')
      await expect($('.ck-next')).toContainText('Java')
      await p.route('**/missing/lesson.json', (route) => route.fulfill({ status: 503 }))
      await p.goto(root + '/missing')
      await expect(p.getByText('Could not load this lesson')).toBeVisible()
      await click('Back to the path')
      await expect($('.ck-road')).toBeVisible()
      expect(errors).toEqual([])
    })
  })
}

test('Placement credit persists on the guided path', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(root)
  await page.locator('.ck-placement').click()
  const questions = require('../public/curriculum/python/placement.json').questions
  for (const q of questions) {
    await expect(page.locator('.ck-exercise h2')).toHaveText(q.prompt)
    if (q.format === 'quiz' || q.choices)
      await page
        .locator('.ck-option')
        .nth(q.format === 'quiz' ? q.answer : q.choices.indexOf(q.answer))
        .click()
    else await page.getByLabel('Program output').fill(q.answer)
    await page.locator('.ck-actionbar button').click()
    await expect(page.locator('.ck-feedback.is-good')).toBeVisible()
    await page.locator('.ck-actionbar button').click()
  }
  await expect(page.locator('.ck-summary-card')).toContainText('100%')
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/390/placement.png', fullPage: true })
  await page.locator('.ck-summary-card button').click()
  await page.reload()
  await expect(page.locator('[data-state="Completed"]')).toHaveCount(new Set(questions.map((q) => q.stage)).size)
  await expect(page.locator('.ck-placement')).toContainText('Retake')
})
