import { example, guidance, topics } from '../course'
import labs from '../labs.json'
import type { Lang } from '../model'

export interface CasePair {
  input: string
  output: string
}

export interface CurriculumEntry {
  id: number
  title: string
  code: string
  challenge: string
  why: string
  expected: string
  cases?: CasePair[]
  isGuided: boolean
  stageTitle: string
}

export const CURRICULUM_STAGES: [string, string, number[]][] = [
  ['First programs', 'Read and change state', [0, 1, 12, 2, 17, 26, 27, 42]],
  ['Control flow', 'Predict each iteration', [3, 11, 13, 14, 15, 16, 18, 19, 43]],
  ['Functions & data', 'Organize reusable logic', [4, 25, 28, 29, 30, 31, 5, 44]],
  ['Data structures', 'Choose storage and traversal', [6, 7, 20, 8, 9, 10, 21, 22, 23, 45]],
  ['Design & safety', 'Handle ownership and failure', [32, 33, 34, 35, 46]],
  ['Language tools', 'Solve realistic problems', [36, 37, 38, 39, 47]],
  ['Portfolio', 'Build, test and explain', [24, 40, 41, 48]]
]

export const LANGUAGE_TRACKS: Record<Lang, string> = {
  python: 'Automation & data processing',
  java: 'Application development',
  c: 'Systems & embedded programming',
  cpp: 'Performance & software design'
}

export function buildCurriculum(lang: Lang): CurriculumEntry[] {
  const stageOf = new Map<number, string>()
  for (const [title, , ids] of CURRICULUM_STAGES) {
    for (const id of ids) stageOf.set(id, title)
  }

  const guided: CurriculumEntry[] = topics.map((title, i) => {
    const [why, experiment, practice, challenge] = guidance(lang, i)
    return {
      id: i,
      title,
      why,
      challenge: [experiment, practice, challenge].join(' '),
      code: example(lang, i),
      expected: '',
      isGuided: true,
      stageTitle: stageOf.get(i) || 'Core'
    }
  })

  const specialist: CurriculumEntry[] = (labs[lang] as Omit<CurriculumEntry, 'id' | 'isGuided' | 'stageTitle'>[]).map((item, idx) => {
    const id = topics.length + idx
    return {
      ...item,
      id,
      isGuided: false,
      stageTitle: stageOf.get(id) || 'Applied'
    }
  })

  return [...guided, ...specialist]
}
