import { createContext, useContext } from 'react'

export type Theme = 'day' | 'night' | 'graphite'
export const PLAYBACK_SPEEDS = [0.1, 0.25, 0.5, 1, 1.5, 2, 4, 8, 16] as const
export type ExplanationLevel = 0 | 1 | 2

export interface DevicePreferences {
  theme: Theme
  font: number
  tabSize: number
  reducedMotion: boolean
  wordWrap: boolean
  suggestions: boolean
  playbackSpeed: number
  autoplay: boolean
  explanationLevel: ExplanationLevel
}

export const DEFAULT_PREFERENCES: Readonly<DevicePreferences> = {
  theme: 'day', font: 15, tabSize: 4, reducedMotion: false,
  wordWrap: false, suggestions: true, playbackSpeed: 1, autoplay: true, explanationLevel: 0
}

// These settings describe this device, not a cloud account. Keep the original
// preference keys so existing guest appearance/editor settings migrate in place.
const keys: Record<keyof DevicePreferences, string> = {
  theme: 'theme', font: 'font', tabSize: 'tabs', reducedMotion: 'motion',
  wordWrap: 'editor-wrap', suggestions: 'editor-suggestions', playbackSpeed: 'trace-speed',
  autoplay: 'trace-autoplay', explanationLevel: 'trace-explanation'
}
type Get = (key: string) => string | null

export function parseDevicePreferences(get: Get): DevicePreferences {
  const read = (key: keyof DevicePreferences) => get('lens:' + keys[key])
  const theme = read('theme')
  const font = Number(read('font'))
  const speed = Number(read('playbackSpeed'))
  const level = Number(read('explanationLevel'))
  return {
    theme: theme === 'night' || theme === 'graphite' ? theme : 'day',
    font: Number.isInteger(font) && font >= 12 && font <= 24 ? font : DEFAULT_PREFERENCES.font,
    tabSize: read('tabSize') === '2' ? 2 : 4,
    reducedMotion: read('reducedMotion') === 'true',
    wordWrap: read('wordWrap') === 'true',
    suggestions: read('suggestions') !== 'false',
    playbackSpeed: PLAYBACK_SPEEDS.some(value => value === speed) ? speed : DEFAULT_PREFERENCES.playbackSpeed,
    autoplay: read('autoplay') !== 'false',
    explanationLevel: level === 1 || level === 2 ? level : 0
  }
}

export function readDevicePreferences(): DevicePreferences {
  try { return parseDevicePreferences(key => localStorage.getItem(key)) }
  catch { return { ...DEFAULT_PREFERENCES } }
}

export function writeDevicePreferences(value: DevicePreferences): boolean {
  try {
    for (const key of Object.keys(keys) as (keyof DevicePreferences)[]) {
      localStorage.setItem('lens:' + keys[key], String(value[key]))
    }
    return true
  } catch { return false }
}

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme === 'day' ? 'day' : 'night'
  document.documentElement.dataset.palette = theme
  document.querySelector('meta[name=theme-color]')?.setAttribute('content',
    theme === 'day' ? '#F5F2EA' : theme === 'night' ? '#0C1915' : '#16181C')
}

export const PreferencesContext = createContext<DevicePreferences>({ ...DEFAULT_PREFERENCES })
export function usePreferences() { return useContext(PreferencesContext) }
