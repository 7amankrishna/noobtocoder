/**
 * CodeLook Voice Tutor — Phase 1 + Phase 2.
 *
 * Phase 1: reads lesson explanations, exercise prompts and hints aloud with
 * playback controls and adjustable speed, using the browser's built-in
 * speech synthesis (zero operating cost; premium voices can layer on later).
 *
 * Phase 2: "intelligent code narration" — content authors supply `narration`
 * strings that explain what code *means* ("We are creating an integer variable
 * named a and assigning the value ten to it") instead of reading symbols
 * ("Int a equals ten semicolon"). This module only ever speaks narration and
 * prose supplied by the curriculum; it never reads raw code aloud.
 */

export interface VoiceSettings {
  enabled: boolean
  rate: number
  lang: string
}

export interface SpeakOptions {
  lang?: string
  rate?: number
  /** Called with each sentence boundary (for highlighting). */
  onSentence?: (text: string, index: number, total: number) => void
  onEnd?: () => void
  onError?: (e: unknown) => void
}

const SENTENCE_SPLIT = /(?<=[.!?।])\s+/

export function splitSentences(text: string): string[] {
  return text
    .replace(/\s+/g, ' ')
    .trim()
    .split(SENTENCE_SPLIT)
    .map(s => s.trim())
    .filter(Boolean)
}

export class VoiceTutor {
  private synth: SpeechSynthesis | null =
    typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null
  private queue: string[] = []
  private index = 0
  private opts: SpeakOptions = {}
  private speaking = false
  stopped = true

  get supported(): boolean {
    return !!this.synth
  }

  get busy(): boolean {
    return this.speaking
  }

  /**
   * Speak prose in sentence chunks so long lessons can pause, resume and
   * highlight the sentence currently being read.
   */
  speak(text: string, opts: SpeakOptions = {}): void {
    this.stop()
    if (!this.synth) {
      opts.onError?.(new Error('Speech synthesis is not available in this browser.'))
      return
    }
    this.queue = splitSentences(text)
    if (!this.queue.length) {
      opts.onEnd?.()
      return
    }
    this.opts = opts
    this.index = 0
    this.stopped = false
    this.speaking = true
    this.speakNext()
  }

  private speakNext(): void {
    if (!this.synth || this.stopped || this.index >= this.queue.length) {
      if (!this.stopped) {
        this.speaking = false
        this.opts.onEnd?.()
      }
      return
    }
    const text = this.queue[this.index]
    const u = new SpeechSynthesisUtterance(text)
    u.lang = this.opts.lang || 'en'
    u.rate = Math.min(2, Math.max(0.5, this.opts.rate ?? 1))
    const idx = this.index
    const total = this.queue.length
    u.onstart = () => this.opts.onSentence?.(text, idx, total)
    u.onend = () => {
      if (this.stopped) return
      this.index += 1
      this.speakNext()
    }
    u.onerror = e => {
      if (this.stopped) return
      this.speaking = false
      this.opts.onError?.(e)
    }
    this.synth.speak(u)
  }

  pause(): void {
    this.synth?.pause()
  }

  resume(): void {
    this.synth?.resume()
  }

  /** Replay the previous sentence (Phase 1: repeat explanations). */
  previousSentence(): void {
    if (!this.synth || this.index === 0) return
    this.synth.cancel()
    this.index = Math.max(0, this.index - 1)
    this.stopped = false
    this.speaking = true
    this.speakNext()
  }

  stop(): void {
    this.stopped = true
    this.speaking = false
    this.synth?.cancel()
  }
}

/** Shared tutor instance for the app (browser speech synthesis is global anyway). */
export const voiceTutor = new VoiceTutor()

/** Map the profile's voice language to a BCP-47 tag the browser understands. */
export function voiceLangTag(pref: string): string {
  if (pref === 'hi') return 'hi-IN'
  if (pref === 'hinglish') return 'hi-IN'
  return 'en-IN'
}
