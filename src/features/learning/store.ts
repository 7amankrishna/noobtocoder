/**
 * CodeLook state persistence.
 *
 * Progress lives in localStorage immediately (offline-first, instant writes);
 * the cloud layer syncs a summarized copy (profile + mastery + mistakes),
 * matching the CodeLook storage plan: content is static JSON, user state is
 * local-first with summarized cloud sync.
 */
import type { CodeLookProfile, CodeLookState, Lang, MistakeEntry, TopicMastery } from './types'
import { freshProfile } from './rewards'
import { freshTopicMastery } from './mastery'

const KEY = 'codelook:v1'

export interface Store {
  read(): CodeLookState
  write(state: CodeLookState): void
  subscribe(fn: () => void): () => void
}

function freshState(): CodeLookState {
  return { profile: freshProfile(), mastery: {}, mistakes: [], seen: {} }
}

function safeParse(raw: string | null): CodeLookState | null {
  if (!raw) return null
  try {
    const x = JSON.parse(raw)
    if (!x || typeof x !== 'object' || !x.profile) return null
    return {
      profile: { ...freshProfile(), ...x.profile, voice: { ...freshProfile().voice, ...(x.profile.voice || {}) }, achievements: x.profile.achievements || {} },
      mastery: x.mastery || {},
      mistakes: Array.isArray(x.mistakes) ? x.mistakes : [],
      seen: x.seen || {}
    }
  } catch {
    return null
  }
}

class LocalStore implements Store {
  private listeners = new Set<() => void>()
  private cache: CodeLookState | null = null

  private memory: Record<string, string> = {}
  private get ls(): Storage | null {
    try {
      return typeof localStorage !== 'undefined' ? localStorage : null
    } catch {
      return null
    }
  }

  read(): CodeLookState {
    if (this.cache) return this.cache
    const ls = this.ls
    const raw = ls ? ls.getItem(KEY) : this.memory[KEY] ?? null
    this.cache = safeParse(raw) || freshState()
    return this.cache
  }

  write(state: CodeLookState): void {
    this.cache = state
    const raw = JSON.stringify(state)
    const ls = this.ls
    if (ls) ls.setItem(KEY, raw)
    else this.memory[KEY] = raw
    this.listeners.forEach(fn => fn())
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }
}

export const store: Store = new LocalStore()

/* ------------------------- convenience helpers ------------------------- */

export function topicMastery(state: CodeLookState, lang: Lang, topicId: string): TopicMastery {
  return state.mastery[lang]?.[topicId] || freshTopicMastery()
}

export function withTopicMastery(
  state: CodeLookState,
  lang: Lang,
  topicId: string,
  topic: TopicMastery
): CodeLookState {
  const forLang = { ...(state.mastery[lang] || {}) }
  forLang[topicId] = topic
  return { ...state, mastery: { ...state.mastery, [lang]: forLang } }
}

export function withProfile(state: CodeLookState, profile: CodeLookProfile): CodeLookState {
  return { ...state, profile }
}

export function withMistakes(state: CodeLookState, mistakes: MistakeEntry[]): CodeLookState {
  return { ...state, mistakes }
}

export function markSeen(state: CodeLookState, exerciseId: string): CodeLookState {
  return { ...state, seen: { ...state.seen, [exerciseId]: (state.seen[exerciseId] || 0) + 1 } }
}

/** Summarized cloud payload (Firestore-friendly: small, no attempt logs). */
export function summarize(state: CodeLookState) {
  return {
    profile: state.profile,
    mastery: state.mastery,
    mistakes: state.mistakes,
    seen: state.seen
  }
}
