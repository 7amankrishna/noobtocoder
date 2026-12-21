import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Cloud, Eye, EyeOff, MailCheck } from 'lucide-react'
import { authenticate, enabled, hasGuestWork, retryWorkspace, useSyncStatus, WorkspaceLoadError } from './session'
import { learning } from './model'
import { BrandMark } from './components/ui/Primitives'
import { homeForRole } from './features/teacher/routes'
import { navigateTo } from './router'

const titles = {
  login: 'Welcome back.',
  signup: 'Create your account.',
  'forgot-password': 'Reset your password.'
}
type Mode = keyof typeof titles

export function authPage(): Mode | null {
  const key = location.hash.slice(2).split('/')[0]
  return Object.hasOwn(titles, key) ? (key as Mode) : null
}

function humanError(e: unknown) {
  if (e instanceof WorkspaceLoadError) e = e.cause
  const code = (e as { code?: string })?.code || ''
  if (/invalid-credential|user-not-found|wrong-password/.test(code)) {
    return 'We couldn’t sign you in. Check your email and password or reset your password.'
  }
  if (code === 'auth/email-already-in-use') {
    return 'This email is already registered. Log in or reset your password.'
  }
  if (code === 'auth/invalid-email') return 'Enter a valid email address.'
  if (/weak-password|password-does-not-meet-requirements/.test(code)) {
    return 'Try a stronger password with mixed letters, numbers and a symbol.'
  }
  if (code === 'auth/too-many-requests') return 'Too many attempts. Please wait before trying again.'
  if (code === 'auth/unauthorized-domain') {
    return `This domain (${location.hostname}) is not authorized in Firebase Authentication → Settings → Authorized domains.`
  }
  if (code === 'auth/operation-not-allowed') {
    return 'This sign-in provider is disabled in Firebase Authentication → Sign-in method.'
  }
  if (code === 'auth/account-exists-with-different-credential') {
    return 'An account already exists with this email using a different sign-in method. Sign in with email and password.'
  }
  if (code === 'permission-denied') {
    return 'Signed in, but Firestore denied profile access. Deploy firestore.rules to your Firebase project.'
  }
  if (/popup/.test(code)) return 'Google sign-in didn’t finish. Allow pop-ups and try again.'
  if (e instanceof Error && /^(Combined projects|Account created|Workspace too large)/.test(e.message)) return e.message
  return 'We couldn’t reach your account. Check your connection and try again.'
}

export function AccountLink({ mobile = false }: { mobile?: boolean }) {
  const state = useSyncStatus()
  if (learning.address) {
    return (
      <button className="syncLink" title={learning.address + ' · Manage account'} onClick={() => navigateTo('/settings')}>
        <Cloud size={15} />
        {state}
      </button>
    )
  }
  return (
    <div className={'authLinks ' + (mobile ? 'handheld' : '')}>
      <a href="#/login">Log in</a>
      <a href="#/signup">Sign up</a>
    </div>
  )
}

export default function Auth({ mode }: { mode: Mode }) {
  const signup = mode === 'signup'
  const forgot = mode === 'forgot-password'
  const [role, setRole] = useState<'student'|'teacher'>(() => learning.read('role') === 'teacher' ? 'teacher' : 'student')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [show, reveal] = useState(false)
  const [carry, copy] = useState(false)
  const [busy, wait] = useState(false)
  const [sent, confirm] = useState(false)
  const [error, fail] = useState('')
  const [workspacePending, setWorkspacePending] = useState(false)

  useEffect(() => {
    document.title = titles[mode] + ' · CodeLens'
    window.scrollTo(0, 0)
  }, [mode])

  const guest = hasGuestWork()

  async function submitForm(google = false) {
    if (busy || !enabled) return
    fail('')
    if (!google && signup && password !== repeat) {
      fail('Passwords don’t match. Please re-enter them.')
      return
    }
    wait(true)
    try {
      if (forgot) {
        const f = await import('./firebase')
        try {
          await f.reset(email.trim())
        } catch (e) {
          if ((e as { code?: string }).code !== 'auth/user-not-found') throw e
        }
        confirm(true)
      } else {
        await authenticate(google ? 'google' : signup ? 'signup' : 'login', email.trim(), password, carry, signup || google ? role : undefined)
        location.replace('#' + homeForRole(learning.read('role')))
      }
    } catch (e) {
      if (e instanceof WorkspaceLoadError) {
        setWorkspacePending(true)
        setPassword('')
        setRepeat('')
      }
      fail(humanError(e))
    } finally {
      wait(false)
    }
  }

  async function retryLoad(includeGuest = carry) {
    if (busy) return
    wait(true)
    fail('')
    try {
      await retryWorkspace(includeGuest)
      location.replace('#' + homeForRole(learning.read('role')))
    } catch (e) {
      fail(humanError(e))
    } finally {
      wait(false)
    }
  }

  async function endPendingSession() {
    if (busy) return
    wait(true)
    fail('')
    try {
      await window.accountSync.logout()
      setWorkspacePending(false)
    } catch (e) {
      fail(humanError(e))
    } finally {
      wait(false)
    }
  }

  return (
    <main className="access">
      <section className="accessForm">
        <a
          className="accessBrand"
          href="#/welcome"
          onClick={e => {
            e.preventDefault()
            navigateTo('/welcome')
          }}
        >
          <BrandMark size={26} />
          <span>CodeLens</span>
        </a>
        <div className="accessBody">
          {!workspacePending && <a
            className="backLink"
            href={forgot ? '#/login' : '#/home'}
            onClick={e => {
              e.preventDefault()
              navigateTo(forgot ? '/login' : '/home')
            }}
          >
            <ArrowLeft size={15} />
            {forgot ? 'Back to login' : 'Back to workspace'}
          </a>}
          {workspacePending ? (
            <div className="cl-sent-box">
              <Cloud size={32} />
              <h1>You’re signed in.</h1>
              <p>Your learning workspace couldn’t open. Your login is still active; retry without entering your password again.</p>
              {error && <p className="accessError" role="alert">{error}</p>}
              <div className="cl-sent-actions">
                <button type="button" className="cl-btn cl-btn-primary cl-btn-md" disabled={busy} onClick={() => retryLoad()}>
                  {busy ? 'Loading…' : 'Retry workspace'}
                </button>
                {carry && <button type="button" className="cl-btn cl-btn-secondary cl-btn-md" disabled={busy} onClick={() => {copy(false); void retryLoad(false)}}>
                  Retry without importing guest work
                </button>}
                <button type="button" className="cl-btn cl-btn-secondary cl-btn-md" disabled={busy} onClick={endPendingSession}>Sign out</button>
              </div>
            </div>
          ) : sent ? (
            <div role="status" className="cl-sent-box">
              <MailCheck size={32} />
              <h1>Check your inbox.</h1>
              <p>
                If an account exists for <strong>{email}</strong>, you’ll receive a password reset link. Check your spam folder too.
              </p>
              <div className="cl-sent-actions">
                <a
                  href="#/login"
                  className="cl-btn cl-btn-primary cl-btn-md"
                  onClick={e => {
                    e.preventDefault()
                    navigateTo('/login')
                  }}
                >
                  Return to login
                </a>
                <button type="button" className="cl-btn cl-btn-secondary cl-btn-md" onClick={() => confirm(false)}>
                  Use another email
                </button>
              </div>
            </div>
          ) : (
            <>
              <h1>{titles[mode]}</h1>
              <p>
                {forgot
                  ? 'Enter your account email and we’ll send you a reset link.'
                  : signup
                  ? role==='teacher' ? 'Manage classes, review code and track student progress.' : 'Save lessons, practice results and projects across your devices.'
                  : 'Log in to continue your lessons and open your saved projects.'}
              </p>
              {!enabled && (
                <p className="accessNotice" role="status">
                  Cloud accounts are unavailable on this build. You can keep learning on this device as a guest.
                </p>
              )}
              <form
                onSubmit={e => {
                  e.preventDefault()
                  submitForm()
                }}
              >
                <fieldset disabled={busy || !enabled}>
                  {signup && <div className="auth-role">
                    <label>Choose your workspace</label>
                    <div className="cl-segmented" role="group" aria-label="Workspace role">
                      {(['student','teacher'] as const).map(item => <button key={item} type="button" aria-pressed={role===item} onClick={()=>setRole(item)}>{item==='student'?'Student':'Teacher'}</button>)}
                    </div>
                  </div>}
                  <label htmlFor="email">Email address</label>
                  <input
                    autoComplete="email"
                    type="email"
                    required
                    id="email"
                    value={email}
                    placeholder="you@example.com"
                    onChange={e => setEmail(e.target.value)}
                  />
                  {!forgot && (
                    <>
                      <div className="accessRow">
                        <label htmlFor="password">Password</label>
                        {!signup && (
                          <a
                            href="#/forgot-password"
                            onClick={e => {
                              e.preventDefault()
                              navigateTo('/forgot-password')
                            }}
                          >
                            Forgot password?
                          </a>
                        )}
                      </div>
                      <div className="passField">
                        <input
                          id="password"
                          required
                          autoComplete={signup ? 'new-password' : 'current-password'}
                          minLength={signup ? 8 : 1}
                          type={show ? 'text' : 'password'}
                          value={password}
                          onChange={e => setPassword(e.target.value)}
                        />
                        <button type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => reveal(!show)}>
                          {show ? <EyeOff size={17} /> : <Eye size={17} />}
                        </button>
                      </div>
                      {signup && (
                        <>
                          <small>Use at least 8 characters.</small>
                          <label htmlFor="repeat">Confirm password</label>
                          <input
                            id="repeat"
                            required
                            type={show ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={repeat}
                            onChange={e => setRepeat(e.target.value)}
                          />
                        </>
                      )}
                      {guest && (
                        <label className="carry">
                          <input type="checkbox" checked={carry} onChange={e => copy(e.target.checked)} />
                          Copy this device’s guest progress, saved projects and non-conflicting editor drafts into my account.
                        </label>
                      )}
                    </>
                  )}
                  {error && (
                    <p className="accessError" role="alert">
                      {error}
                    </p>
                  )}
                  <button className="accessSubmit">
                    {busy ? 'Please wait…' : forgot ? 'Send reset link' : signup ? 'Create account' : 'Log in'}
                    <ArrowRight size={16} />
                  </button>
                  {!forgot && enabled && import.meta.env.VITE_FIREBASE_EMULATOR !== '1' && (
                    <button className="googleAccess" type="button" onClick={() => submitForm(true)}>
                      <span className="googleMark" aria-hidden="true">
                        G
                      </span>
                      Continue with Google
                    </button>
                  )}
                </fieldset>
              </form>
              {!forgot && (
                <p className="switchPage">
                  {signup ? 'Already have an account?' : 'New to CodeLens?'}{' '}
                  <a
                    href={signup ? '#/login' : '#/signup'}
                    onClick={e => {
                      e.preventDefault()
                      navigateTo(signup ? '/login' : '/signup')
                    }}
                  >
                    {signup ? 'Log in' : 'Sign up'}
                  </a>
                </p>
              )}
            </>
          )}
        </div>
        {!workspacePending && <a
          className="guestEntry"
          href="#/lab/syntax"
          onClick={e => {
            e.preventDefault()
            navigateTo('/lab/syntax')
          }}
        >
          Continue as guest <ArrowRight size={15} />
        </a>}
      </section>

      <aside className="accessAside" aria-label="Learning preview">
        <div>
          <small>PYTHON · LOOP WALKTHROUGH</small>
          <h2>
            Follow the code,
            <br />
            <em>one step at a time.</em>
          </h2>
          <div className="accessCode">
            <code>numbers = [2, 4, 6, 8]</code>
            <code>total = 0</code>
            <code>for n in numbers:</code>
            <code>    total += n</code>
          </div>
          <div className="accessTrace">
            {[2, 4, 6, 8].map((n, i) => (
              <span key={n} className={i === 1 ? 'current' : ''}>
                {n}
              </span>
            ))}
            <ArrowRight size={16} /> <b>total = 6</b>
          </div>
          <p>
            <Check size={15} /> Iteration 2 of 4 · Add 4 to the previous total of 2.
          </p>
        </div>
      </aside>
    </main>
  )
}
