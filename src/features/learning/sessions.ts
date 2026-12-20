/**
 * CodeLook SessionEngine — generated practice sessions.
 *
 * Turns the static question bank plus the learner's mastery, mistake
 * notebook and recent activity into short, personalized sessions:
 * Daily Practice, Quick Revision, Weak Topic Practice, Debugging Lab,
 * Output Prediction Lab, Algorithm Lab, Memory Lab, Syntax Practice,
 * Interview Preparation, Mixed Topic Challenge, Exam Preparation and
 * the Project Workshop.
 *
 * Selection priorities (spaced-repetition informed):
 *   1. mistakes currently due for revision
 *   2. other open notebook mistakes
 *   3. weak topics (low mastery, more wrong than right)
 *   4. topics not practiced recently / exercises never seen
 *   5. exercises at the learner's current adaptive tier
 *
 * Repeats are penalised so the same question is not re-presented without
 * educational justification (due/open mistakes are the exception — spaced
 * revision is exactly why they come back).
 */
import type { Exercise, Lang, TopicMastery } from './types'
import { loadManifest, loadTopic } from './curriculum'
import { seedFromId, shuffleWithSeed } from './grading'
import { store, topicMastery } from './store'
import { todayKey } from './rewards'
import type { PracticeSession, SessionItem } from './ui/LessonPlayer'

export type SessionKind =
  | 'daily'
  | 'quick'
  | 'weak'
  | 'debug'
  | 'output'
  | 'algorithm'
  | 'memory'
  | 'syntax'
  | 'interview'
  | 'mixed'
  | 'exam'
  | 'project'

export interface SessionKindDef {
  id: SessionKind
  title: string
  blurb: string
}

export const SESSION_KINDS: SessionKindDef[] = [
  { id: 'daily', title: 'Daily Practice', blurb: 'A balanced set built from what is due, weak or unseen today.' },
  { id: 'quick', title: 'Quick Revision', blurb: 'Five fast questions from topics you touched recently.' },
  { id: 'weak', title: 'Weak Topic Practice', blurb: 'Targets concepts where your mastery is still shaky.' },
  { id: 'debug', title: 'Debugging Lab', blurb: 'Find the bug, then repair broken programs until the tests pass.' },
  { id: 'output', title: 'Output Prediction Lab', blurb: 'Read code in your head: outputs, traces and next steps.' },
  { id: 'algorithm', title: 'Algorithm Lab', blurb: 'Complexity, pseudocode translation and approach comparison.' },
  { id: 'memory', title: 'Memory Lab', blurb: 'Pointers, heap blocks, references and array manipulation.' },
  { id: 'syntax', title: 'Syntax Practice', blurb: 'Fill-ins, arrangement and quick recall of core syntax.' },
  { id: 'interview', title: 'Interview Preparation', blurb: 'Level 4–5 coding, fixing and reasoning under pressure.' },
  { id: 'mixed', title: 'Mixed Topic Challenge', blurb: 'Every stage and several formats in one mixed set.' },
  { id: 'exam', title: 'Exam Preparation', blurb: 'A stratified mock paper across all six stages.' },
  { id: 'project', title: 'Project Workshop', blurb: 'Longer build-it exercises with full test suites.' }
]

export interface BankEntry {
  lang: Lang
  topicId: string
  stage: string
  exercise: Exercise
  mastery: TopicMastery
  /** How many times the exercise has already been answered correctly. */
  seen: number
  /** In the Mistake Notebook and still open. */
  openMistake: boolean
  /** Notebook entry whose revision is due right now. */
  due: boolean
}

const STAGE_ORDER = ['foundation', 'logical', 'solving', 'core', 'advanced', 'independent']

/** Load every exercise of a language together with the learner's local state. */
export async function loadSessionBank(lang: Lang, now = Date.now()): Promise<BankEntry[]> {
  const manifest = await loadManifest(lang)
  const topics = await Promise.all(manifest.topics.map(t => loadTopic(lang, t.id)))
  const state = store.read()
  return topics.flatMap(t =>
    t.exercises.map(ex => {
      const mastery = topicMastery(state, lang, t.id)
      const mistake = state.mistakes.find(m => m.exerciseId === ex.id && !m.fixed)
      return {
        lang,
        topicId: t.id,
        stage: t.stage,
        exercise: ex,
        mastery,
        seen: state.seen[ex.id] || 0,
        openMistake: !!mistake,
        due: !!mistake && mistake.due <= now
      }
    })
  )
}

/** Personalised priority score — higher means "practice this now". */
export function priorityScore(b: BankEntry): number {
  let s = 0
  if (b.due) s += 100
  if (b.openMistake) s += 50
  if (b.mastery.mastery < 50) s += 40
  else if (b.mastery.mastery < 70) s += 15
  if (b.mastery.wrong > b.mastery.correct && b.mastery.correct + b.mastery.wrong > 0) s += 20
  const gap = Math.abs(b.exercise.level - b.mastery.level)
  s += gap === 0 ? 15 : gap === 1 ? 8 : 0
  s += b.seen === 0 ? 20 : -15 * Math.min(b.seen, 3)
  return s
}

function stageRank(stage: string): number {
  const i = STAGE_ORDER.indexOf(stage)
  return i < 0 ? 99 : i
}

interface Rule {
  count: number
  filter: (b: BankEntry) => boolean
  /** Optional extra boost on top of priorityScore. */
  boost?: (b: BankEntry) => number
  /** Order the final set for presentation (default: difficulty ramp). */
  ramp?: boolean
}

const QUICK_FORMATS = new Set(['quiz', 'predict', 'truefalse', 'fill', 'multiselect', 'step'])

const RULES: Record<SessionKind, Rule> = {
  daily: { count: 8, filter: () => true },
  quick: {
    count: 5,
    filter: b => QUICK_FORMATS.has(b.exercise.format),
    boost: b => (b.mastery.lastSeen ? 25 : 0) // recently practiced topics first
  },
  weak: {
    count: 6,
    filter: b => b.mastery.mastery < 50 || b.openMistake || (b.mastery.wrong > b.mastery.correct && b.mastery.correct + b.mastery.wrong > 0)
  },
  debug: { count: 6, filter: b => b.exercise.format === 'debug' || b.exercise.format === 'fix' },
  output: {
    count: 6,
    filter: b => ['predict', 'trace', 'step', 'recursion'].includes(b.exercise.format)
  },
  algorithm: {
    count: 6,
    filter: b =>
      ['compare', 'complexity', 'pseudocode'].includes(b.exercise.format) ||
      (b.exercise.tags || []).some(t => ['algorithm', 'complexity', 'sorting'].includes(t))
  },
  memory: {
    count: 6,
    filter: b =>
      b.exercise.format === 'memlab' ||
      b.exercise.format === 'arraylab' ||
      (b.exercise.tags || []).some(t => ['memory', 'pointer', 'array', 'heap', 'stack'].includes(t))
  },
  syntax: {
    count: 6,
    filter: b => ['fill', 'arrange', 'truefalse', 'multiselect'].includes(b.exercise.format) || (b.exercise.level <= 2 && b.exercise.format === 'quiz')
  },
  interview: {
    count: 6,
    filter: b => b.exercise.level >= 4 && ['code', 'fix', 'compare', 'explain', 'debug'].includes(b.exercise.format)
  },
  mixed: { count: 8, filter: () => true, ramp: false },
  exam: { count: 10, filter: () => true, ramp: false },
  project: {
    count: 3,
    filter: b =>
      (b.exercise.tags || []).includes('project') ||
      (b.exercise.format === 'code' && b.exercise.level >= 3),
    boost: b => ((b.exercise.tags || []).includes('project') ? 60 : 0)
  }
}

/**
 * Build one session from the bank. Returns null when the bank cannot fill
 * the session (the UI then disables that kind rather than showing stubs).
 */
export function buildSession(kind: SessionKind, bank: BankEntry[], seed = todayKey()): PracticeSession | null {
  const def = SESSION_KINDS.find(s => s.id === kind)
  const rule = RULES[kind]
  if (!def || !rule) return null

  const pool = bank.filter(rule.filter)
  if (!pool.length) return null

  // Deterministic per (day, kind, language) so a re-visit on the same day
  // is stable, while tomorrow's set can differ.
  const shuffled = shuffleWithSeed(pool, seedFromId(seed + kind + (pool[0]?.lang || '')))
  const ranked = shuffled
    .map(b => ({ b, score: priorityScore(b) + (rule.boost?.(b) ?? 0) }))
    .sort((a, z) => z.score - a.score) // stable: ties keep the shuffle

  const chosen: BankEntry[] = []
  const used = new Set<string>()
  for (const { b } of ranked) {
    if (chosen.length >= rule.count) break
    if (used.has(b.exercise.id)) continue
    used.add(b.exercise.id)
    chosen.push(b)
  }
  if (!chosen.length) return null

  // Presentation: default ramp = stage order then ascending difficulty, so
  // sessions start approachable and finish harder. Mixed/exam interleave.
  const ordered = rule.ramp === false ? chosen : chosen.slice().sort((a, z) => {
    const sr = stageRank(a.stage) - stageRank(z.stage)
    if (sr !== 0) return sr
    return a.exercise.level - z.exercise.level
  })

  const items: SessionItem[] = ordered.map(b => ({ lang: b.lang, topicId: b.topicId, exercise: b.exercise }))
  return { id: kind, title: def.title, blurb: def.blurb, items }
}

/** Formats a session can offer today — used to disable empty kinds. */
export function availableKinds(bank: BankEntry[], seed = todayKey()): Set<SessionKind> {
  const out = new Set<SessionKind>()
  for (const k of SESSION_KINDS) if (buildSession(k.id, bank, seed)) out.add(k.id)
  return out
}
