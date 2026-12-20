/** Presentation-only milestones; the original achievements remain the final unlocks. */
import { ACHIEVEMENTS, type AchievementStats } from './rewards'

export type BadgeTier = 'Bronze' | 'Silver' | 'Gold'
export type BadgeFilter = 'all' | 'earned' | 'progress'

const milestoneGoals: Readonly<Record<string, readonly [number, number]>> = {
  'bug-hunter': [10, 25],
  'problem-solver': [10, 50],
  sharpshooter: [5, 15],
  'consistent-coder': [7, 15],
  'project-builder': [1, 5],
}

export function badgeCollection(stats: AchievementStats, earned: Record<string, number>) {
  return ACHIEVEMENTS.map((definition) => {
    const p = definition.progress(stats)
    const unlocked = Boolean(earned[definition.id])
    const value = unlocked ? p.goal : Math.max(0, Math.min(p.goal, p.value))
    const milestones = milestoneGoals[definition.id]
    const tier: BadgeTier | undefined = milestones
      ? unlocked ? 'Gold' : value >= milestones[1] ? 'Silver' : value >= milestones[0] ? 'Bronze' : undefined
      : undefined
    const goals = milestones ? [...milestones, p.goal] : []
    return {
      ...definition, value, goal: p.goal, unlocked, date: earned[definition.id],
      fraction: value / p.goal, tier, goals,
    }
  }).sort((a, b) => Number(b.unlocked) - Number(a.unlocked) || b.fraction - a.fraction)
}

export type CollectionBadge = ReturnType<typeof badgeCollection>[number]

export function filterBadges(badges: CollectionBadge[], filter: BadgeFilter) {
  return badges.filter(b => filter === 'all' || (filter === 'earned' ? b.unlocked : !b.unlocked && b.value > 0))
}

export function validFeatured(ids: unknown, earned: Record<string, number>): string[] {
  if (!Array.isArray(ids)) return []
  return [...new Set(ids.filter((id): id is string =>
    typeof id === 'string' && Boolean(earned[id]) && ACHIEVEMENTS.some(a => a.id === id)
  ))].slice(0, 3)
}
