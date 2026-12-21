import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties } from 'react'
import { createRoot } from 'react-dom/client'
import { languages, learning, type Lang, type Program } from './model'
import { topics } from './course'
import type { Engine } from './runtime'
import { restore, usePendingSession, useWorkspaceIdentity, useSyncStatus } from './session'
import { copyDraft, loadDraft, saveDraft, storageError } from './drafts'
import { classTarget } from './Mobile'
import { navigateTo, parseRoute, resumeLesson, type AppRoute } from './router'
import { roleRedirect, homeForRole } from './features/teacher/routes'
import { TeacherShell } from './features/teacher/TeacherShell'
import { AppShell } from './components/shell/AppShell'
import { HomePage } from './pages/HomePage'
import { WelcomePage } from './pages/WelcomePage'
import Auth, { authPage } from './Auth'
import { applyTheme, PreferencesContext, readDevicePreferences, writeDevicePreferences, type DevicePreferences } from './preferences'

import './design/tokens.css'
import './design/styles.css'
import './pages/codelab.css'
import './pages/settings.css'

const LearnPage = lazy(() => import('./pages/LearnPage').then(m => ({ default: m.LearnPage })))
const CodeLookPage = lazy(() => import('./features/learning/CodeLookPage').then(m => ({ default: m.CodeLookPage })))
const CodeLabPage = lazy(() => import('./pages/CodeLabPage').then(m => ({ default: m.CodeLabPage })))
const PracticePage = lazy(() => import('./pages/PracticePage').then(m => ({ default: m.PracticePage })))
const WorkPage = lazy(() => import('./pages/WorkPage').then(m => ({ default: m.WorkPage })))
const ClassroomPage = lazy(() => import('./pages/ClassroomPage').then(m => ({ default: m.ClassroomPage })))
const SettingsPage = lazy(() => import('./pages/SettingsPage').then(m => ({ default: m.SettingsPage })))
const TeacherWorkspace = lazy(() => import('./features/teacher/TeacherWorkspace').then(m => ({ default: m.TeacherWorkspace })))
const MorePage = lazy(() => import('./pages/MorePage').then(m => ({ default: m.MorePage })))

window.firebaseClient = () => import('./firebase')

function App() {
  const [route, setRoute] = useState<AppRoute>(parseRoute)
  useSyncStatus()
  const teacher = learning.read('role') === 'teacher'
  const redirect = roleRedirect(learning.read('role'), route.section, route.classId)
  const Shell = teacher ? TeacherShell : AppShell
  useEffect(() => { if (redirect) navigateTo(redirect, true) }, [redirect])
  const [lang, setLang] = useState<Lang>(route.language)
  // Teacher is the only enabled mode; a stored Server or legacy value falls back to Teacher.
  const [engine, setEngine] = useState<Engine>('teacher')
  const [program, setProgram] = useState<Program>(() => loadDraft(route.language))
  const latestProgram=useRef(program)
  const workingDrafts=useRef(new Map<Lang,Program>())
  const [draftError,setDraftError]=useState('')
  function showProgram(next:Program){latestProgram.current=next;setProgram(next)}
  function switchDraft(language:Lang){
    const next=workingDrafts.current.get(language)||loadDraft(language)
    showProgram(next)
    const error=workingDrafts.current.has(language)?saveDraft(next):''
    if(!error)workingDrafts.current.delete(language)
    setDraftError(error)
    setSample(11);setPattern(-1);bumpVersion(v=>v+1)
    return next
  }
  function persistProgram(next:Program){
    const draft=copyDraft(next)
    showProgram(draft)
    const error=saveDraft(draft)
    if(error)workingDrafts.current.set(draft.language,draft)
    else workingDrafts.current.delete(draft.language)
    setDraftError(error)
    return error
  }
  const [version, bumpVersion] = useState(0)
  const [sample, setSample] = useState(11)
  const [pattern, setPattern] = useState(-1)
  const [rows, setRows] = useState(4)
  const [reviewStep, setReviewStep] = useState(0)
  const [focusMode, setFocusMode] = useState(false)

  const [preferences, setPreferences] = useState(readDevicePreferences)
  const [preferencesSaveFailed, setPreferencesSaveFailed] = useState(false)
  const { theme, font, tabSize, reducedMotion: reduced } = preferences
  const dark = theme !== 'day'
  function updatePreferences(patch: Partial<DevicePreferences>) {
    const next = { ...preferences, ...patch }
    setPreferences(next)
    setPreferencesSaveFailed(!writeDevicePreferences(next))
  }
  const [, bumpTick] = useState(0)
  useEffect(()=>{
    const warn=(event:BeforeUnloadEvent)=>{if(workingDrafts.current.size){event.preventDefault();event.returnValue=''}}
    window.addEventListener('beforeunload',warn)
    return()=>window.removeEventListener('beforeunload',warn)
  },[])

  useEffect(() => {
    const syncRoute = () => {
      const next = parseRoute()
      setRoute(next)
      if (next.section !== 'lab' || next.labTool !== 'syntax') setFocusMode(false)
      if (languages.includes(next.language) && next.language !== lang) {
        setLang(next.language)
        if(latestProgram.current.language!==next.language)switchDraft(next.language)
        learning.write('v2-lang', next.language)
      }
    }
    window.addEventListener('hashchange', syncRoute)
    window.addEventListener('popstate', syncRoute)
    window.addEventListener('codelens-navigate', syncRoute)
    return () => {
      window.removeEventListener('hashchange', syncRoute)
      window.removeEventListener('popstate', syncRoute)
      window.removeEventListener('codelens-navigate', syncRoute)
    }
  }, [lang])

  useEffect(() => {
    applyTheme(theme)
    document.documentElement.dataset.motion = reduced ? 'off' : 'on'

    const titleMap: Record<AppRoute['section'], string> = {
      home: 'Home',
      learn: route.lessonId !== undefined && topics[route.lessonId] ? topics[route.lessonId] : 'Learn',
      code: 'Learn',
      lab: 'Code Lab',
      practice: 'Practice',
      work: 'My Work',
      classroom: 'Classroom',
      settings: 'Settings',
      more: 'More',
      welcome: 'Welcome',
      teacher: 'Teacher workspace'
    }
    document.title = `CodeLens · ${titleMap[route.section]}`
  }, [theme, reduced, route])

  function selectLanguage(nextLang: Lang) {
    setLang(nextLang)
    learning.write('v2-lang', nextLang)
    if(latestProgram.current.language!==nextLang)switchDraft(nextLang)
    if (route.section === 'lab' && (route.labTool === 'syntax' || route.labTool === 'loops')) {
      navigateTo(`/lab/${route.labTool}/${nextLang}`)
    }
  }

  function updateProgram(next: Program) {
    persistProgram(next)
  }

  function loadProgram(next: Program, sampleIdx = 11, patternIdx = -1) {
    setLang(next.language)
    learning.write('v2-lang', next.language)
    persistProgram(next)
    setSample(sampleIdx)
    setPattern(patternIdx)
    bumpVersion(v => v + 1)
  }

  function openInCodeLab(next: Program, step = 0) {
    const old = workingDrafts.current.get(next.language)||learning.state.drafts?.[next.language]
    if(old&&old.source!==next.source){
      learning.write('previous:'+next.language,old.source)
      learning.write('previous:'+next.language+':input',old.input)
      learning.write('previous:'+next.language+':files',JSON.stringify(old.files||{}))
    }
    loadProgram(next, 11, -1)
    setReviewStep(step)
    navigateTo(`/lab/syntax/${next.language}`)
  }

  function saveProjectCopy(name: string, overwriteIndex?: number): { ok: boolean; error?: string } {
    const s = learning.state
    if(draftError)return {ok:false,error:draftError}
    if (!program.source.trim()) return { ok: false, error: 'Write some code in the editor before saving.' }
    if (program.source.length > 16000 || program.input.length > 4096) {
      return { ok: false, error: 'Program exceeds 16,000 source chars or 4,096 input chars.' }
    }
    const entry = {
      name: name.slice(0, 60),
      files: { ...program.files },
      activeFile: program.activeFile || '',
      language: program.language,
      source: program.source,
      input: program.input,
      time: Date.now()
    }
    const projects=[...s.projects]
    if (overwriteIndex !== undefined && projects[overwriteIndex]) {
      projects[overwriteIndex] = entry
    } else {
      if (s.projects.length >= 20) {
        return {
          ok: false,
          error: '20-program cloud sync limit reached. Choose an existing program to overwrite or delete one in My Work.'
        }
      }
      projects.unshift(entry)
    }
    const error=storageError({...s,projects})
    if(error)return {ok:false,error}
    s.projects=projects
    learning.commit()
    if (learning.address) void window.accountSync?.flush().catch(() => {})
    document.dispatchEvent(new Event('lens-save'))
    bumpTick(t => t + 1)
    return { ok: true }
  }

  window.lab = {
    draft: (x, step = 0) => {
      setEngine('teacher')
      learning.write('v3-mode', 'teacher')
      openInCodeLab(x, step)
    },
    lessonAt: (language, n) => {
      setLang(language)
      learning.write('v2-lang', language)
      navigateTo(`/learn/${language}/${n}`)
    },
    pause: () => {},
    open: x => openInCodeLab(x, 0),
    learn: n => navigateTo(`/learn/${lang}/${n}`),
    reset: () => {
      classTarget.back = undefined
      classTarget.current = undefined
      const next = workingDrafts.current.get(lang)||loadDraft(lang)
      loadProgram(next, 11, -1)
      return next
    }
  }

  function toggleTheme() {
    updatePreferences({ theme: dark ? 'day' : 'night' })
  }

  if (redirect) return <p role="status" className="cl-boot-state">Opening workspace…</p>

  if (route.section === 'welcome') {
    return (
      <div style={{ '--size': font + 'px' } as CSSProperties}>
        <WelcomePage dark={dark} onToggleTheme={toggleTheme} />
      </div>
    )
  }

  return (
    <PreferencesContext.Provider value={preferences}>
    <div style={{ '--size': font + 'px' } as CSSProperties}>
      <Shell route={route} dark={dark} onToggleTheme={toggleTheme} focusMode={focusMode || (route.section === 'code' && (!!route.codeTopic || route.codeView === 'placement'))}>
        <Suspense fallback={<div className="cl-page-loading">Loading workspace…</div>}>
          {route.section === 'home' && <HomePage />}
          {route.section === 'teacher' && <TeacherWorkspace key={learning.address||'guest'} route={route} program={program} />}

          {route.section === 'code' && (
            <CodeLookPage
              language={route.language}
              view={route.codeView || 'learn'}
              topicId={route.codeTopic}
            />
          )}

          {route.section === 'learn' && (
            <LearnPage
              language={route.language}
              lessonId={route.lessonId}
              engine={engine}
              tabSize={tabSize}
              onSelectLanguage={selectLanguage}
              onOpenInLab={(p, _idx) => openInCodeLab(p, 0)}
            />
          )}

          {route.section === 'lab' && (
            <CodeLabPage
              tool={route.labTool}
              language={lang}
              engine={engine}
              onEngineChange={setEngine}
              tabSize={tabSize}
              program={program}
              version={version}
              sample={sample}
              pattern={pattern}
              rows={rows}
              onSelectLanguage={selectLanguage}
              onUpdateProgram={updateProgram}
              onLoadProgram={loadProgram}
              onSetRows={setRows}
              draftError={draftError}
              onSaveDraft={async () => {
                const current=latestProgram.current
                if(persistProgram(current))return
                if (current.name) {
                  const idx = learning.state.projects.findIndex(p => p.name === current.name && p.language === current.language)
                  if(idx>=0)saveProjectCopy(current.name,idx)
                }
                if(learning.address)await window.accountSync.flush().catch(()=>{})
              }}
              onSaveProject={saveProjectCopy}
              focusMode={focusMode}
              onToggleFocus={() => setFocusMode(f => !f)}
              reviewStep={reviewStep}
              onClearReviewStep={() => setReviewStep(0)}
              onDismissAssignment={() => {
                classTarget.back = undefined
                bumpTick(t => t + 1)
              }}
            />
          )}

          {route.section === 'practice' && (
            <PracticePage
              language={lang}
              challengeId={route.challengeId}
              onSelectLanguage={selectLanguage}
              onOpenInLab={p => openInCodeLab(p, 0)}
            />
          )}

          {route.section === 'work' && (
            <WorkPage
              currentProgram={program}
              onOpenProgram={p => openInCodeLab(p, 0)}
              onRestoreWorkspace={() => {workingDrafts.current.clear();switchDraft(lang)}}
            />
          )}

          {route.section === 'classroom' && (
            <ClassroomPage
              classId={route.classId}
              assignmentId={route.assignmentId}
              program={program}
              step={0}
            />
          )}

          {route.section === 'settings' && (
            <SettingsPage
              panel={route.settingsPanel || 'appearance'}
              preferences={preferences}
              onChangePreferences={updatePreferences}
              saveFailed={preferencesSaveFailed}
              language={lang}
              onSelectLanguage={selectLanguage}
            />
          )}

          {route.section === 'more' && <MorePage panel={route.morePanel} />}
        </Suspense>
      </Shell>
    </div>
    </PreferencesContext.Provider>
  )
}

function Root() {
  const [mode, setMode] = useState(authPage)
  const [stage, setStage] = useState<'loading' | 'ready' | 'error'>('loading')
  // Observe the session even on auth routes. Never render a guest workspace
  // when credentials succeeded but the cloud workspace is still unavailable.
  const pendingSession = usePendingSession()
  const workspaceIdentity=useWorkspaceIdentity()
  const waitingForWorkspace = stage === 'ready' && !mode && pendingSession

  function init() {
    setStage('loading')
    restore()
      .then(() => setStage('ready'))
      .catch(() => setStage('error'))
  }

  useEffect(() => {
    init()
    const change = () => setMode(authPage())
    window.addEventListener('hashchange', change)
    window.addEventListener('popstate', change)
    window.addEventListener('codelens-navigate', change)
    return () => {
      window.removeEventListener('hashchange', change)
      window.removeEventListener('popstate', change)
      window.removeEventListener('codelens-navigate', change)
    }
  }, [])

  useEffect(() => {
    if (stage === 'ready' && mode && learning.address) location.replace('#' + homeForRole(learning.read('role')))
    if (mode) applyTheme(readDevicePreferences().theme)
  }, [stage, mode])

  useEffect(() => {
    if (stage !== 'error' && !waitingForWorkspace) return
    const reconnect = () => init()
    window.addEventListener('online', reconnect)
    return () => window.removeEventListener('online', reconnect)
  }, [stage, waitingForWorkspace])

  if (stage === 'error' || waitingForWorkspace) {
    return (
      <main className="accessBody cl-boot-state">
        <h1>Progress unavailable</h1>
        <p>We couldn’t load your cloud workspace. A sync error does not sign you out. Check your connection and try again.</p>
        <div className="cl-work-actions">
          <button type="button" className="cl-btn cl-btn-primary" onClick={init}>
            Try again
          </button>
          <button
            type="button"
            className="cl-btn cl-btn-secondary"
            onClick={async () => {
              await window.accountSync.logout()
              location.reload()
            }}
          >
            Sign out and continue as guest
          </button>
        </div>
      </main>
    )
  }

  if (stage === 'loading') {
    return (
      <p role="status" className="accessBody cl-boot-state">
        Opening CodeLens…
      </p>
    )
  }

  if (mode && !learning.address) return <Auth key={mode} mode={mode} />
  return <App key={workspaceIdentity||'guest'} />
}

applyTheme(readDevicePreferences().theme)
createRoot(document.getElementById('root')!).render(<Root />)
