import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  ChevronRight,
  Lightbulb,
  PanelLeftClose,
  PanelLeftOpen,
  Play,
  ScanLine,
  Search
} from 'lucide-react'
import { badges, labels, languages, learning, routes, type Lang, type Program, type Recording } from '../model'
import { guidance, topics } from '../course'
import { buildCurriculum, CURRICULUM_STAGES, LANGUAGE_TRACKS } from '../config/curriculum'
import { allowSend, runtimeLabel, type Engine } from '../runtime'
import { useTrace } from '../useTrace'
import { navigateTo } from '../router'
import { Stage } from '../Stage'
import { Playback } from '../Playback'
import { TutorPanel } from '../components/lab/TutorPanel'
import { StandardInputPanel, useStandardInput } from '../components/lab/StandardInput'
import { Button, LanguageBadge, ProgressBar } from '../components/ui/Primitives'
import type { EditorHandle } from '../Editor'

const Editor = lazy(() => import('../Editor'))

interface LearnPageProps {
  language: Lang
  lessonId?: number
  engine: Engine
  tabSize: number
  onSelectLanguage: (lang: Lang) => void
  onOpenInLab: (program: Program, lessonIndex?: number) => void
}

export function LearnPage({
  language,
  lessonId,
  engine,
  tabSize,
  onSelectLanguage,
  onOpenInLab
}: LearnPageProps) {
  const [query, setQuery] = useState('')
  const [unfinishedOnly, setUnfinishedOnly] = useState(false)
  const [selectedEntry, setSelectedEntry] = useState<number | null>(null)
  const [revision, setRevision] = useState(0)
  const [showAchievements, setShowAchievements] = useState(false)
  const [goal, setGoal] = useState(() => learning.state.goal || 'Foundations')

  const entries = useMemo(() => buildCurriculum(language), [language])
  const allIds = useMemo(() => CURRICULUM_STAGES.flatMap(s => s[2]), [])
  const isDone = (id: number) => learning.read(`master:${language}:${id}`) === 'yes'
  const completedTotal = allIds.filter(isDone).length
  const guidedDone = topics.filter((_, idx) => isDone(idx)).length
  const nextId = allIds.find(id => !isDone(id)) ?? allIds[0]

  const filteredIds = useMemo(() => {
    const q = query.trim().toLowerCase()
    return allIds.filter(id => {
      if (unfinishedOnly && isDone(id)) return false
      if (!q) return true
      const row = entries[id]
      return (row.title + ' ' + row.why + ' ' + row.challenge + ' ' + row.stageTitle).toLowerCase().includes(q)
    })
  }, [allIds, entries, query, unfinishedOnly, language, revision])

  function toggleComplete(id: number) {
    const next = isDone(id) ? 'no' : 'yes'
    learning.write(`master:${language}:${id}`, next)
    if (id < 11) learning.write(`done:${id}`, next)
    document.dispatchEvent(new Event('lens-save'))
    setRevision(r => r + 1)
  }

  // Dedicated Lesson Workspace when a lessonId is in the URL
  if (lessonId !== undefined && topics[lessonId]) {
    return (
      <LessonWorkspace
        key={`${language}:${lessonId}`}
        language={language}
        lessonId={lessonId}
        engine={engine}
        tabSize={tabSize}
        isDone={isDone(lessonId)}
        onToggleComplete={() => toggleComplete(lessonId)}
        onSelectLesson={n => navigateTo(`/learn/${language}/${n}`)}
        onSelectLanguage={l => {
          onSelectLanguage(l)
          navigateTo(`/learn/${l}/${lessonId}`)
        }}
        onOpenInLab={onOpenInLab}
      />
    )
  }

  const activeId = selectedEntry !== null && filteredIds.includes(selectedEntry) ? selectedEntry : lessonId !== undefined && filteredIds.includes(lessonId) ? lessonId : filteredIds.includes(nextId) ? nextId : filteredIds[0]
  const activeItem = activeId !== undefined ? entries[activeId] : undefined
  const earnedBadges = badges(learning.state)

  return (
    <div className="cl-page cl-learn-overview">
      <header className="cl-learn-header">
        <div>
          <span className="cl-eyebrow">STRUCTURED CURRICULUM</span>
          <h1 className="cl-page-heading">Learn {labels[language]}</h1>
          <p className="cl-subtitle">{LANGUAGE_TRACKS[language]} · {guidedDone} of {topics.length} guided lessons and {completedTotal} of {allIds.length} total programs complete.</p>
        </div>

        <div className="cl-lang-switcher" role="tablist" aria-label="Choose programming language">
          {languages.map(l => (
            <button
              key={l}
              type="button"
              role="tab"
              aria-selected={language === l}
              className={`cl-lang-tab ${language === l ? 'is-active' : ''}`}
              onClick={() => {
                onSelectLanguage(l)
                setSelectedEntry(null)
                navigateTo(`/learn/${l}`)
              }}
            >
              <LanguageBadge lang={l} showLabel />
            </button>
          ))}
        </div>
      </header>

      {/* Summary & Goal Strip */}
      <section className="cl-learn-summary-bar">
        <div className="cl-learn-progress-wrap">
          <div className="cl-learn-progress-meta">
            <strong>{completedTotal} / {allIds.length} programs completed</strong>
            <div className="cl-learn-goal-pick">
              <label htmlFor="learn-goal-select">Study track</label>
              <select
                id="learn-goal-select"
                value={goal}
                onChange={e => {
                  const val = e.target.value
                  setGoal(val)
                  learning.state.goal = val
                  learning.commit()
                }}
              >
                {Object.keys(routes).map(name => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <ProgressBar value={completedTotal} max={allIds.length} label="Curriculum completion" />
        </div>

        <div className="cl-learn-summary-actions">
          <Button variant="secondary" size="sm" onClick={() => setShowAchievements(v => !v)}>
            <Award size={15} /> {earnedBadges.filter(b => b[2]).length}/{earnedBadges.length} milestones
          </Button>
          <Button
            variant="gold"
            onClick={() => {
              if (nextId < topics.length) navigateTo(`/learn/${language}/${nextId}`)
              else setSelectedEntry(nextId)
            }}
          >
            {completedTotal === allIds.length ? 'Review track' : 'Continue'} · {entries[nextId].title} <ArrowRight size={16} />
          </Button>
        </div>
      </section>

      {showAchievements && (
        <section className="cl-achievements-strip" aria-label="Learning milestones">
          {earnedBadges.map(([title, desc, earned]) => (
            <div key={title} className={`cl-milestone ${earned ? 'is-earned' : ''}`}>
              <span className="cl-milestone-mark">{earned ? <Check size={14} /> : '○'}</span>
              <div>
                <strong>{title}</strong>
                <small>{desc}</small>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Stage Roadmap Pills */}
      <div className="cl-stage-ribbon" aria-label="Curriculum stages">
        {CURRICULUM_STAGES.map(([stageName, , group], idx) => {
          const doneCount = group.filter(isDone).length
          const isCurrent = activeId !== undefined && group.includes(activeId)
          return (
            <button
              key={stageName}
              type="button"
              className={`cl-stage-pill ${isCurrent ? 'is-current' : ''}`}
              onClick={() => {
                setQuery('')
                setUnfinishedOnly(false)
                const firstPending = group.find(id => !isDone(id)) ?? group[0]
                setSelectedEntry(firstPending)
              }}
            >
              <span className="cl-stage-num">{doneCount === group.length ? <Check size={13} /> : idx + 1}</span>
              <div>
                <strong>{stageName}</strong>
                <small>{doneCount}/{group.length}</small>
              </div>
            </button>
          )
        })}
      </div>

      {/* Filter Toolbar */}
      <div className="cl-filter-row">
        <div className="cl-search-field">
          <Search size={15} />
          <input
            aria-label="Search curriculum"
            placeholder="Filter topics, syntax, or concepts…"
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
        </div>
        <label className="cl-checkbox-label">
          <input type="checkbox" checked={unfinishedOnly} onChange={e => setUnfinishedOnly(e.target.checked)} />
          Unfinished only
        </label>
      </div>

      {/* Two-Pane Curriculum Browser */}
      {!activeItem ? (
        <div className="cl-panel cl-empty-inline">
          <p>No matching curriculum topics.</p>
          <Button variant="secondary" size="sm" onClick={() => { setQuery(''); setUnfinishedOnly(false) }}>
            Reset filters
          </Button>
        </div>
      ) : (
        <div className="cl-curriculum-split">
          <aside className="cl-curriculum-tree" aria-label="Topic groups">
            {CURRICULUM_STAGES.map(([stageTitle, stageSub, group], stageIdx) => {
              const visible = group.filter(id => filteredIds.includes(id))
              if (!visible.length) return null
              const openByDefault = !!query || group.includes(activeItem.id)
              return (
                <details key={stageTitle} open={openByDefault} className="cl-stage-group">
                  <summary>
                    <span className="cl-stage-index">0{stageIdx + 1}</span>
                    <span className="cl-stage-name">{stageTitle}</span>
                    <span className="cl-stage-count">{group.filter(isDone).length}/{group.length}</span>
                  </summary>
                  <p className="cl-stage-sub">{stageSub}</p>
                  <div className="cl-stage-items">
                    {visible.map(id => (
                      <button
                        key={id}
                        type="button"
                        aria-current={activeItem.id === id ? 'step' : undefined}
                        className={activeItem.id === id ? 'is-selected' : ''}
                        onClick={() => setSelectedEntry(id)}
                      >
                        {isDone(id) ? <Check size={14} className="cl-icon-success" /> : <ChevronRight size={14} />}
                        <span>{entries[id].title}</span>
                      </button>
                    ))}
                  </div>
                </details>
              )
            })}
          </aside>

          <article className="cl-curriculum-preview">
            <div className="cl-preview-eyebrow">
              <span>{labels[language]} · {activeItem.stageTitle}</span>
              <span>{activeItem.isGuided ? 'Guided Lesson' : activeItem.cases ? 'Editable Checkpoint' : 'Specialist Example'}</span>
            </div>
            <h2 className="cl-serif-heading">{activeItem.title}</h2>
            <div className="cl-callout-sage">
              <p>{activeItem.why}</p>
            </div>

            <pre className="cl-code-preview">
              <code>{activeItem.code}</code>
            </pre>

            {activeItem.expected && (
              <details className="cl-expected-disclosure">
                <summary>Expected output</summary>
                <pre>{activeItem.expected}</pre>
              </details>
            )}

            <div className="cl-callout-sand">
              <strong>Try it yourself</strong>
              <p>{activeItem.challenge}</p>
            </div>

            <div className="cl-preview-actions">
              {activeItem.isGuided && (
                <Button variant="primary" onClick={() => navigateTo(`/learn/${language}/${activeItem.id}`)}>
                  Open guided lesson <ArrowRight size={15} />
                </Button>
              )}
              {activeItem.cases ? (
                <Button variant="primary" onClick={() => navigateTo(`/practice/checkpoint-${language}-${activeItem.id}`)}>
                  Open checkpoint in Practice <ArrowRight size={15} />
                </Button>
              ) : (
                <Button
                  variant={activeItem.isGuided ? 'secondary' : 'primary'}
                  onClick={() => onOpenInLab({ language, source: activeItem.code, input: '' })}
                >
                  Open in Code Lab <ArrowRight size={15} />
                </Button>
              )}
              <Button variant="secondary" onClick={() => toggleComplete(activeItem.id)}>
                {isDone(activeItem.id) ? '✓ Completed' : 'Mark complete'}
              </Button>
            </div>
          </article>
        </div>
      )}
    </div>
  )
}

function LessonWorkspace({
  language,
  lessonId,
  engine,
  tabSize,
  isDone,
  onToggleComplete,
  onSelectLesson,
  onSelectLanguage,
  onOpenInLab
}: {
  language: Lang
  lessonId: number
  engine: Engine
  tabSize: number
  isDone: boolean
  onToggleComplete: () => void
  onSelectLesson: (id: number) => void
  onSelectLanguage: (lang: Lang) => void
  onOpenInLab: (program: Program, lessonIndex?: number) => void
}) {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [tutorOpen, setTutorOpen] = useState(false)
  const [syllabusFilter, setSyllabusFilter] = useState('')
  const [guess, setGuess] = useState('')
  const [guessResult, setGuessResult] = useState('')
  const [program, setProgram] = useState<Program>(() => {
    const id = `course:${language}:${lessonId}`
    return {
      language,
      source: learning.read(id) ?? buildCurriculum(language)[lessonId].code,
      input: learning.read(id + ':input') ?? ''
    }
  })
  const [version, setVersion] = useState(0)
  const [grid, setGrid] = useState(false)
  const editorRef = useRef<EditorHandle>(null)
  const t = useTrace(engine)

  useEffect(() => {
    learning.write('resume:' + language, String(lessonId))
  }, [language, lessonId])

  const [explanation, experiment, practice, challenge] = guidance(language, lessonId)
  const lines = useMemo(() => program.source.split('\n'), [program.source])

  function handleEdit(nextSource: string) {
    const next = { ...program, source: nextSource }
    setProgram(next)
    t.clear()
    const id = `course:${language}:${lessonId}`
    learning.write(id, next.source)
    learning.write(id + ':input', next.input)
  }

  const input = useStandardInput(
    program, version,
    value => {
      t.clear()
      setProgram({ ...program, input: value })
      learning.write(`course:${language}:${lessonId}:input`, value)
    },
    (next: Program, mode: 'run' | 'trace', onFinish?: (r: Recording) => void) => {
      if (engine === 'server' && !allowSend(mode === 'trace')) return
      t.run(next, mode, onFinish)
    }
  )
  const startTrace = input.requestRun

  async function handlePredict(e: React.FormEvent) {
    e.preventDefault()
    startTrace('trace', result => {
      if (result.error) {
        setGuessResult(result.error)
        return
      }
      const first = result.output.split('\n')[0]
      setGuessResult(
        guess === first
          ? 'Correct. Follow the first print.'
          : `The first line is ${JSON.stringify(first)}. Inspect the reads before it.`
      )
    })
  }

  const filteredTopics = topics
    .map((title, idx) => ({ title, idx }))
    .filter(item => item.title.toLowerCase().includes(syllabusFilter.trim().toLowerCase()))

  return (
    <div className="cl-lesson-workspace">
      {/* Top Lesson Toolbar */}
      <div className="cl-lesson-toolbar">
        <div className="cl-lesson-toolbar-left">
          <Button variant="ghost" size="sm" onClick={() => navigateTo(`/learn/${language}`)}>
            <ArrowLeft size={15} /> Curriculum
          </Button>
          <button
            type="button"
            className="cl-icon-btn cl-desktop-only-btn"
            aria-label={sidebarOpen ? 'Collapse syllabus' : 'Expand syllabus'}
            onClick={() => setSidebarOpen(v => !v)}
          >
            {sidebarOpen ? <PanelLeftClose size={16} /> : <PanelLeftOpen size={16} />}
          </button>
          <select
            className="cl-select-compact"
            aria-label="Language"
            value={language}
            onChange={e => onSelectLanguage(e.target.value as Lang)}
          >
            {languages.map(l => (
              <option key={l} value={l}>
                {labels[l]}
              </option>
            ))}
          </select>
        </div>

        <div className="cl-lesson-toolbar-right">
          <Button variant="ghost" size="sm" onClick={() => navigateTo('/lab/compare')}>
            Compare languages
          </Button>
          <Button
            variant={tutorOpen ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setTutorOpen(v => !v)}
          >
            <Lightbulb size={15} /> {tutorOpen ? 'Hide Tutor' : 'Contextual Tutor'}
          </Button>
        </div>
      </div>

      <div className={`cl-lesson-grid ${sidebarOpen ? '' : 'is-sidebar-hidden'} ${tutorOpen ? 'has-tutor' : ''}`}>
        {/* Collapsible Left Curriculum Panel */}
        {sidebarOpen && (
          <aside className="cl-lesson-syllabus" aria-label="Lesson syllabus">
            <div className="cl-syllabus-head">
              <strong>{labels[language]} Track</strong>
              <small>
                {topics.filter((_, idx) => learning.read(`master:${language}:${idx}`) === 'yes').length} / {topics.length}
              </small>
            </div>
            <ProgressBar
              value={topics.filter((_, idx) => learning.read(`master:${language}:${idx}`) === 'yes').length}
              max={topics.length}
              label="Guided lessons progress"
            />

            <select
              className="cl-mobile-lesson-select"
              aria-label="Lesson"
              value={lessonId}
              onChange={e => onSelectLesson(Number(e.target.value))}
            >
              {topics.map((title, idx) => (
                <option key={idx} value={idx}>
                  {idx + 1}. {title}
                </option>
              ))}
            </select>

            <div className="cl-syllabus-search">
              <Search size={14} />
              <input
                aria-label="Filter lessons"
                placeholder="Find lesson…"
                value={syllabusFilter}
                onChange={e => setSyllabusFilter(e.target.value)}
              />
            </div>

            <div className="cl-syllabus-list">
              {filteredTopics.map(({ title, idx }) => {
                const done = learning.read(`master:${language}:${idx}`) === 'yes'
                return (
                  <button
                    key={title}
                    type="button"
                    aria-current={idx === lessonId ? 'step' : undefined}
                    className={idx === lessonId ? 'is-current' : ''}
                    onClick={() => onSelectLesson(idx)}
                  >
                    {done ? (
                      <Check size={14} className="cl-icon-success" />
                    ) : (
                      <span className="cl-lesson-num">{String(idx + 1).padStart(2, '0')}</span>
                    )}
                    <span>{title}</span>
                  </button>
                )
              })}
            </div>
          </aside>
        )}

        {/* Editorial Main Textbook Area */}
        <div className="cl-lesson-content">
          <article className="cl-textbook-article">
            <span className="cl-eyebrow">
              LESSON {String(lessonId + 1).padStart(2, '0')} / {labels[language].toUpperCase()}
            </span>
            <h1 className="cl-page-heading">{topics[lessonId]}</h1>

            <div className="cl-callout-sage">
              <p>{explanation}</p>
            </div>

            <div className="cl-lesson-notes-grid">
              <div className="cl-callout-sand">
                <strong>Experiment</strong>
                <p>{experiment} {practice}</p>
              </div>
              <div className="cl-callout-sand">
                <strong>Challenge</strong>
                <p>{challenge}</p>
              </div>
            </div>

            <form className="cl-predict-form" onSubmit={handlePredict}>
              <label htmlFor="guess">What will the first line print?</label>
              <div className="cl-predict-row">
                <input
                  id="guess"
                  className="cl-input"
                  value={guess}
                  onChange={e => setGuess(e.target.value)}
                  placeholder="Enter your prediction…"
                />
                <Button type="submit" variant="primary">
                  Check &amp; watch
                </Button>
              </div>
              {guessResult && (
                <p className="cl-predict-status" role="status">
                  {guessResult}
                </p>
              )}
            </form>
          </article>

          {/* Interactive Code & Execution Lab inside the lesson */}
          <section className="cl-lesson-sandbox" aria-label="Interactive example">
            <div className="cl-sandbox-bar">
              <span>Interactive example · {runtimeLabel(language)}</span>
              <div className="cl-sandbox-actions">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    const original = buildCurriculum(language)[lessonId].code
                    handleEdit(original)
                    setVersion(v => v + 1)
                  }}
                >
                  Reset example
                </Button>
                {input.required && (
                  <Button variant="ghost" size="sm" aria-controls="standard-input" onClick={input.focus}>
                    Input
                  </Button>
                )}
                <Button variant="secondary" size="sm" onClick={() => startTrace('run')}>
                  <Play size={14} /> Run
                </Button>
                <Button variant="primary" size="sm" onClick={() => startTrace('trace')}>
                  <ScanLine size={14} /> Visualize
                </Button>
              </div>
            </div>

            <StandardInputPanel input={input} />
            <div className="cl-lesson-panes">
              <div className="sourcePane">
                <Suspense fallback={<div className="loading">Loading editor…</div>}>
                  <Editor
                    ref={editorRef}
                    tabSize={tabSize}
                    key={`${language}:${lessonId}:${version}`}
                    source={program.source}
                    language={language}
                    line={t.s?.sourceLine || 0}
                    error={t.s?.eventType === 'error'}
                    points={t.points}
                    toggle={t.point}
                    onEdit={handleEdit}
                  />
                </Suspense>
              </div>

              <Stage
                source={program.source}
                walk={() => onOpenInLab(program, lessonId)}
                native={engine === 'server'}
                activeLine={lines[(t.s?.sourceLine || 0) - 1] || ''}
                t={t}
                pattern={false}
                grid={grid}
                setGrid={setGrid}
              />
            </div>

            <Playback t={t} start={() => startTrace('trace')} />
          </section>

          {/* Lesson Footer Navigation */}
          <footer className="cl-lesson-footer">
            <div className="cl-lesson-footer-left">
              <Button variant={isDone ? 'primary' : 'secondary'} onClick={onToggleComplete}>
                {isDone ? '✓ Completed' : 'Mark complete'}
              </Button>
              <Button variant="ghost" onClick={() => onOpenInLab(program, lessonId)}>
                Try in Code Lab <ArrowRight size={15} />
              </Button>
            </div>
            <div className="cl-lesson-footer-nav">
              {lessonId > 0 && (
                <Button variant="secondary" onClick={() => onSelectLesson(lessonId - 1)}>
                  <ArrowLeft size={15} /> Previous
                </Button>
              )}
              {lessonId < topics.length - 1 && (
                <Button variant="gold" onClick={() => onSelectLesson(lessonId + 1)}>
                  Next lesson <ArrowRight size={15} />
                </Button>
              )}
            </div>
          </footer>
        </div>

        {/* Optional Collapsible Contextual Tutor */}
        {tutorOpen && (
          <TutorPanel
            source={program.source}
            language={language}
            t={t}
            activeLine={lines[(t.s?.sourceLine || 0) - 1] || ''}
            contextKey={`lesson-${language}-${lessonId}`}
            onClose={() => setTutorOpen(false)}
          />
        )}
      </div>
    </div>
  )
}
