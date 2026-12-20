export const labels = { python: 'Python', java: 'Java', c: 'C', cpp: 'C++' } as const
export type Lang = keyof typeof labels
export const languages = Object.keys(labels) as Lang[]
export type Value = string | number | boolean | null | Value[] | { [key: string]: Value }

export interface Frame {
  types?: Record<string, string>
  refs?: Record<string, string>
  id: number
  name: string
  vars: Record<string, Value>
}

export interface Pass {
  id: number
  line: number
  counter?: string
  iteration: number
  frame: number
}

export interface Step {
  action?: { name: string; key: string; before: Value; after: Value }
  step: number
  sourceLine: number
  eventType: string
  explanation: string
  stackFrames: Frame[]
  stdoutDelta: string
  loops: Pass[]
  variable?: { name: string; previousValue?: Value; currentValue: Value; type: string }
  access?: { name: string; index: number }
  outcome?: boolean
  from?: string
  skipped?: number[]
  result?: Value
  operation?: { a: Value; b: Value; op: string; result?: Value }
}

export interface Program {
  files?: Record<string, string>
  activeFile?: string
  source: string
  language: Lang
  input: string
  name?: string
  time?: number
}

export interface Recording {
  notice?: string
  diagnostics?: string
  events: Step[]
  output: string
  error: string
}

export interface SavedProject extends Program {
  name: string
  time: number
}

export type WorkspaceData = {
  rooms: string[]
  mastery: string[]
  completed: number[]
  solved: number[]
  attempts: Record<string, number>
  projects: SavedProject[]
  goal: string
  preferences?: Record<string, string>
  drafts?: Partial<Record<Lang, Program>>
}

export type StudyTask = [
  title: string,
  lessonIndex: number,
  prompt: string,
  hint: string,
  cases: number[],
  solve: (n: number) => number
]

export type BadgeEntry = [title: string, desc: string, earned: boolean]
export type GradeResult = { n: number; want: string; actual: string; pass: boolean }
export type DiffRow = [' ' | '+' | '-', number | '', number | '', string]

declare global {
  interface Window {
    accountSync: { flush: () => Promise<void>; reload: () => Promise<void>; logout: () => Promise<void> }
    catalog: {
      fresh: () => WorkspaceData
      validateState: (x: unknown) => WorkspaceData
      lesson: (l: Lang, i: number, p?: number, n?: number) => string
      lessons: string[][]
      patterns: string[]
      tasks: StudyTask[]
      routes: Record<string, number[]>
      recommend: (s: WorkspaceData) => ['retry' | 'lesson' | 'practice' | 'complete', number]
      badges: (s: WorkspaceData) => BadgeEntry[]
      harness: (l: Lang, body: string, n: number) => string
      grade: (i: number, results: { error?: string; output?: string }[]) => GradeResult[]
      diffLines: (before: string, after: string) => DiffRow[]
      review: (source: string, events: Step[]) => string[]
      learning: {
        state: WorkspaceData
        enter: (email: string, s: WorkspaceData) => void
        leave: () => void
        saved: () => void
        commit: () => void
        read: (k: string) => string | null
        write: (k: string, v: string) => void
        dirty: boolean
        address: string
        warning: string
      }
    }
    firebaseClient: () => Promise<typeof import('./firebase')>
    lab: {
      draft: (p: Program, step?: number) => void
      lessonAt: (l: Lang, i: number) => void
      pause: () => void
      open: (p: Program) => void
      learn: (i: number) => void
      reset: () => Program
    }
    RUN_API?: string
    TRACE_API?: string
    LanguageModel?: {
      availability: () => Promise<'available' | 'downloadable' | 'downloading' | 'unavailable'>
      create: (opts?: { signal?: AbortSignal }) => Promise<{ prompt: (q: string, opts?: { signal?: AbortSignal }) => Promise<string>; destroy: () => void }>
    }
  }
}

export const {
  lesson,
  lessons,
  patterns,
  learning,
  tasks,
  routes,
  recommend,
  badges,
  harness,
  grade,
  diffLines,
  review,
  fresh,
  validateState
} = window.catalog

export const files: Record<Lang, string> = {
  python: 'main.py',
  java: 'Main.java',
  cpp: 'main.cpp',
  c: 'main.c'
}

export function format(x: Value | undefined) {
  return x === undefined ? '—' : typeof x === 'string' ? JSON.stringify(x) : String(typeof x === 'object' ? JSON.stringify(x) : x)
}

export function typeOf(x: Value) {
  return Array.isArray(x) ? (x.some(Array.isArray) ? 'matrix' : 'array') : Number.isInteger(x) ? 'int' : x === null ? 'null' : typeof x
}

export const blank: Recording = { events: [], output: '', error: '' }

export function indexTrace(events: Step[]) {
  const prints: { at: number; text: string; line: number }[] = []
  const passes: { at: number; label: string }[] = []
  const ends = [0]
  const counts = [0]
  let output = ''
  events.forEach((s, i) => {
    if (s.stdoutDelta) {
      prints.push({ at: i + 1, text: s.stdoutDelta, line: s.sourceLine })
      output += s.stdoutDelta
    }
    if (s.eventType === 'iteration') {
      passes.push({ at: i + 1, label: 'L' + s.sourceLine + ' · ' + s.loops.map(l => l.iteration).join(' / ') })
    }
    ends.push(output.length)
    counts.push(prints.length)
  })
  return { prints, passes, ends, counts, output }
}

export function explain(s: Step, level: number) {
  if (!s.sourceLine) return s.explanation
  const v = s.variable
  if (level === 2) return s.eventType + ' · ' + s.stackFrames.at(-1)?.name + ' · ' + s.stackFrames.length + ' frame(s) · ' + s.explanation
  if (level === 1) return s.explanation
  if (s.eventType === 'iteration') return s.explanation + '. Enter the loop body.'
  if (v) {
    return (v.previousValue === undefined
      ? 'Create ' + v.name + ' and give it the value ' + format(v.currentValue)
      : 'Replace ' + v.name + '’s previous value ' + format(v.previousValue) + ' with ' + format(v.currentValue)) + '.'
  }
  if (s.eventType === 'output') {
    return s.stdoutDelta === '\n'
      ? 'Start a new row.'
      : (s.from ? 'Copy the displayed value from ' + s.from : 'Send this text') + ' to the output. ' + (s.stdoutDelta.endsWith('\n') ? 'Then start a new row.' : 'Stay on this row.')
  }
  if (s.eventType === 'condition' && s.skipped?.length) return s.explanation + '. Skip ' + s.skipped.map(n => 'line ' + n).join(', ') + '.'
  if (s.eventType === 'call') return s.explanation + '. The caller waits while this function runs.'
  if (s.eventType === 'read') return s.explanation + '. Reading leaves the value in place.'
  return s.explanation
}

export function correction(msg: string) {
  if (/divide by zero|ZeroDivisionError|division by zero/i.test(msg)) return 'Check the divisor before dividing. Handle zero in an if branch.'
  if (/Unknown name|NameError|cannot find symbol|undeclared identifier/i.test(msg)) return 'Check the spelling and assign a value before reading the name.'
  if (/outside length|IndexError|OutOfBounds/i.test(msg)) return 'Count from zero. The last index is one less than the length.'
  if (/IndentationError|TabError/.test(msg)) return 'Align statements in the same block. Use spaces consistently.'
  if (/KeyError/.test(msg)) return 'Check the keys in the dictionary before reading this value.'
  if (/limit|Timeout/.test(msg)) return 'Try a smaller input. Check that each pass moves the loop toward its stopping condition.'
  if (/input|Supply/.test(msg)) return 'Open Input and supply a value before trying again.'
  return 'Check the marked statement and the preceding line. Open Settings for the runtime guide.'
}
