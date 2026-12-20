/**
 * CodeLook grading — pure, deterministic checks for every exercise format.
 * No DOM, no runtime execution: `code` exercises are graded against their
 * captured test-case outputs by the player (which runs the teaching worker).
 */
import type {
  ArrayLabExercise,
  ArrayOp,
  ArrangeExercise,
  CompareExercise,
  ComplexityExercise,
  DebugExercise,
  Exercise,
  FillExercise,
  MatchExercise,
  MemLabExercise,
  MemOp,
  MultiSelectExercise,
  PredictExercise,
  QuizExercise,
  RecursionExercise,
  StepExercise,
  TraceExercise,
  TrueFalseExercise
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
  | { kind: 'multi'; indices: number[] } // multiselect: chosen option indices
  | { kind: 'tf'; value: boolean } // true/false judgment
  | { kind: 'array'; values: string[] } // array workbench: current cells
  | { kind: 'explain' } // self-graded

function checkText(answer: string, expected: string): boolean {
  return normalize(answer) === normalize(expected)
}

export function checkExercise(ex: Exercise, answer: ExerciseAnswer): CheckResult {
  switch (ex.format) {
    case 'quiz':
    case 'compare':
    case 'step':
    case 'complexity':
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
    case 'memlab':
      return checkTrace(ex, answer)
    case 'multiselect':
      return checkMulti(ex, answer)
    case 'truefalse':
      return checkTrueFalse(ex, answer)
    case 'arraylab':
      return checkArrayLab(ex, answer)
    case 'code':
    case 'fix':
      // `code` / `fix` exercises are graded by the player against case outputs.
      return { ok: false, why: 'Coding exercises are graded against their test cases.' }
    case 'explain':
      // Self-graded after comparing with the model answer.
      return { ok: true }
    default:
      return { ok: false, why: 'Unknown exercise format.' }
  }
}

function checkChoice(
  ex: QuizExercise | CompareExercise | StepExercise | ComplexityExercise,
  answer: ExerciseAnswer
): CheckResult {
  if (answer.kind !== 'choice') return { ok: false, why: 'Choose one option.' }
  if (answer.index < 0 || answer.index >= ex.options.length) return { ok: false, why: 'Choose one option.' }
  return { ok: answer.index === ex.answer }
}

function checkMulti(ex: MultiSelectExercise, answer: ExerciseAnswer): CheckResult {
  if (answer.kind !== 'multi') return { ok: false, why: 'Select every correct option.' }
  const chosen = new Set(answer.indices)
  const parts = ex.options.map((_, i) => chosen.has(i) === ex.answers.includes(i))
  if (parts.every(Boolean)) return { ok: true, parts }
  const missed = ex.answers.filter(i => !chosen.has(i)).length
  const extra = answer.indices.filter(i => !ex.answers.includes(i)).length
  const why =
    missed && extra
      ? `You missed ${missed} correct option${missed > 1 ? 's' : ''} and picked ${extra} wrong one${extra > 1 ? 's' : ''}.`
      : missed
        ? `${missed} correct option${missed > 1 ? 's are' : ' is'} still missing.`
        : 'Some of your picks are not correct — read each option again.'
  return { ok: false, parts, why }
}

function checkTrueFalse(ex: TrueFalseExercise, answer: ExerciseAnswer): CheckResult {
  if (answer.kind !== 'tf') return { ok: false, why: 'Choose true or false.' }
  return { ok: answer.value === ex.answer }
}

/** Target final state of an array workbench, derived by simulating the authored ops. */
export function simulateArray(start: string[], ops: ArrayOp[]): string[] {
  const arr = start.slice()
  for (const o of ops) {
    if (o.op === 'insert') arr.splice(Math.max(0, Math.min(o.index, arr.length)), 0, o.value)
    else if (o.op === 'update') {
      if (o.index >= 0 && o.index < arr.length) arr[o.index] = o.value
    } else if (o.index >= 0 && o.index < arr.length) arr.splice(o.index, 1)
  }
  return arr
}

function checkArrayLab(ex: ArrayLabExercise, answer: ExerciseAnswer): CheckResult {
  if (answer.kind !== 'array') return { ok: false, why: 'Use the workbench controls to edit the array.' }
  const target = simulateArray(ex.start, ex.ops)
  const given = answer.values
  if (given.length !== target.length) {
    return { ok: false, why: `The array should hold ${target.length} value${target.length === 1 ? '' : 's'} at the end.` }
  }
  const parts = target.map((v, i) => normalize(given[i] ?? '') === normalize(v))
  if (parts.every(Boolean)) return { ok: true, parts }
  const first = parts.findIndex(p => !p)
  return { ok: false, parts, why: `Cell ${first} should be ${target[first]} — check the operation order.` }
}

/** Human-readable label for one array operation (checklist + feedback). */
export function describeArrayOp(o: ArrayOp): string {
  if (o.op === 'insert') return `Insert ${o.value} at index ${o.index}`
  if (o.op === 'update') return `Set index ${o.index} to ${o.value}`
  return `Remove the value at index ${o.index}`
}

/* ------------------------------------------------------------------ */
/* Memory lab simulator — a conceptual execution of pointer ops        */
/* ------------------------------------------------------------------ */

export interface MemBlock {
  id: number
  addr: string
  bytes: number
  value: string | null
  freed: boolean
}

export interface MemFrame {
  /** Human-readable description of the operation that produced this frame. */
  label: string
  note?: string
  stack: Record<string, string>
  heap: MemBlock[]
  /** Pointer name → heap address it holds (null = NULL). */
  pointers: Record<string, string | null>
}

const HEAP_BASE = 0x1000
const HEAP_STRIDE = 0x10

function hex(n: number): string {
  return '0x' + n.toString(16)
}

/**
 * Deterministic conceptual simulation of a pointer/reference operation
 * sequence: stack locals, heap allocations, stores, aliasing and frees.
 * Pure and framework-free so the UI and the tests share one engine.
 */
export function simulateMemory(ops: MemOp[]): MemFrame[] {
  const stack: Record<string, string> = {}
  const heap: MemBlock[] = []
  const pointers: Record<string, string | null> = {}
  const frames: MemFrame[] = []

  const snapshot = (label: string, note?: string): MemFrame => ({
    label,
    note,
    stack: { ...stack },
    heap: heap.map(b => ({ ...b })),
    pointers: { ...pointers }
  })

  for (const o of ops) {
    if (o.op === 'stack') {
      stack[o.name] = o.value
      frames.push(snapshot(`${o.name} = ${o.value}`, 'A stack-local variable lives in the current frame.'))
    } else if (o.op === 'alloc') {
      const block: MemBlock = {
        id: heap.length,
        addr: hex(HEAP_BASE + heap.length * HEAP_STRIDE),
        bytes: o.bytes,
        value: null,
        freed: false
      }
      heap.push(block)
      pointers[o.ptr] = block.addr
      frames.push(
        snapshot(
          `${o.ptr} = malloc(${o.bytes})`,
          `${o.ptr} now holds the address ${block.addr}; the block itself lives on the heap.`
        )
      )
    } else if (o.op === 'store') {
      const addr = pointers[o.ptr]
      const block = heap.find(b => b.addr === addr)
      if (!block) {
        frames.push(snapshot(`*${o.ptr} = ${o.value}`, 'Warning: the pointer holds no valid address — this would crash.'))
      } else if (block.freed) {
        frames.push(
          snapshot(`*${o.ptr} = ${o.value}`, 'Danger: writing through a dangling pointer — the block was already freed.')
        )
      } else {
        block.value = o.value
        frames.push(snapshot(`*${o.ptr} = ${o.value}`, `The value ${o.value} now lives at ${block.addr}.`))
      }
    } else if (o.op === 'copy') {
      pointers[o.to] = pointers[o.from] ?? null
      frames.push(
        snapshot(
          `${o.to} = ${o.from}`,
          pointers[o.to] === null
            ? `${o.to} is NULL because ${o.from} was NULL.`
            : `${o.to} and ${o.from} now point at the same block — an alias.`
        )
      )
    } else {
      const addr = pointers[o.ptr]
      const block = heap.find(b => b.addr === addr)
      if (block) block.freed = true
      frames.push(
        snapshot(
          `free(${o.ptr})`,
          block
            ? `The block at ${block.addr} is returned to the heap — every pointer to it is now dangling.`
            : 'free(NULL) is a no-op.'
        )
      )
    }
  }
  return frames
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

function checkTrace(ex: TraceExercise | MemLabExercise, answer: ExerciseAnswer): CheckResult {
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
