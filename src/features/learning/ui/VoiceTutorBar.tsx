/**
 * VoiceTutorBar — CodeLook Voice Tutor controls (Phase 1).
 * Reads lesson prose and exercise prompts aloud via browser speech
 * synthesis, with pause/resume, sentence repeat, speed and language.
 */
import { useEffect, useRef, useState } from 'react'
import { Gauge, Languages, Mic, Pause, Play, Repeat, Square } from 'lucide-react'
import { voiceTutor, type VoiceSettings } from '../voice'

export interface VoiceTutorBarProps {
  /** Plain-speech text (never raw code) to narrate. */
  text: string
  settings: VoiceSettings
  onSettings: (s: VoiceSettings) => void
  onSentence?: (index: number, total: number) => void
  label?: string
}

export function VoiceTutorBar({
  text,
  settings,
  onSettings,
  onSentence,
  label = 'Voice Tutor',
}: VoiceTutorBarProps) {
  const [playing, setPlaying] = useState(false)
  const [paused, setPaused] = useState(false)
  const [supported, setSupported] = useState(true)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    setSupported(voiceTutor.supported)
    return () => {
      mounted.current = false
      voiceTutor.stop()
    }
  }, [])

  useEffect(() => {
    voiceTutor.stop()
    setPlaying(false)
    setPaused(false)
    if (settings.enabled && voiceTutor.supported) play()
  }, [text, settings.enabled])

  function play() {
    if (!text.trim()) return
    setPlaying(true)
    setPaused(false)
    voiceTutor.speak(text, {
      lang: settings.lang === 'hi' ? 'hi-IN' : settings.lang === 'hinglish' ? 'hi-IN' : 'en-IN',
      rate: settings.rate,
      onSentence: (_s, i, total) => mounted.current && onSentence?.(i, total),
      onEnd: () => mounted.current && (setPlaying(false), setPaused(false)),
      onError: () => mounted.current && (setPlaying(false), setPaused(false), setSupported(false)),
    })
  }

  function stop() {
    voiceTutor.stop()
    setPlaying(false)
    setPaused(false)
  }

  return (
    <div className="ck-voice" role="group" aria-label={label}>
      <span className="ck-voice-label">
        <Mic size={15} /> {label}
      </span>
      {!supported ? (
        <span style={{ color: 'var(--ck-ink-soft)', fontSize: '0.82rem' }}>
          Speech playback is not available in this browser — all narration text is shown on screen.
        </span>
      ) : (
        <>
          {!playing ? (
            <button type="button" onClick={play} className={settings.enabled ? 'is-on' : ''}>
              <Play size={14} /> Listen
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  if (paused) {
                    voiceTutor.resume()
                    setPaused(false)
                  } else {
                    voiceTutor.pause()
                    setPaused(true)
                  }
                }}
              >
                {paused ? <Play size={14} /> : <Pause size={14} />} {paused ? 'Resume' : 'Pause'}
              </button>
              <button
                type="button"
                aria-label="Previous sentence"
                title="Previous sentence"
                onClick={() => voiceTutor.previousSentence()}
              >
                <Repeat size={16} />
              </button>
              <button type="button" onClick={stop}>
                <Square size={14} /> Stop
              </button>
            </>
          )}
          <details>
            <summary aria-label="Voice settings" title="Voice settings">
              <Gauge size={16} />
              <span>{settings.rate}×</span>
            </summary>
            <div className="ck-settings">
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: '0.82rem',
                  fontWeight: 600,
                }}
              >
                <Gauge size={14} />
                <select
                  value={settings.rate}
                  onChange={(e) => onSettings({ ...settings, rate: Number(e.target.value) })}
                  aria-label="Reading speed"
                >
                  <option value={0.75}>0.75×</option>
                  <option value={1}>1.0×</option>
                  <option value={1.25}>1.25×</option>
                  <option value={1.5}>1.5×</option>
                </select>
              </label>
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: '0.82rem',
                  fontWeight: 600,
                }}
              >
                <Languages size={14} />
                <select
                  value={settings.lang}
                  onChange={(e) => onSettings({ ...settings, lang: e.target.value })}
                  aria-label="Narration language"
                >
                  <option value="en">English</option>
                  <option value="hi">हिन्दी (Hindi)</option>
                  <option value="hinglish">Hinglish</option>
                </select>
              </label>
              <button
                type="button"
                className={settings.enabled ? 'is-on' : ''}
                title="Automatically narrate lessons when they open"
                onClick={() => onSettings({ ...settings, enabled: !settings.enabled })}
              >
                Auto-narrate {settings.enabled ? 'on' : 'off'}
              </button>
            </div>
          </details>
        </>
      )}
    </div>
  )
}
