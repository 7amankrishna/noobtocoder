/**
 * CodeLook learning engine — shared types.
 *
 * The curriculum is static JSON under `public/curriculum/<lang>/…`
 * (see CODELOOK.md for the authoring schema). Everything in this folder
 * is pure logic + rendering on top of that static content.
 */

export type Lang = 'c' | 'cpp' | 'java' | 'python'

export const LANG_LABELS: Record<Lang, string> = {
  c: 'C',
  cpp: 'C++',
  java: 'Java',
  python: 'Python'
}

export const LANGS: Lang[] = ['c', 'cpp', 'java', 'python']

/** The five adaptive learning difficulty levels. */
export type DifficultyLevel = 1 | 2 | 3 | 4 | 5

export const LEVEL_NAMES: Record<DifficultyLevel, string> = {
  1: 'Discover',
  2: 'Practice',
  3: 'Apply',
  4: 'Challenge',
  5: 'Master'
}

export const LEVEL_BLURBS: Record<DifficultyLevel, string> = {
  1: 'Understand through illustrations and examples',
  2: 'Complete guided programming exercises',
  3: 'Write code with minimal assistance',
  4: 'Solve unfamiliar real-world problems',
  5: 'Debug, optimize and solve independently'
}

/** The nineteen interactive exercise formats. */
export type ExerciseFormat =
  | 'quiz' // concept quizzes
  | 'predict' // predict the output
  | 'arrange' // arrange the code
  | 'debug' // find and fix the bug
  | 'trace' // visual execution challenges
  | 'code' // write the program
  | 'fill' // fill in missing code
  | 'match' // match concepts with applications
  | 'pseudocode' // convert pseudocode into code
  | 'recursion' // trace recursion and function calls
  | 'compare' // compare two solutions
  | 'explain' // explain why a solution works
  | 'multiselect' // pick every correct option
  | 'truefalse' // judge a statement
  | 'step' // predict the next execution step
  | 'complexity' // time and space complexity
  | 'fix' // repair a broken program (graded on test cases)
  | 'arraylab' // interactive array manipulation
  | 'memlab' // interactive memory / pointer lab

export const FORMAT_LABELS: Record<ExerciseFormat, string> = {
  quiz: 'Concept quiz',
  predict: 'Predict the output',
  arrange: 'Arrange the code',
  debug: 'Find and fix the bug',
  trace: 'Visual execution',
  code: 'Write the program',
  fill: 'Fill in missing code',
  match: 'Match concepts',
  pseudocode: 'Pseudocode → code',
  recursion: 'Trace the calls',
  compare: 'Compare solutions',
  explain: 'Explain why',
  multiselect: 'Select all that apply',
  truefalse: 'True or false',
  step: 'Predict the next step',
  complexity: 'Complexity challenge',
  fix: 'Fix the broken program',
  arraylab: 'Array workbench',
  memlab: 'Memory lab'
}

/** Short-answer or multiple-choice answer for one graded question. */
export interface Ask {
  question: string
  /** Correct answer text (compared with normalized whitespace/case). */
  answer: string
  /** Optional fixed choices — when present the learner taps instead of typing. */
  choices?: string[]
  /** Optional placeholder for the typed input. */
  placeholder?: string
}

export interface TestCase {
  input: string
  output: string
}

interface BaseExercise {
  id: string
  format: ExerciseFormat
  level: DifficultyLevel
  prompt: string
  /** Tier-1 hint: a small conceptual nudge. */
  hint: string
  /** Tier-2 hint: a worked example with different values. */
  hint2?: string
  /** Tier-3 hint: a partial solution — enough to unstick, not to copy. */
  hint3?: string
  /** Shown after the learner answers (the "why"). */
  explanation: string
  /** XP override; otherwise derived from format + level (see rewards.ts). */
  xp?: number
  tags?: string[]
}

export interface QuizExercise extends BaseExercise {
  format: 'quiz'
  options: string[]
  answer: number
}

export interface PredictExercise extends BaseExercise {
  format: 'predict'
  code: string
  /** Language of `code` when it differs from the topic language. */
  language?: Lang
  answer: string
  choices?: string[]
}

export interface ArrangeExercise extends BaseExercise {
  format: 'arrange'
  /** Correct order, as authored. The player shuffles for the learner. */
  lines: string[]
}

export interface DebugExercise extends BaseExercise {
  format: 'debug'
  code: string
  /** 1-based line number holding the bug. */
  bugLine: number
  /** Multiple-choice list of suspected lines shown as "line N — excerpt". */
  lineChoices: number[]
  /** Multiple-choice "why is it wrong" options. */
  reasons: string[]
  reasonAnswer: number
  /** Model fix (revealed after answering). */
  fix?: string
}

export interface TraceExercise extends BaseExercise {
  format: 'trace'
  code: string
  /** Partially filled execution table used as a visual scaffold. */
  table: { line: number; vars: Record<string, string>; note?: string }[]
  asks: Ask[]
}

export interface CodeExercise extends BaseExercise {
  format: 'code'
  starter?: string
  cases: TestCase[]
  /** Reference solution revealed after the learner passes (or gives up). */
  solution: string
  /** When true the program must read stdin per test case input. */
  stdin?: boolean
}

export interface FillExercise extends BaseExercise {
  format: 'fill'
  /** Code template; blanks are marked {{0}}, {{1}}, … inline. */
  code: string
  blanks: { choices: string[]; answer: string }[]
}

export interface MatchExercise extends BaseExercise {
  format: 'match'
  pairs: { left: string; right: string }[]
}

export interface PseudocodeExercise extends BaseExercise {
  format: 'pseudocode'
  pseudo: string[]
  /** Correct code lines, as authored. The player shuffles for the learner. */
  lines: string[]
}

export interface RecursionExercise extends BaseExercise {
  format: 'recursion'
  code: string
  answer: string
  choices?: string[]
}

export interface CompareExercise extends BaseExercise {
  format: 'compare'
  a: { label: string; code: string }
  b: { label: string; code: string }
  options: string[]
  answer: number
}

export interface ExplainExercise extends BaseExercise {
  format: 'explain'
  /** The model answer learners compare their own explanation against. */
  modelAnswer: string
}

export interface MultiSelectExercise extends BaseExercise {
  format: 'multiselect'
  options: string[]
  /** Indices of EVERY correct option — at least two must be correct. */
  answers: number[]
}

export interface TrueFalseExercise extends BaseExercise {
  format: 'truefalse'
  /** Optional statement code shown beside the claim. */
  code?: string
  language?: Lang
  answer: boolean
}

export interface StepExercise extends BaseExercise {
  format: 'step'
  code: string
  language?: Lang
  /** Short description of what has already executed (the machine state). */
  state?: string
  options: string[]
  answer: number
}

export interface ComplexityExercise extends BaseExercise {
  format: 'complexity'
  code: string
  language?: Lang
  /** Which measure the question asks about. Defaults to time. */
  measure?: 'time' | 'space'
  options: string[]
  answer: number
}

export interface FixExercise extends BaseExercise {
  format: 'fix'
  /** The broken program — serves as the editor's starting source. */
  broken: string
  cases: TestCase[]
  /** Reference repair revealed after the learner passes (or gives up). */
  solution: string
  stdin?: boolean
}

/** One mutation the learner must perform in the array workbench. */
export type ArrayOp =
  | { op: 'insert'; index: number; value: string }
  | { op: 'update'; index: number; value: string }
  | { op: 'remove'; index: number }

export interface ArrayLabExercise extends BaseExercise {
  format: 'arraylab'
  language?: Lang
  /** Stringified starting cells. */
  start: string[]
  /** The operation sequence the learner applies (order matters). */
  ops: ArrayOp[]
}

/** Structured memory operations simulated by the memlab engine. */
export type MemOp =
  | { op: 'stack'; name: string; value: string } // a stack-local variable
  | { op: 'alloc'; ptr: string; bytes: number } // p = malloc(bytes) / new object
  | { op: 'store'; ptr: string; value: string } // *p = value / p.x = value
  | { op: 'copy'; from: string; to: string } // q = p (alias)
  | { op: 'free'; ptr: string } // free(p)

export interface MemLabExercise extends BaseExercise {
  format: 'memlab'
  language?: Lang
  /** Operations stepped through in the interactive heap visualization. */
  ops: MemOp[]
  asks: Ask[]
}

export type Exercise =
  | QuizExercise
  | PredictExercise
  | ArrangeExercise
  | DebugExercise
  | TraceExercise
  | CodeExercise
  | FillExercise
  | MatchExercise
  | PseudocodeExercise
  | RecursionExercise
  | CompareExercise
  | ExplainExercise
  | MultiSelectExercise
  | TrueFalseExercise
  | StepExercise
  | ComplexityExercise
  | FixExercise
  | ArrayLabExercise
  | MemLabExercise

export interface WorkedExample {
  code: string
  output?: string
  /** Meaning-of-the-code narration for the Voice Tutor (never symbol reading). */
  narration?: string
}

export interface Lesson {
  title: string
  summary: string
  paragraphs: string[]
  /** Plain-speech narration of the whole lesson for the Voice Tutor. */
  narration?: string
  example?: WorkedExample
  takeaways?: string[]
}

/** Structured curriculum metadata shipped with every lesson.json. */
export interface LessonMeta {
  /** Topic ids that should be studied first (logical progression). */
  prereqs: string[]
  /** Measurable learning objectives for the lesson. */
  objectives: string[]
  /** Concept identifiers used for adaptive session selection. */
  concepts: string[]
  /** Content schema version — bumped when the authoring format changes. */
  version: number
}

export interface TopicContent {
  id: string
  language: Lang
  title: string
  stage: string
  lesson: Lesson
  meta?: LessonMeta
  exercises: Exercise[]
}

export interface TopicMeta {
  id: string
  title: string
  stage: string
  minutes: number
  exerciseCount: number
  levels: DifficultyLevel[]
}

export interface StageMeta {
  id: string
  title: string
  blurb: string
  topics: string[]
}

export interface Manifest {
  language: Lang
  title: string
  tagline: string
  stages: StageMeta[]
  topics: TopicMeta[]
}

/* ------------------------------------------------------------------ */
/* Placement assessment                                                */
/* ------------------------------------------------------------------ */

export type PlacementQuestion = Exercise & {
  /** Stage this question scores toward. */
  stage: string
}

export interface PlacementContent {
  language: Lang
  title: string
  questions: PlacementQuestion[]
}

/* ------------------------------------------------------------------ */
/* Learner state (persisted locally, summarized to the cloud)          */
/* ------------------------------------------------------------------ */

export interface TopicMastery {
  /** Current adaptive difficulty tier for this topic. */
  level: DifficultyLevel
  /** 0–100 overall mastery estimate. */
  mastery: number
  correct: number
  wrong: number
  /** Correct answers on the very first attempt of an exercise. */
  firstTry: number
  hintsUsed: number
  /** Consecutive correct answers at the current level. */
  streak: number
  /** Consecutive wrong answers at the current level. */
  dry: number
  completed: boolean
  lastSeen: number
}

export interface MistakeEntry {
  lang: Lang
  topicId: string
  exerciseId: string
  wrong: number
  lastWrong: number
  /** Epoch ms when this mistake is next due for revision. */
  due: number
  /** Spaced-repetition interval in days (1 → 3 → 7 → 14). */
  interval: number
  fixed: boolean
}

export interface AchievementState {
  id: string
  earnedOn?: number
}

export interface PlacementResult {
  done: boolean
  score: number
  /** stage id → correct/total */
  stages: Record<string, { correct: number; total: number }>
  /** Stages granted (skipped) by the assessment. */
  granted: string[]
  on: number
}

export interface CodeLookProfile {
  xp: number
  /** XP that counts toward mastery assessments (activity XP stays separate). */
  dailyGoal: number
  dailyXp: number
  dailyDay: string
  streak: number
  activeDays: number
  lastActiveDay: string
  achievements: Record<string, number>
  /** Optional showcase, compatible with existing saved profiles. */
  featuredAchievements?: string[]
  /** Cumulative counters behind achievements (bugs fixed, challenges solved…). */
  counters: { bugsFixed: number; codingSolved: number; programsRun: number; projects: number; exercisesDone: number }
  voice: { enabled: boolean; rate: number; lang: string }
  placement: Record<Lang, PlacementResult>
  version: number
}

export type TopicMasteryMap = Record<string, TopicMastery>

export interface CodeLookState {
  profile: CodeLookProfile
  mastery: Partial<Record<Lang, TopicMasteryMap>>
  mistakes: MistakeEntry[]
  /** Exercises already answered correctly at least once (anti-farm bookkeeping). */
  seen: Record<string, number>
}
