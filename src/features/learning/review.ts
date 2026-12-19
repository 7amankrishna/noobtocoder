/**
 * CodeLook ReviewEngine — Mistake Notebook + Daily Revision.
 *
 * Every exercise answered incorrectly lands in the notebook with a spaced
 * revision schedule (1 → 3 → 7 → 14 days). Answering it correctly on a
 * revision doubles the interval; answering it wrongly resets to one day.
 * A revised mistake is only marked fixed after two consecutive correct
 * revisions, so "fixed" means something.
 */
import type { Lang, MistakeEntry } from './types'

const INTERVALS = [1, 3, 7, 14, 30] // days
const DAY_MS = 86400000

export function recordMistake(
  mistakes: MistakeEntry[],
  entry: { lang: Lang; topicId: string; exerciseId: string },
  now = Date.now()
): MistakeEntry[] {
  const existing = mistakes.find(m => m.exerciseId === entry.exerciseId && !m.fixed)
  if (existing) {
    return mistakes.map(m =>
      m === existing
        ? {
            ...m,
            wrong: m.wrong + 1,
            lastWrong: now,
            due: now + DAY_MS, // reset: see it again tomorrow
            interval: 1,
            fixed: false
          }
        : m
    )
  }
  return [
    ...mistakes,
    {
      ...entry,
      wrong: 1,
      lastWrong: now,
      due: now + DAY_MS,
      interval: 1,
      fixed: false
    }
  ]
}

/**
 * Grade a revision of a notebook entry.
 * `ok` = learner answered it correctly this time.
 */
export function reviseMistake(
  mistakes: MistakeEntry[],
  exerciseId: string,
  ok: boolean,
  now = Date.now()
): MistakeEntry[] {
  return mistakes.map(m => {
    if (m.exerciseId !== exerciseId || m.fixed) return m
    if (!ok) {
      return { ...m, wrong: m.wrong + 1, lastWrong: now, due: now + DAY_MS, interval: 1, fixed: false }
    }
    const idx = Math.min(INTERVALS.length - 1, INTERVALS.indexOf(m.interval) + 1)
    const interval = INTERVALS[idx < 0 ? 0 : idx]
    // Two correct reviews in a row (interval grew at least twice) → fixed.
    const fixed = interval >= INTERVALS[2]
    return { ...m, lastWrong: m.lastWrong, due: now + interval * DAY_MS, interval, fixed }
  })
}

/** Mistakes due for daily revision right now. */
export function dueMistakes(mistakes: MistakeEntry[], now = Date.now()): MistakeEntry[] {
  return mistakes.filter(m => !m.fixed && m.due <= now)
}

/** Everything still open in the notebook (due or upcoming). */
export function openMistakes(mistakes: MistakeEntry[]): MistakeEntry[] {
  return mistakes.filter(m => !m.fixed)
}

/** How many mistakes are due today — powers the "Daily revision" badge. */
export function dueCount(mistakes: MistakeEntry[], now = Date.now()): number {
  return dueMistakes(mistakes, now).length
}
