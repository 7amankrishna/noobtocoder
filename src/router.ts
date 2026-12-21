import { languages, learning, type Lang } from './model'
import { teacherView, type TeacherView } from './features/teacher/routes'
import type { LabTool, PrimarySection } from './config/navigation'

export type SettingsPanel = 'appearance' | 'editor' | 'session' | 'account'
const SETTINGS_PANELS = new Set<SettingsPanel>(['appearance', 'editor', 'session', 'account'])

export type AuthRoute = 'login' | 'signup' | 'forgot-password'
export type CodeLookView = 'learn' | 'practice' | 'explore' | 'placement' | 'progress'

export interface AppRoute {
  section: PrimarySection
  language: Lang
  lessonId?: number
  labTool: LabTool
  challengeId?: string
  classId?: string
  assignmentId?: string
  authMode?: AuthRoute
  codeView?: CodeLookView
  codeTopic?: string
  settingsPanel?: SettingsPanel
  teacherView?: TeacherView
  studentId?: string
  morePanel?: 'help' | 'about'
}

const AUTH_ROUTES = new Set<AuthRoute>(['login', 'signup', 'forgot-password'])
const LAB_TOOLS = new Set<LabTool>(['syntax', 'functions', 'loops', 'data-structures', 'algorithms', 'compare'])

export function defaultLang(): Lang {
  return languages.find(v => v === learning.read('v2-lang')) || 'python'
}

export function resumeLesson(lang: Lang): number {
  const n = Number(learning.read('resume:' + lang))
  return Number.isInteger(n) && n >= 0 ? n : 0
}

function rawRoutePath(): string {
  if (location.hash.startsWith('#')) {
    const h = location.hash.slice(1)
    return h.startsWith('/') ? h : '/' + h
  }
  const p = location.pathname
  if (p && p !== '/' && p !== '/index.html') return p
  return '/'
}

export function parseRoute(): AppRoute {
  const raw = rawRoutePath()
  const parts = raw.split('/').filter(Boolean)
  const head = parts[0] || ''
  const lang = defaultLang()

  if (AUTH_ROUTES.has(head as AuthRoute)) {
    return { section: 'home', language: lang, labTool: 'syntax', authMode: head as AuthRoute }
  }

  if (head === 'welcome') {
    return { section: 'welcome', language: lang, labTool: 'syntax' }
  }

  if (head === '' || head === 'home') {
    if (
      !location.hash &&
      (!learning.read('v3-mode') || !!learning.read('started')) &&
      typeof matchMedia === 'function' &&
      matchMedia('(max-width: 800px)').matches &&
      !learning.read('started')
    ) {
      return { section: 'welcome', language: lang, labTool: 'syntax' }
    }
    return { section: 'home', language: lang, labTool: 'syntax' }
  }

  if (head === 'teacher') {
    return { section: 'teacher', language: lang, labTool: 'syntax', teacherView: teacherView(parts[1]), classId: parts[2], assignmentId: parts[3], studentId: parts[4] }
  }

  if (head === 'code') {
    const v = parts[1]
    if (v === 'learn') {
      const l = languages.find(x => x === parts[2]) || lang
      return { section: 'code', language: l, labTool: 'syntax', codeView: 'learn', codeTopic: parts[3] || undefined }
    }
    if (v === 'placement') {
      const l = languages.find(x => x === parts[2]) || lang
      return { section: 'code', language: l, labTool: 'syntax', codeView: 'placement' }
    }
    if (v === 'practice' || v === 'explore' || v === 'progress') {
      return { section: 'code', language: languages.find(x => x === parts[2]) || lang, labTool: 'syntax', codeView: v }
    }
    return { section: 'code', language: lang, labTool: 'syntax', codeView: 'learn' }
  }

  if (head === 'learn') {
    const l = languages.find(v => v === parts[1])
    if (!l) return { section: 'learn', language: lang, labTool: 'syntax' }
    const lessonId = parts[2] !== undefined && /^\d+$/.test(parts[2]) ? Number(parts[2]) : undefined
    return { section: 'learn', language: l, lessonId, labTool: 'syntax' }
  }

  if (head === 'syntax') {
    const l = languages.find(v => v === parts[1]) || lang
    return { section: 'lab', language: l, labTool: 'syntax' }
  }

  if (head === 'lab') {
    const second = parts[1]
    const tool = LAB_TOOLS.has(second as LabTool) ? (second as LabTool) : 'syntax'
    const l = languages.find(v => v === parts[2]) || languages.find(v => v === second) || lang
    return { section: 'lab', language: l, labTool: tool }
  }

  if (head === 'practice') {
    return { section: 'practice', language: lang, labTool: 'syntax', challengeId: parts[1] }
  }

  if (head === 'work' || head === 'projects') {
    return { section: 'work', language: lang, labTool: 'syntax' }
  }

  if (head === 'classroom') {
    const classId = parts[1]
    const assignmentId = parts[2] === 'assignments' ? parts[3] : undefined
    return { section: 'classroom', language: lang, labTool: 'syntax', classId, assignmentId }
  }

  if (head === 'settings' || head === 'profile') {
    return { section: 'settings', language: lang, labTool: 'syntax', settingsPanel: SETTINGS_PANELS.has(parts[1] as SettingsPanel) ? parts[1] as SettingsPanel : head === 'profile' ? 'account' : 'appearance' }
  }

  if (head === 'more') {
    return { section: 'more', language: lang, labTool: 'syntax', morePanel: parts[1] === 'help' || parts[1] === 'about' ? parts[1] : undefined }
  }

  return { section: 'home', language: lang, labTool: 'syntax' }
}

export function routeToHash(path: string): string {
  const normalized = path.startsWith('/') ? path : '/' + path
  return '#' + normalized
}

export function navigateTo(path: string, replace = false) {
  const target = routeToHash(path)
  if (location.hash === target) return
  if (replace) history.replaceState(null, '', target)
  else history.pushState(null, '', target)
  window.dispatchEvent(new Event('codelens-navigate'))
  window.scrollTo(0, 0)
}
