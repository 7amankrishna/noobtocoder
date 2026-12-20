/**
 * CodeLook actions + React state hook.
 * All learner progress flows through here: mastery, XP, mistakes, streaks,
 * achievements — each action funnels through one store write.
 */
import { useSyncExternalStore } from 'react'
import type {
  CodeLookProfile,
  CodeLookState,
  Exercise,
  Lang,
  PlacementResult,
  TopicMastery
} from './types'
import {
  markSeen,
  store,
  topicMastery,
  withMistakes,
  withProfile,
  withTopicMastery
} from './store'
import { applyAttempt, freshTopicMastery, awardsXp } from './mastery'
import {
  addXp,
  awardForExercise,
  newlyEarned,
  touchActive,
  todayKey,
  XP,
  type AchievementStats,
  type XpAward
} from './rewards'
import { recordMistake, reviseMistake } from './review'
import { validFeatured } from './achievementGallery'
import type { CheckResult } from './grading'

export function useCodeLookState(): CodeLookState {
  return useSyncExternalStore(fn => store.subscribe(fn), () => store.read(), () => store.read())
}

/** Cumulative counters feed the achievement catalogue. */
export function achievementStats(s: CodeLookState): AchievementStats {
  const all = Object.values(s.mastery).flatMap(m => Object.values(m || {}))
  return {
    programsRun: s.profile.counters.programsRun,
    topicsCompleted: all.filter(t => t.completed).length,
    bugsFixed: s.profile.counters.bugsFixed,
    conditionsMastered: all.filter(t => t.completed && t.mastery >= 70).length,
    memoryTopicsCompleted: 0,
    codingChallenges: s.profile.counters.codingSolved,
    activeDays: s.profile.activeDays,
    projects: s.profile.counters.projects,
    languagesMastered: (Object.keys(s.mastery) as Lang[]).filter(l => {
      const topics = Object.values(s.mastery[l] || {})
      return topics.length > 0 && topics.every(t => t.completed)
    }).length,
    firstTryCount: all.reduce((a, b) => a + b.firstTry, 0),
    lessonsCompleted: s.profile.counters.exercisesDone
  }
}

function finalize(s: CodeLookState): { state: CodeLookState; achievements: string[] } {
  const earned = newlyEarned(s.profile, achievementStats(s))
  if (!earned.length) return { state: s, achievements: [] }
  const achievements = { ...s.profile.achievements }
  for (const a of earned) achievements[a.id] = Date.now()
  return { state: withProfile(s, { ...s.profile, achievements }), achievements: earned.map(a => a.title) }
}

export interface GradeOutcome {
  result: CheckResult
  award: XpAward
  bonusXp: number
  bonusReasons: string[]
  promoted: boolean
  demoted: boolean
  topicCompleted: boolean
  mastered: boolean
  achievements: string[]
}

/**
 * Grade one exercise attempt and fold every consequence into the store:
 * mastery update, XP award, streak touch, mistake bookkeeping, seen marking.
 */
export function submitAnswer(
  lang: Lang,
  topicId: string,
  exercise: Exercise,
  result: CheckResult,
  opts: { firstTryCorrect: boolean; hintsUsed: number; attempts: number; firstProgram?: boolean }
): GradeOutcome {
  let s = store.read()
  const before = topicMastery(s, lang, topicId)
  const seen = s.seen[exercise.id] || 0

  const counters = { ...s.profile.counters, exercisesDone: s.profile.counters.exercisesDone + 1 }
  if (opts.firstProgram) counters.programsRun += 1
  if (result.ok && exercise.format === 'code') counters.codingSolved += 1
  if (result.ok && exercise.format === 'debug') counters.bugsFixed += 1
  s = withProfile(s, { ...s.profile, counters })

  const outcome = applyAttempt(before, {
    exercise,
    firstTryCorrect: result.ok && opts.firstTryCorrect,
    hintsUsed: opts.hintsUsed,
    attempts: opts.attempts
  })
  s = withTopicMastery(s, lang, topicId, outcome.next)
  s = markSeen(s, exercise.id)

  const bonusXp: number[] = []
  const bonusReasons: string[] = []

  if (result.ok) {
    const pay = awardsXp(outcome.next, exercise, seen)
    const award = awardForExercise(exercise, opts.firstTryCorrect, pay)
    if (award.paid && award.xp > 0) s = withProfile(s, addXp(s.profile, award.xp))
    else s = withProfile(s, touchActive(s.profile))
    if (outcome.completed) {
      s = withProfile(s, addXp(s.profile, XP.topic))
      bonusXp.push(XP.topic)
      bonusReasons.push('Topic complete')
    }
    const done = finalize(s)
    emit(done.state)
    return {
      result,
      award,
      bonusXp: bonusXp.reduce((a, b) => a + b, 0),
      bonusReasons,
      promoted: outcome.promoted,
      demoted: false,
      topicCompleted: outcome.completed,
      mastered: outcome.mastered,
      achievements: done.achievements
    }
  }

  s = withMistakes(s, recordMistake(s.mistakes, { lang, topicId, exerciseId: exercise.id }))
  s = withProfile(s, touchActive(s.profile))
  const done = finalize(s)
  emit(done.state)
  return {
    result,
    award: { xp: 0, reasons: [], paid: false },
    bonusXp: 0,
    bonusReasons: [],
    promoted: false,
    demoted: outcome.demoted,
    topicCompleted: false,
    mastered: false,
    achievements: done.achievements
  }
}

function emit(next: CodeLookState): void {
  store.write(next)
}

/** Mark a revision of a notebook mistake. */
export function submitRevision(exerciseId: string, ok: boolean): void {
  const s = store.read()
  emit(withMistakes(s, reviseMistake(s.mistakes, exerciseId, ok)))
}

/** Free-form XP award (assessment completion, projects). */
export function grantXp(amount: number): void {
  const s = store.read()
  emit(withProfile(s, addXp(s.profile, amount)))
}

/** Record a placement/assessment result; granted stages seed topic mastery. */
export function recordPlacement(
  lang: Lang,
  result: { score: number; stages: Record<string, { correct: number; total: number }>; granted: string[] },
  topicsByStage: Record<string, string[]>
): void {
  let s = store.read()
  const placement: PlacementResult = { ...result, done: true, on: Date.now() }
  s = withProfile(s, { ...s.profile, placement: { ...s.profile.placement, [lang]: placement } })
  for (const stage of placement.granted) {
    for (const topicId of topicsByStage[stage] || []) {
      const t = topicMastery(s, lang, topicId)
      if (t.mastery < 70) {
        s = withTopicMastery(s, lang, topicId, {
          ...t,
          mastery: Math.max(t.mastery, 70),
          level: Math.max(t.level, 3) as TopicMastery['level'],
          completed: true
        })
      }
    }
  }
  s = withProfile(s, addXp(s.profile, XP.assessment))
  emit(s)
}

/** Persist Voice Tutor preferences. */
export function saveVoice(voice: CodeLookProfile['voice']): void {
  const s = store.read()
  emit(withProfile(s, { ...s.profile, voice }))
}

export function setDailyGoal(goal: number): void {
  const s = store.read()
  emit(withProfile(s, { ...s.profile, dailyGoal: goal }))
}

export function freshMastery(): TopicMastery {
  return freshTopicMastery()
}

export { todayKey }

/** Toggle a fully earned badge in the existing local-first learning profile. */
export function toggleFeaturedAchievement(id: string): void {
  const s = store.read()
  if (!validFeatured([id], s.profile.achievements).length) return
  const current = validFeatured(s.profile.featuredAchievements, s.profile.achievements)
  const next = current.includes(id) ? current.filter(x => x !== id) : current.length < 3 ? [...current, id] : current
  emit(withProfile(s, { ...s.profile, featuredAchievements: next }))
}
