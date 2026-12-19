/**
 * CodeLook grading — pure, deterministic checks for every exercise format.
 * No DOM, no runtime execution: `code` exercises are graded against their
 * captured test-case outputs by the player (which runs the teaching worker).
 */
import type {
  ArrangeExercise,
  CompareExercise,
  DebugExercise,
  Exercise,
  FillExercise,
  MatchExercise,
  PredictExercise,
  QuizExercise,
  RecursionExercise,
  TraceExercise
} from './types'

/** Normalize free text for forgiving comparison: trim, collapse whitespace, unify quotes. */
export function normalize(s: string): string {
  return s
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map(l => l.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .trim()
}

/** Compare learner output against the expected answer, ignoring trailing spaces/newlines. */
export function outputMatches(actual: string, expected: string): boolean {
  return normalize(actual) === normalize(expected)
}

export interface CheckResult {
  ok: boolean
  /** Per-sub-question results for multi-part exercises (trace). */
  parts?: boolean[]
  /** Human-readable reason when ok is false. */
  why?: string
}

export type ExerciseAnswer =
  | { kind: 'choice'; index: number }
  | { kind: 'text'; text: string }
  | { kind: 'order'; order: number[] } // indices into the shuffled line list
  | { kind: 'debug'; line: number; reason: number }
  | { kind: 'fill'; tokens: string[] }
  | { kind: 'match'; pairs: number[] } // for left i, index of chosen right
  | { kind: 'trace'; answers: string[] }
  | { kind: 'explain' } // self-graded

function checkText(answer: string, expected: string): boolean {
  return normalize(answer) === normalize(expected)
}

export function checkExercise(ex: Exercise, answer: ExerciseAnswer): CheckResult {
  switch (ex.format) {
    case 'quiz':
      return checkChoice(ex, answer)
    case 'compare':
      return checkChoice(ex, answer)
    case 'predict':
    case 'recursion':
      return checkShort(ex, answer)
    case 'arrange':
    case 'pseudocode':
      return checkOrder(ex, answer)
    case 'debug':
      return checkDebug(ex, answer)
    case 'fill':
      return checkFill(ex, answer)
    case 'match':
      return checkMatch(ex, answer)
    case 'trace':
      return checkTrace(ex, answer)
    case 'code':
      // `code` exercises are graded by the player against case outputs.
      return { ok: false, why: 'Code exercises are graded against their test cases.' }
    case 'explain':
      // Self-graded after comparing with the model answer.
      return { ok: true }
    default:
      return { ok: false, why: 'Unknown exercise format.' }
  }
}

function checkChoice(ex: QuizExercise | CompareExercise, answer: ExerciseAnswer): CheckResult {
  if (answer.kind !== 'choice') return { ok: false, why: 'Choose one option.' }
  return { ok: answer.index === ex.answer }
}

function checkShort(ex: PredictExercise | RecursionExercise, answer: ExerciseAnswer): CheckResult {
  if (answer.kind === 'choice' && ex.choices) {
    return { ok: answer.index >= 0 && answer.index < ex.choices.length && checkText(ex.choices[answer.index], ex.answer) }
  }
  if (answer.kind !== 'text') return { ok: false, why: 'Type the output.' }
  return { ok: checkText(answer.text, ex.answer) }
}

function checkOrder(ex: ArrangeExercise | { lines: string[] }, answer: ExerciseAnswer): CheckResult {
  if (answer.kind !== 'order') return { ok: false, why: 'Arrange the lines.' }
  const n = ex.lines.length
  if (answer.order.length !== n) return { ok: false, why: 'Use every line exactly once.' }
  const seen = new Set(answer.order)
  if (seen.size !== n || [...seen].some(i => i < 0 || i >= n)) {
    return { ok: false, why: 'Use every line exactly once.' }
  }
  // order[j] = index into shuffled list placed at position j; correct = identity of authored order
  for (let j = 0; j < n; j++) {
    if (answer.order[j] !== j) return { ok: false }
  }
  return { ok: true }
}

function checkDebug(ex: DebugExercise, answer: ExerciseAnswer): CheckResult {
  if (answer.kind !== 'debug') return { ok: false, why: 'Pick the buggy line and the reason.' }
  const lineOk = answer.line === ex.bugLine
  const reasonOk = answer.reason === ex.reasonAnswer
  return {
    ok: lineOk && reasonOk,
    why: lineOk ? (reasonOk ? undefined : 'Right line — check the reason again.') : 'That line is not the bug.'
  }
}

function checkFill(ex: FillExercise, answer: ExerciseAnswer): CheckResult {
  if (answer.kind !== 'fill') return { ok: false, why: 'Fill every blank.' }
  if (answer.tokens.length !== ex.blanks.length) return { ok: false, why: 'Fill every blank.' }
  const parts: boolean[] = []
  ex.blanks.forEach((b, i) => {
    const tok = answer.tokens[i] ?? ''
    const ok = b.choices.some(c => checkText(c, tok)) && checkText(tok, b.answer)
    parts.push(ok)
  })
  return { ok: parts.every(Boolean), parts }
}

function checkMatch(ex: MatchExercise, answer: ExerciseAnswer): CheckResult {
  if (answer.kind !== 'match') return { ok: false, why: 'Match every pair.' }
  if (answer.pairs.length !== ex.pairs.length) return { ok: false, why: 'Match every pair.' }
  // pairs[i] = index of the right-hand item chosen for left i. Right items are
  // displayed shuffled via a fixed permutation computed in the renderer; here we
  // accept exact semantic matching by comparing the chosen right text.
  const used = new Set(answer.pairs)
  if (used.size !== ex.pairs.length) return { ok: false, why: 'Use every match exactly once.' }
  const parts = ex.pairs.map((p, i) => checkText(ex.pairs[answer.pairs[i]]?.right ?? '', p.right))
  return { ok: parts.every(Boolean), parts }
}

function checkTrace(ex: TraceExercise, answer: ExerciseAnswer): CheckResult {
  if (answer.kind !== 'trace' && answer.kind !== 'text') return { ok: false, why: 'Answer every question.' }
  const given = answer.kind === 'trace' ? answer.answers : [answer.text]
  if (given.length !== ex.asks.length) return { ok: false, why: 'Answer every question.' }
  const parts = ex.asks.map((a, i) => checkText(given[i] ?? '', a.answer))
  return { ok: parts.every(Boolean), parts }
}

/** Grade a coding submission: compare each captured case output. */
export function checkCodeCases(
  cases: { input: string; output: string }[],
  produce: (input: string) => { output: string; error?: string }
): CheckResult {
  const parts: boolean[] = []
  let firstFail: string | undefined
  for (const c of cases) {
    let r: { output: string; error?: string }
    try {
      r = produce(c.input)
    } catch (e) {
      return { ok: false, why: 'Program crashed: ' + String(e) }
    }
    if (r.error) return { ok: false, why: r.error }
    const ok = outputMatches(r.output, c.output)
    parts.push(ok)
    if (!ok && !firstFail) firstFail = `Expected:\n${c.output}\nGot:\n${r.output}`
  }
  return { ok: parts.every(Boolean), parts, why: firstFail }
}

/** Deterministic shuffle used for line ordering, word banks and match columns. */
export function shuffleWithSeed<T>(items: T[], seed: number): T[] {
  const out = items.slice()
  let s = seed >>> 0 || 1
  const rand = () => {
    // xorshift32 — deterministic per exercise id so re-visits stay stable.
    s ^= s << 13
    s >>>= 0
    s ^= s >> 17
    s ^= s << 5
    s >>>= 0
    return s / 0xffffffff
  }
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

export function seedFromId(id: string): number {
  let h = 2166136261
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}
