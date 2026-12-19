/**
 * CodeLook MasteryEngine — adaptive difficulty.
 *
 * Each topic tracks a current difficulty tier (1 Discover … 5 Master) and a
 * 0–100 mastery estimate. The tier moves up when the learner answers
 * confidently at their current tier and eases down (never punishing speed)
 * when they struggle, exactly as described in the CodeLook design:
 *
 *  - first-attempt accuracy raises mastery faster
 *  - wrong answers and hints lower it
 *  - two wrong answers in a row temporarily reduce complexity (tier −1)
 *  - a run of correct answers at a tier promotes to the next tier
 *  - answering already-mastered questions keeps practising but stops farming XP
 */
import type { DifficultyLevel, Exercise, TopicMastery } from './types'

export function freshTopicMastery(): TopicMastery {
  return {
    level: 1,
    mastery: 0,
    correct: 0,
    wrong: 0,
    firstTry: 0,
    hintsUsed: 0,
    streak: 0,
    dry: 0,
    completed: false,
    lastSeen: 0
  }
}

export interface AttemptOutcome {
  /** The exercise that was answered. */
  exercise: Exercise
  /** Correct on the learner's first attempt for this exercise. */
  firstTryCorrect: boolean
  /** Hints requested before the correct answer (0–2). */
  hintsUsed: number
  /** Total attempts made before the result (≥ 1). */
  attempts: number
}

const PROMOTE_STREAK = 3 // three confident answers in a row at a tier → tier up
const DEMOTE_DRY = 2 // two wrong answers in a row at a tier → ease down
const COMPLETE_LEVEL: DifficultyLevel = 3 // topic completes once mastered at Apply or above

/**
 * Apply one graded attempt to a topic's mastery record.
 * Returns the updated record plus what changed, for XP/UI feedback.
 */
export function applyAttempt(
  state: TopicMastery,
  outcome: AttemptOutcome,
  now = Date.now()
): { next: TopicMastery; promoted: boolean; demoted: boolean; completed: boolean; mastered: boolean } {
  const next: TopicMastery = { ...state, lastSeen: now }
  const level = outcome.exercise.level
  const promoteBefore = next.level
  let promoted = false
  let demoted = false

  if (outcome.firstTryCorrect) {
    next.correct += 1
    next.firstTry += 1
    next.streak += 1
    next.dry = 0
    // Harder exercises prove more mastery. Hints dilute the gain.
    const gain = (5 + level * 2) * (outcome.hintsUsed === 0 ? 1 : outcome.hintsUsed === 1 ? 0.7 : 0.45)
    next.mastery = Math.min(100, next.mastery + gain)
    if (next.streak >= PROMOTE_STREAK && next.level < 5 && level >= next.level) {
      next.level = Math.min(5, next.level + 1) as DifficultyLevel
      next.streak = 0
      promoted = true
    }
  } else {
    // Wrong answer (or answered after failing attempts): mild, never punitive.
    next.wrong += 1
    next.streak = 0
    next.dry += 1
    next.mastery = Math.max(0, next.mastery - (outcome.attempts > 1 ? 4 : 3))
    if (next.dry >= DEMOTE_DRY && next.level > 1) {
      next.level = Math.max(1, next.level - 1) as DifficultyLevel
      next.dry = 0
      demoted = true
    }
  }

  if (outcome.hintsUsed > 0) next.hintsUsed += outcome.hintsUsed

  const completed = !next.completed && next.mastery >= 70 && next.level >= COMPLETE_LEVEL
  if (completed) next.completed = true
  const mastered = next.mastery >= 90 && next.level >= 5

  return { next, promoted, demoted: demoted && promoteBefore !== next.level, completed, mastered }
}

/** Choose the exercise set for the next round: match the adaptive tier first. */
export function pickExercises(pool: Exercise[], level: DifficultyLevel, count: number): Exercise[] {
  const exact = pool.filter(e => e.level === level)
  const nearby = pool.filter(e => Math.abs(e.level - level) === 1)
  const rest = pool.filter(e => Math.abs(e.level - level) > 1)
  return [...exact, ...nearby, ...rest].slice(0, count)
}

/** Overall mastery across topics (0–100), used for placement + skill map. */
export function overallMastery(topics: Record<string, TopicMastery>): number {
  const rows = Object.values(topics)
  if (!rows.length) return 0
  return Math.round(rows.reduce((a, b) => a + b.mastery, 0) / rows.length)
}

/** Whether repeating an exercise should still award XP (anti-farm). */
export function awardsXp(topic: TopicMastery, exercise: Exercise, alreadySeen: number): boolean {
  if (alreadySeen === 0) return true
  // Once the topic is mastered at its top tiers, repeats are pure practice.
  if (topic.mastery >= 80 && topic.level >= 4) return false
  // Repeats within a short grind window pay reduced/no XP — keep it simple:
  // only the first two paid repetitions count, the rest are practice.
  return alreadySeen < 2
}
