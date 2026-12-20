/**
 * CodeLook RewardEngine — XP, achievements, streaks and daily goals.
 *
 * XP measures activity. Mastery (mastery.ts) measures understanding.
 * Repeatedly answering an already-mastered question yields no XP.
 * There is no limited-hearts system — mistakes are part of learning.
 */
import type { CodeLookProfile, Exercise, Lang } from './types'

export const XP = {
  basic: 10, // complete a basic exercise
  firstTryBonus: 5, // correct answer on first attempt
  debug: 20, // debugging challenge
  coding: 25, // independent coding problem
  advanced: 50, // advanced challenge (level 4–5)
  topic: 75, // complete a topic
  project: 100, // complete a project
  assessment: 200 // complete a mastery assessment
} as const

/** Base XP for answering one exercise, before the first-try bonus. */
export function baseXp(ex: Exercise): number {
  if (ex.xp !== undefined) return ex.xp
  if (ex.level >= 4) return XP.advanced
  switch (ex.format) {
    case 'debug':
      return XP.debug
    case 'code':
    case 'fix':
      return XP.coding
    default:
      return XP.basic
  }
}

export interface XpAward {
  xp: number
  reasons: string[]
  /** False when the award was suppressed by anti-farm rules. */
  paid: boolean
}

export function awardForExercise(ex: Exercise, firstTryCorrect: boolean, pay: boolean): XpAward {
  if (!pay) return { xp: 0, reasons: ['Practice — XP already earned for this exercise'], paid: false }
  const reasons: string[] = []
  let xp = baseXp(ex)
  reasons.push(xp >= XP.advanced ? 'Advanced challenge' : ex.format === 'debug' ? 'Debugging challenge' : ex.format === 'code' || ex.format === 'fix' ? 'Coding problem' : 'Exercise')
  if (firstTryCorrect) {
    xp += XP.firstTryBonus
    reasons.push('First-try bonus')
  }
  return { xp, reasons, paid: true }
}

/* ------------------------------------------------------------------ */
/* Achievements                                                        */
/* ------------------------------------------------------------------ */

export interface AchievementDef {
  id: string
  title: string
  desc: string
  icon: string
  /** Current progress toward the goal, for the achievement grid. */
  progress: (stats: AchievementStats) => { value: number; goal: number }
}

export interface AchievementStats {
  programsRun: number // "first program"
  topicsCompleted: number
  bugsFixed: number
  conditionsMastered: number
  memoryTopicsCompleted: number
  codingChallenges: number
  activeDays: number
  projects: number
  languagesMastered: number
  firstTryCount: number
  lessonsCompleted: number
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'hello-world',
    title: 'Hello, World!',
    desc: 'Run your first program',
    icon: '👋',
    progress: s => ({ value: Math.min(1, s.programsRun), goal: 1 })
  },
  {
    id: 'first-steps',
    title: 'First Steps',
    desc: 'Complete your first lesson exercise',
    icon: '🌱',
    progress: s => ({ value: Math.min(1, s.lessonsCompleted), goal: 1 })
  },
  {
    id: 'loop-master',
    title: 'Loop Master',
    desc: 'Master iteration topics',
    icon: '🔁',
    progress: s => ({ value: Math.min(2, s.topicsCompleted), goal: 2 })
  },
  {
    id: 'logic-architect',
    title: 'Logic Architect',
    desc: 'Master conditions & decision making',
    icon: '🧩',
    progress: s => ({ value: Math.min(1, s.conditionsMastered), goal: 1 })
  },
  {
    id: 'bug-hunter',
    title: 'Bug Hunter',
    desc: 'Fix 50 bugs',
    icon: '🐞',
    progress: s => ({ value: Math.min(50, s.bugsFixed), goal: 50 })
  },
  {
    id: 'memory-wizard',
    title: 'Memory Wizard',
    desc: 'Master pointers, memory & references',
    icon: '🧙',
    progress: s => ({ value: Math.min(1, s.memoryTopicsCompleted), goal: 1 })
  },
  {
    id: 'problem-solver',
    title: 'Problem Solver',
    desc: 'Solve 100 coding challenges',
    icon: '🛠️',
    progress: s => ({ value: Math.min(100, s.codingChallenges), goal: 100 })
  },
  {
    id: 'sharpshooter',
    title: 'Sharpshooter',
    desc: '25 first-try correct answers',
    icon: '🎯',
    progress: s => ({ value: Math.min(25, s.firstTryCount), goal: 25 })
  },
  {
    id: 'consistent-coder',
    title: 'Consistent Coder',
    desc: '30 active days',
    icon: '📅',
    progress: s => ({ value: Math.min(30, s.activeDays), goal: 30 })
  },
  {
    id: 'project-builder',
    title: 'Project Builder',
    desc: 'Complete 10 projects',
    icon: '🏗️',
    progress: s => ({ value: Math.min(10, s.projects), goal: 10 })
  },
  {
    id: 'polyglot',
    title: 'Polyglot',
    desc: 'Master all four core curricula',
    icon: '🌍',
    progress: s => ({ value: Math.min(4, s.languagesMastered), goal: 4 })
  }
]

/** Which achievements the given stats have earned that are not yet on the profile. */
export function newlyEarned(profile: CodeLookProfile, stats: AchievementStats): AchievementDef[] {
  return ACHIEVEMENTS.filter(a => {
    if (profile.achievements[a.id]) return false
    return a.progress(stats).value >= a.progress(stats).goal
  })
}

/* ------------------------------------------------------------------ */
/* Daily goals & streaks                                               */
/* ------------------------------------------------------------------ */

export const DAILY_GOALS = [20, 50, 100] as const

export function todayKey(now = new Date()): string {
  return now.toISOString().slice(0, 10)
}

export function dayDiff(a: string, b: string): number {
  return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000)
}

/**
 * Record a new active day (streak + active-day counting) whenever the learner
 * completes any exercise. Idempotent within one calendar day.
 */
export function touchActive(profile: CodeLookProfile, now = new Date()): CodeLookProfile {
  const day = todayKey(now)
  if (profile.lastActiveDay === day) return profile
  const next: CodeLookProfile = { ...profile, achievements: { ...profile.achievements } }
  const gap = profile.lastActiveDay ? dayDiff(profile.lastActiveDay, day) : Infinity
  next.streak = gap === 1 ? profile.streak + 1 : 1
  next.activeDays = profile.activeDays + 1
  next.lastActiveDay = day
  if (profile.dailyDay !== day) {
    next.dailyXp = 0
    next.dailyDay = day
  }
  return next
}

/** Fold earned XP into the profile: daily total, streak and active-day count. */
export function addXp(profile: CodeLookProfile, amount: number, now = new Date()): CodeLookProfile {
  const day = todayKey(now)
  const next = touchActive(profile, now)
  if (next.dailyDay !== day) {
    next.dailyXp = 0
    next.dailyDay = day
  }
  next.xp += amount
  next.dailyXp += amount
  return next
}

export function freshProfile(): CodeLookProfile {
  return {
    xp: 0,
    dailyGoal: 50,
    dailyXp: 0,
    dailyDay: '',
    streak: 0,
    activeDays: 0,
    lastActiveDay: '',
    achievements: {},
    counters: { bugsFixed: 0, codingSolved: 0, programsRun: 0, projects: 0, exercisesDone: 0 },
    voice: { enabled: true, rate: 1, lang: 'en' },
    placement: {} as Record<Lang, never>,
    version: 1
  }
}
