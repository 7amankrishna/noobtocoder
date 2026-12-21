import { useState, type ReactNode } from 'react'
import { Check, ChevronRight, Cloud, Code2, Gauge, LogIn, LogOut, Monitor, RefreshCw, RotateCcw, UserRound, Upload } from 'lucide-react'
import { labels, languages, learning, type Lang } from '../model'
import { homeForRole } from '../features/teacher/routes'
import { navigateTo, type SettingsPanel } from '../router'
import { useSyncStatus } from '../session'
import { Button } from '../components/ui/Primitives'
import { BadgeShowcase } from '../features/learning/ui/AchievementsGallery'
import { ConnectedDevices } from './ConnectedDevices'
import { DEFAULT_PREFERENCES, PLAYBACK_SPEEDS, type DevicePreferences, type ExplanationLevel, type Theme } from '../preferences'

interface SettingsPageProps {
  panel: SettingsPanel
  preferences: DevicePreferences
  onChangePreferences: (patch: Partial<DevicePreferences>) => void
  saveFailed: boolean
  language: Lang
  onSelectLanguage: (l: Lang) => void
}

const categories = [
  { id: 'appearance', name: 'Appearance', icon: Monitor },
  { id: 'editor', name: 'Editor', icon: Code2 },
  { id: 'session', name: 'Session', icon: Gauge },
  { id: 'account', name: 'Account', icon: UserRound }
] as const

const themes: { id: Theme; name: string; description: string }[] = [
  { id: 'day', name: 'Warm Ivory', description: 'Light · Forest green' },
  { id: 'night', name: 'Evergreen', description: 'Dark · Deep forest' },
  { id: 'graphite', name: 'Graphite', description: 'Dark · Neutral slate' }
]

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return <section className="pref-section">
    <header><h2>{title}</h2>{description && <p>{description}</p>}</header>
    {children}
  </section>
}

function Switch({ label, detail, checked, onChange }: { label: string; detail: string; checked: boolean; onChange: (value: boolean) => void }) {
  return <label className="pref-row pref-switch-row">
    <span className="pref-row-label"><strong>{label}</strong><small>{detail}</small></span>
    <input className="pref-switch" type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} />
  </label>
}

export function SettingsPage({ panel, preferences: p, onChangePreferences: change, saveFailed, language, onSelectLanguage }: SettingsPageProps) {
  const [teacher, setTeacher] = useState(() => learning.read('role') === 'teacher')
  const [statusMsg, setStatusMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const syncStatus = useSyncStatus()
  const address = learning.address

  async function accountAction(action: 'save' | 'reload' | 'logout') {
    if (action === 'reload' && !confirm('Replace unsynced local changes with the cloud copy?')) return
    if (action === 'logout' && !confirm('Sign out of CodeLens?')) return
    setBusy(true)
    setStatusMsg(action === 'save' ? 'Saving to cloud…' : action === 'reload' ? 'Loading cloud copy…' : 'Signing out…')
    try {
      if (action === 'save') {
        await window.accountSync.flush()
        setStatusMsg('Cloud save confirmed.')
      } else if (action === 'reload') {
        await window.accountSync.reload()
        location.reload()
      } else {
        await window.accountSync.logout()
        navigateTo('/welcome')
      }
    } catch (e) {
      setStatusMsg(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="cl-page cl-settings-page pref-page">
      <header className="pref-page-header">
        <div><h1>Settings</h1><p>{teacher ? 'Manage your teaching workspace.' : 'Make CodeLens work the way you learn.'}</p></div>
      </header>
      <div className="pref-layout">
        <nav className="pref-nav" aria-label="Settings categories">
          {categories.map(({ id, name, icon: Icon }) => <button key={id} type="button" aria-current={panel === id ? 'page' : undefined} onClick={() => navigateTo('/settings/' + id)}>
            <Icon size={18} strokeWidth={1.8} /><span>{name}</span><ChevronRight className="pref-nav-arrow" size={15} />
          </button>)}
        </nav>
        <div className="pref-content">
          {saveFailed && <p className="pref-save-warning" role="status">Preferences apply now, but could not be saved on this device.</p>}

          {panel === 'appearance' && <>
            <Section title="Appearance" description="Choose a comfortable theme for your workspace.">
              <div className="pref-theme-grid" role="group" aria-label="Color theme">
                {themes.map(theme => <button key={theme.id} type="button" className="pref-theme-option" aria-pressed={p.theme === theme.id} onClick={() => change({ theme: theme.id })}>
                  <span className="pref-theme-preview" data-preview={theme.id} aria-hidden="true">
                    <span className="pref-mini-sidebar"><i/><i/><i/><i/></span>
                    <span className="pref-mini-workspace"><span className="pref-mini-header"/><span className="pref-mini-panes"><span className="pref-mini-code"><i/><i/><i/><i/></span><span className="pref-mini-viz"><i/><i/><i/></span></span><span className="pref-mini-bar"><i/><i/></span></span>
                    {p.theme === theme.id && <span className="pref-theme-check"><Check size={13}/></span>}
                  </span>
                  <strong>{theme.name}</strong><small>{theme.description}</small>
                </button>)}
              </div>
              <Switch label="Reduce motion" detail="Reduce animation and execution-step movement. Your device's accessibility preference is also respected." checked={p.reducedMotion} onChange={reducedMotion => change({ reducedMotion })}/>
            </Section>
            <div className="pref-device-note">
              <span><Monitor size={15}/> Appearance, editor and session preferences are saved on this device.</span>
              <button type="button" onClick={() => { if (confirm('Reset appearance, editor and session preferences? Your programs and progress will not be changed.')) change({ ...DEFAULT_PREFERENCES }) }}><RotateCcw size={15}/> Reset preferences</button>
            </div>
          </>}

          {panel === 'editor' && <Section title="Editor" description="Set up your Code Lab and lesson editors.">
            <div className="pref-row pref-font-row">
              <label className="pref-row-label" htmlFor="pref-font"><strong>Font size</strong><small>Code editor text size</small></label>
              <div className="pref-range">
                <input id="pref-font" aria-label="Editor size" type="range" min={12} max={24} step={1} value={p.font} onChange={e => change({ font: Number(e.target.value) })}/>
                <output htmlFor="pref-font">{p.font} px</output>
              </div>
            </div>
            <div className="pref-row">
              <label className="pref-row-label" htmlFor="indent-select"><strong>Indent width</strong><small>Spaces inserted when indenting code</small></label>
              <select id="indent-select" value={p.tabSize} onChange={e => change({ tabSize: Number(e.target.value) })}>
                <option value={2}>2 spaces</option><option value={4}>4 spaces</option>
              </select>
            </div>
            <Switch label="Wrap long lines" detail="Show long lines without horizontal scrolling." checked={p.wordWrap} onChange={wordWrap => change({ wordWrap })}/>
            <Switch label="Autocomplete suggestions" detail="Suggest completions while typing. Ctrl/⌘ + Space still opens suggestions manually." checked={p.suggestions} onChange={suggestions => change({ suggestions })}/>
            <div className="pref-editor-preview">
              <div><span className="fileDot"/> Preview · main.py</div>
              <pre style={{fontSize:p.font, whiteSpace:p.wordWrap ? 'pre-wrap' : 'pre', overflowWrap:p.wordWrap ? 'anywhere' : 'normal'}}><span className="pref-code-keyword">for</span> n <span className="pref-code-keyword">in</span> numbers:{'\n'+' '.repeat(p.tabSize)}total <span className="pref-code-op">+=</span> n{'\n'}<span className="pref-code-op">print</span>(total)</pre>
            </div>
          </Section>}

          {panel === 'session' && <>
            <ConnectedDevices key={address} account={address}/>
            <Section title="Learning session" description="Choose how step-by-step execution starts in new sessions.">
              <div className="pref-row">
                <label className="pref-row-label" htmlFor="pref-speed"><strong>Default playback speed</strong><small>Change the speed at any time during execution.</small></label>
                <select id="pref-speed" value={p.playbackSpeed} onChange={e => change({ playbackSpeed: Number(e.target.value) })}>{PLAYBACK_SPEEDS.map(speed => <option key={speed} value={speed}>{speed}×</option>)}</select>
              </div>
              <Switch label="Auto-play visualizations" detail="When off, Visualize pauses at the first step so you can explore at your own pace." checked={p.autoplay} onChange={autoplay => change({ autoplay })}/>
              <div className="pref-row">
                <label className="pref-row-label" htmlFor="pref-explanation"><strong>Explanation level</strong><small>Default amount of detail in step explanations.</small></label>
                <select id="pref-explanation" value={p.explanationLevel} onChange={e => change({ explanationLevel: Number(e.target.value) as ExplanationLevel })}>
                  <option value={0}>Beginner</option><option value={1}>Intermediate</option><option value={2}>Advanced</option>
                </select>
              </div>
            </Section>
            <Section title="Help & reference">
              <details className="pref-help"><summary>Keyboard shortcuts <ChevronRight size={16}/></summary><dl>
                <div><dt>Search workspace</dt><dd><kbd>Ctrl/⌘ K</kbd></dd></div>
                <div><dt>Visualize code</dt><dd><kbd>Ctrl/⌘ Enter</kbd></dd></div>
                <div><dt>Save draft</dt><dd><kbd>Ctrl/⌘ S</kbd></dd></div>
                <div><dt>Play or pause outside inputs</dt><dd><kbd>Space</kbd></dd></div>
                <div><dt>Previous / next execution step</dt><dd><kbd>←</kbd> <kbd>→</kbd></dd></div>
                <div><dt>Exit focus mode</dt><dd><kbd>Esc</kbd></dd></div>
              </dl></details>
              <details className="pref-help"><summary>How execution works <ChevronRight size={16}/></summary><p>Code Lab uses browser-based Python, C, C++ and Java toolchains. Runtime files may need an initial download; code runs locally. Step-by-step support varies by language and program. Server execution is not currently enabled.</p></details>
            </Section>
          </>}

          {panel === 'account' && <>
            <Section title="Account" description={address ? 'Manage cloud sync and your account.' : 'Sign in to sync learning progress and saved programs.'}>
              <div className="pref-account-card">
                <span className="pref-avatar"><UserRound size={23}/></span>
                <div><strong>{address || 'Guest learner'}</strong><small>{address ? (learning.dirty ? 'Unsynced changes' : syncStatus) : 'Progress and programs stay in this browser.'}</small></div>
              </div>
              {statusMsg && <p className="pref-account-status" role="status">{statusMsg}</p>}
              {address ? <div className="pref-account-actions">
                <Button variant="primary" disabled={busy} onClick={() => accountAction('save')}><Upload size={15}/> Save to cloud</Button>
                <Button variant="secondary" disabled={busy} onClick={() => accountAction('reload')}><RefreshCw size={15}/> Reload cloud copy</Button>
                <Button id="logout" variant="ghost" disabled={busy} onClick={() => accountAction('logout')}><LogOut size={15}/> Sign out</Button>
              </div> : <div className="pref-account-actions">
                <Button variant="primary" onClick={() => navigateTo('/login')}><LogIn size={15}/> Log in</Button>
                <Button variant="secondary" onClick={() => navigateTo('/signup')}>Sign up</Button>
                <Button variant="ghost" onClick={() => navigateTo('/forgot-password')}>Forgot password?</Button>
              </div>}
              <button className="pref-link-row" type="button" onClick={() => navigateTo('/work')}><Cloud size={19}/><span><strong>Saved programs & backups</strong><small>Manage your programs in My Work.</small></span><ChevronRight size={16}/></button>
            </Section>
            {!teacher && <Section title="Achievement showcase"><BadgeShowcase language={language} /></Section>}
            <Section title={teacher?"Teaching profile":"Learning profile"}>
              <div className="pref-profile-group">
                <span className="pref-row-label"><strong>Workspace role</strong><small>Personalize the workspace for studying or teaching.</small></span>
                <div className="cl-segmented" role="group" aria-label="Workspace role">
                  {(['Student', 'Teacher'] as const).map((role,i) => <button key={role} type="button" aria-pressed={teacher === Boolean(i)} onClick={() => {setTeacher(Boolean(i)); learning.write('role',role.toLowerCase()); setStatusMsg('Workspace role updated.'); navigateTo(homeForRole(role.toLowerCase()),true)}}>{role}</button>)}
                </div>
              </div>
              <div className="pref-profile-group">
                <span className="pref-row-label"><strong>Default language</strong><small>Open new learning and coding workspaces in this language.</small></span>
                <div className="cl-segmented" role="group" aria-label="Preferred language">{languages.map(l => <button key={l} type="button" aria-pressed={language === l} onClick={() => onSelectLanguage(l)}>{labels[l]}</button>)}</div>
              </div>
            </Section>
          </>}
        </div>
      </div>
    </div>
  )
}
