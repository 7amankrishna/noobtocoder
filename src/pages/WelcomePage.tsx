import { useState } from 'react'
import { ArrowRight, Moon, Sun } from 'lucide-react'
import { labels, languages, learning, type Lang } from '../model'
import { homeForRole } from '../features/teacher/routes'
import { navigateTo } from '../router'
import { BrandMark, Button } from '../components/ui/Primitives'

export function WelcomePage({
  dark,
  onToggleTheme
}: {
  dark: boolean
  onToggleTheme: () => void
}) {
  const [step, setStep] = useState(0)
  const [position, setPosition] = useState(3)
  const [amount, setAmount] = useState(7)
  const [lang, setLang] = useState<Lang>(() => languages.find(v => v === learning.read('v2-lang')) || 'python')
  const [teacher, setTeacher] = useState(() => learning.read('role') === 'teacher')

  function finishOnboarding(targetPath: string) {
    learning.write('started', '1')
    navigateTo(targetPath)
  }

  return (
    <main className="cl-welcome-page">
      <header className="cl-welcome-header">
        <a
          href="#/"
          className="cl-welcome-brand"
          onClick={e => {
            e.preventDefault()
            finishOnboarding('/')
          }}
        >
          <BrandMark size={24} />
          <span>CodeLens</span>
        </a>
        <div className="cl-welcome-header-actions">
          {learning.address ? (
            <Button variant="ghost" size="sm" onClick={() => navigateTo('/settings')}>
              {learning.address}
            </Button>
          ) : (
            <Button variant="ghost" size="sm" onClick={() => navigateTo('/login')}>
              Log in
            </Button>
          )}
          <button type="button" className="cl-icon-btn" aria-label="Change theme" onClick={onToggleTheme}>
            {dark ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </div>
      </header>

      {step === 0 ? (
        <section className="cl-welcome-grid">
          <div className="cl-welcome-copy">
            <span className="cl-eyebrow">PROGRAMMING ATELIER</span>
            <h1 className="cl-hero-heading">
              Understand code.
              <br />
              <em>Not just syntax.</em>
            </h1>
            <p className="cl-welcome-lead">
              Follow every instruction, watch variables and memory evolve, and master Python, Java, C, and C++ in a calm, interactive studio.
            </p>
            <div className="cl-welcome-actions">
              <Button variant="gold" size="lg" onClick={() => setStep(1)}>
                Get started <ArrowRight size={17} />
              </Button>
              <Button variant="secondary" size="lg" onClick={() => finishOnboarding('/lab')}>
                Explore Code Lab
              </Button>
            </div>
            <div className="cl-welcome-links">
              <a
                href="#/learn"
                onClick={e => {
                  e.preventDefault()
                  finishOnboarding('/learn')
                }}
              >
                Browse curriculum
              </a>
              <span aria-hidden="true">·</span>
              <a
                href={learning.address ? '#/settings' : '#/login'}
                onClick={e => {
                  e.preventDefault()
                  navigateTo(learning.address ? '/settings' : '/login')
                }}
              >
                {learning.address ? 'Cloud workspace active' : 'Log in to sync progress'}
              </a>
            </div>
          </div>

          <div className="cl-welcome-demo">
            <div className="cl-demo-card">
              <div className="cl-demo-head">
                <small>PYTHON · STEP {position} / 3</small>
                <span className="cl-demo-status">
                  {position === 1 ? 'value = 4' : position === 2 ? `4 + ${amount} → ${4 + amount}` : `Output ${4 + amount}`}
                </span>
              </div>
              <pre className="cl-demo-code">
                {['value = 4', 'value += ' + amount, 'print(value)'].map((line, i) => (
                  <code key={i} aria-current={position === i + 1 ? 'step' : undefined}>
                    <span className="cl-demo-ln">{i + 1}</span>
                    {line}
                  </code>
                ))}
              </pre>
              <div className="cl-demo-controls">
                <Button variant="ghost" size="sm" disabled={position === 1} onClick={() => setPosition(position - 1)}>
                  Previous
                </Button>
                <Button variant="primary" size="sm" onClick={() => setPosition((position % 3) + 1)}>
                  {position === 3 ? 'Replay' : 'Next step'}
                </Button>
              </div>
            </div>

            <div className="cl-formula-bar">
              <div>
                <small>Input</small>
                <b>4</b>
              </div>
              <span aria-hidden="true">→</span>
              <div>
                <small>Logic</small>
                <button
                  type="button"
                  aria-label="Change the amount added"
                  onClick={() => setAmount((amount % 9) + 1)}
                >
                  + {amount}
                </button>
              </div>
              <span aria-hidden="true">→</span>
              <div>
                <small>Output</small>
                <b className="is-output">{4 + amount}</b>
              </div>
            </div>
            <small className="cl-demo-caption">Tap the middle block to change the increment.</small>
          </div>
        </section>
      ) : (
        <section className="cl-welcome-setup">
          <span className="cl-eyebrow">PERSONALIZE YOUR WORKSPACE</span>
          <h1 className="cl-page-heading">Make it your own.</h1>
          <p className="cl-subtitle">
            Choose your primary role and starting language. You can change both anytime in Settings.
          </p>

          <div className="cl-setup-group">
            <h2>Role</h2>
            <div className="cl-segmented" role="group" aria-label="Workspace role">
              {(['Student', 'Teacher'] as const).map((r, i) => (
                <button
                  key={r}
                  type="button"
                  aria-pressed={teacher === !!i}
                  onClick={() => {
                    setTeacher(!!i)
                    learning.write('role', r.toLowerCase())
                  }}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="cl-setup-group">
            <h2>Primary language</h2>
            <div className="cl-segmented" role="group" aria-label="Learning language">
              {languages.map(x => (
                <button
                  key={x}
                  type="button"
                  aria-pressed={lang === x}
                  onClick={() => {
                    setLang(x)
                    learning.write('v2-lang', x)
                  }}
                >
                  {labels[x]}
                </button>
              ))}
            </div>
          </div>

          <div className="cl-setup-actions">
            <Button variant="gold" size="lg" onClick={() => finishOnboarding(homeForRole(teacher?'teacher':'student'))}>
              Continue to workspace <ArrowRight size={17} />
            </Button>
          </div>
        </section>
      )}
    </main>
  )
}
