import { useState } from 'react'
import { Cloud, LogIn, LogOut, Moon, RefreshCw, Sun, Upload } from 'lucide-react'
import { labels, languages, learning, type Lang } from '../model'
import { endpoint } from '../runtime'
import { navigateTo } from '../router'
import { useSyncStatus } from '../session'
import { Button } from '../components/ui/Primitives'

interface SettingsPageProps {
  dark: boolean
  onToggleTheme: () => void
  font: number
  onChangeFont: (size: number) => void
  tabSize: number
  onChangeTabSize: (tabs: number) => void
  reducedMotion: boolean
  onChangeReducedMotion: (v: boolean) => void
  language: Lang
  onSelectLanguage: (l: Lang) => void
}

export function SettingsPage({
  dark,
  onToggleTheme,
  font,
  onChangeFont,
  tabSize,
  onChangeTabSize,
  reducedMotion,
  onChangeReducedMotion,
  language,
  onSelectLanguage
}: SettingsPageProps) {
  const [teacher, setTeacher] = useState(() => learning.read('role') === 'teacher')
  const [statusMsg, setStatusMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const syncStatus = useSyncStatus()
  const address = learning.address

  return (
    <div className="cl-page cl-settings-page">
      <header className="cl-page-header">
        <div className="cl-page-header-copy">
          <span className="cl-eyebrow">PREFERENCES &amp; REFERENCE</span>
          <h1 className="cl-page-heading">Settings &amp; Profile</h1>
          <p className="cl-subtitle">
            Customize your editor, workspace role, cloud synchronization, and inspect runtime specifications.
          </p>
        </div>
      </header>

      {statusMsg && (
        <p className="cl-inline-banner" role="status">
          {statusMsg}
        </p>
      )}

      <div className="cl-settings-grid">
        {/* Account & Sync */}
        <section className="cl-panel">
          <h2>Account &amp; cloud sync</h2>
          <p className="cl-muted-note">
            {address
              ? `Signed in as ${address} · Status: ${learning.dirty ? 'Unsynced changes' : syncStatus}`
              : 'Guest session · Progress and saved programs stay in this browser.'}
          </p>

          {address ? (
            <div className="cl-work-actions">
              <Button
                variant="primary"
                disabled={busy}
                onClick={async () => {
                  setBusy(true)
                  setStatusMsg('Saving to cloud…')
                  try {
                    await window.accountSync.flush()
                    setStatusMsg('Cloud save confirmed.')
                  } catch (e) {
                    setStatusMsg(e instanceof Error ? e.message : String(e))
                  } finally {
                    setBusy(false)
                  }
                }}
              >
                <Upload size={15} /> Save to cloud
              </Button>
              <Button
                variant="secondary"
                disabled={busy}
                onClick={async () => {
                  if (!confirm('Replace unsynced local changes with the cloud copy?')) return
                  setBusy(true)
                  try {
                    await window.accountSync.reload()
                    location.reload()
                  } catch (e) {
                    setStatusMsg(e instanceof Error ? e.message : String(e))
                  } finally {
                    setBusy(false)
                  }
                }}
              >
                <RefreshCw size={15} /> Reload cloud copy
              </Button>
              <Button
                variant="ghost"
                disabled={busy}
                onClick={async () => {
                  if (!confirm('Sign out? Unsaved editor drafts stay locally.')) return
                  await window.accountSync.logout()
                  navigateTo('/welcome')
                }}
              >
                <LogOut size={15} /> Sign out
              </Button>
            </div>
          ) : (
            <div className="cl-work-actions">
              <Button variant="primary" onClick={() => navigateTo('/login')}>
                <LogIn size={15} /> Log in
              </Button>
              <Button variant="secondary" onClick={() => navigateTo('/signup')}>
                Sign up
              </Button>
              <Button variant="ghost" onClick={() => navigateTo('/forgot-password')}>
                Forgot password?
              </Button>
              <Button variant="secondary" onClick={() => navigateTo('/work')}>
                <Cloud size={15} /> Backups in My Work
              </Button>
            </div>
          )}
        </section>

        {/* Workspace Role & Language */}
        <section className="cl-panel">
          <h2>Learning profile</h2>
          <div className="cl-setting-block">
            <span className="cl-field-label">Workspace role</span>
            <div className="cl-segmented" role="group" aria-label="Workspace role">
              {(['Student', 'Teacher'] as const).map((r, i) => (
                <button
                  key={r}
                  type="button"
                  aria-pressed={teacher === !!i}
                  onClick={() => {
                    setTeacher(!!i)
                    learning.write('role', r.toLowerCase())
                    setStatusMsg(`Workspace switched to ${r} mode.`)
                  }}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="cl-setting-block">
            <span className="cl-field-label">Default language</span>
            <div className="cl-segmented" role="group" aria-label="Preferred language">
              {languages.map(l => (
                <button
                  key={l}
                  type="button"
                  aria-pressed={language === l}
                  onClick={() => {
                    onSelectLanguage(l)
                    learning.write('v2-lang', l)
                  }}
                >
                  {labels[l]}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Appearance & Editor */}
        <section className="cl-panel">
          <h2>Appearance &amp; editor</h2>
          <div className="cl-setting-row">
            <div>
              <strong>Theme</strong>
              <small>{dark ? 'Evergreen dark theme' : 'Warm Ivory & Emerald light theme'}</small>
            </div>
            <Button variant="secondary" onClick={onToggleTheme}>
              {dark ? <Sun size={15} /> : <Moon size={15} />}
              {dark ? 'Switch to Light' : 'Switch to Dark'}
            </Button>
          </div>

          <label className="cl-setting-slider">
            <span>Editor font size · {font}px</span>
            <input
              aria-label="Editor size"
              type="range"
              min="12"
              max="24"
              value={font}
              onChange={e => onChangeFont(+e.target.value)}
            />
          </label>

          <div className="cl-setting-row">
            <label htmlFor="indent-select">
              <strong>Indent width</strong>
            </label>
            <select
              id="indent-select"
              aria-label="Indent width"
              value={tabSize}
              onChange={e => onChangeTabSize(+e.target.value)}
            >
              <option value="2">2 spaces</option>
              <option value="4">4 spaces</option>
            </select>
          </div>

          <label className="cl-checkbox-label">
            <input
              type="checkbox"
              checked={reducedMotion}
              onChange={e => onChangeReducedMotion(e.target.checked)}
            />
            Reduce motion &amp; step transfer animations
          </label>

          <pre className="cl-font-preview" style={{ fontSize: font }}>
            {`for n in numbers:\n${' '.repeat(tabSize)}total += n`}
          </pre>
        </section>

        {/* Runtime & Keyboard Reference */}
        <section className="cl-panel">
          <h2>Execution &amp; runtime guide</h2>
          <div className="cl-guide-copy">
            <h3>Real runtime</h3>
            <p>
              Python uses CPython 3.13 in a disposable WebAssembly worker. C and C++ use Clang and a WASI system library.
              {endpoint(false) ? ' Run uses the configured isolated service.' : ' Java compiles with javac and TeaVM in your browser.'}{' '}
              {endpoint(true) ? 'Debugger service configured.' : 'Detailed C, C++ and Java line-by-line tracing requires the debugger service.'}
            </p>
            <h3>Modes</h3>
            <p>
              <strong>Teacher · offline</strong> runs Python, Java, C and C++ entirely in your browser, with no account, server or network needed. Run and step-by-step Teaching use the same engine, so they show the same results. <strong>Server · disabled</strong> is reserved for a remote execution service and is not available yet.
            </p>
            <h3>Keyboard shortcuts</h3>
            <p>
              <kbd>Ctrl/⌘ K</kbd> opens Global Search. <kbd>Ctrl/⌘ Enter</kbd> visualizes in Code Lab. <kbd>Ctrl/⌘ S</kbd> saves draft. Outside inputs, <kbd>Space</kbd> toggles play and <kbd>←</kbd>/<kbd>→</kbd> step. <kbd>Esc</kbd> exits Focus mode.
            </p>
          </div>
          <div className="cl-guide-links">
            <Button variant="ghost" size="sm" onClick={() => navigateTo('/welcome')}>
              Open welcome setup
            </Button>
            <a className="cl-text-link" href="/classic.html">
              Classic V1/V2 workspace
            </a>
          </div>
        </section>
      </div>
    </div>
  )
}
