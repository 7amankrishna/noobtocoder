import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronRight, Circle, Play, RotateCcw, ScanLine, Search, SlidersHorizontal } from 'lucide-react'
import { grade, harness, labels, languages, learning, tasks, type Lang, type Program } from '../model'
import { buildCurriculum } from '../config/curriculum'
import { topics } from '../course'
import { allowSend, submit } from '../runtime'
import { navigateTo } from '../router'
import { Button, ProgressBar } from '../components/ui/Primitives'

import { usePreferences } from '../preferences'
import './practice.css'

const Editor = lazy(() => import('../Editor'))
const NO_POINTS: number[] = []

const DIFFICULTIES = ['Foundations', 'Intermediate', 'Applied'] as const
type Difficulty = 'All' | 'Foundations' | 'Intermediate' | 'Applied'

interface PracticeItem {
  id: string
  kind: 'challenge' | 'checkpoint'
  index: number
  title: string
  topic: string
  difficulty: Exclude<Difficulty, 'All'>
  description: string
  hint?: string
  casesCount: number
  solved: boolean
  attempts: number
}

export function PracticePage({
  language,
  challengeId,
  onSelectLanguage,
  onOpenInLab
}: {
  language: Lang
  challengeId?: string
  onSelectLanguage: (l: Lang) => void
  onOpenInLab: (p: Program) => void
}) {
  const [difficulty, setDifficulty] = useState<Difficulty>('All')
  const [topicFilter, setTopicFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState<'all' | 'solved' | 'todo'>('all')
  const [query, setQuery] = useState('')
  const [revision, setRevision] = useState(0)
  const [filtersOpen, setFiltersOpen] = useState(false)
  useEffect(() => {
    const refresh = () => setRevision(r => r + 1)
    document.addEventListener('lens-save', refresh)
    return () => document.removeEventListener('lens-save', refresh)
  }, [])

  const curriculum = useMemo(() => buildCurriculum(language), [language])
  const checkpoints = useMemo(() => curriculum.filter(c => !!c.cases?.length), [curriculum])

  const items = useMemo<PracticeItem[]>(() => {
    const core: PracticeItem[] = tasks.map((t, idx) => ({
      id: `task-${idx}`,
      kind: 'challenge',
      index: idx,
      title: t[0],
      topic: topics[t[1]] || 'Foundations',
      difficulty: idx < 4 ? 'Foundations' : idx < 8 ? 'Intermediate' : 'Applied',
      description: t[2],
      hint: t[3],
      casesCount: t[4].length,
      solved: learning.state.solved.includes(idx),
      attempts: learning.state.attempts[idx] || 0
    }))

    const specialist: PracticeItem[] = checkpoints.map(cp => ({
      id: `checkpoint-${language}-${cp.id}`,
      kind: 'checkpoint',
      index: cp.id,
      title: cp.title,
      topic: cp.stageTitle,
      difficulty: 'Applied',
      description: cp.challenge,
      hint: cp.why,
      casesCount: cp.cases!.length,
      solved: learning.read(`master:${language}:${cp.id}`) === 'yes',
      attempts: 0
    }))

    return [...core, ...specialist]
  }, [checkpoints, language, revision])

  const topicOptions = useMemo(() => ['All', ...new Set(items.map(i => i.topic))], [items])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter(item => {
      if (difficulty !== 'All' && item.difficulty !== difficulty) return false
      if (topicFilter !== 'All' && item.topic !== topicFilter) return false
      if (statusFilter === 'solved' && !item.solved) return false
      if (statusFilter === 'todo' && item.solved) return false
      if (q && !(item.title + ' ' + item.description + ' ' + item.topic).toLowerCase().includes(q)) return false
      return true
    })
  }, [items, difficulty, topicFilter, statusFilter, query])

  const activeItem = items.find(i => i.id === challengeId)
  const solvedCount = items.filter(i => i.solved).length
  const activeFilters = Number(difficulty !== 'All') + Number(topicFilter !== 'All') + Number(statusFilter !== 'all')
  const nextItem = activeItem && [...items.slice(items.indexOf(activeItem) + 1), ...items.slice(0, items.indexOf(activeItem))].find(i => !i.solved)
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (challengeId && !activeItem) navigateTo('/practice', true)
    if (activeItem) headingRef.current?.focus({ preventScroll: true })
  }, [challengeId, language, activeItem?.id])

  function clearFilters() {
    setDifficulty('All')
    setTopicFilter('All')
    setStatusFilter('all')
  }

  return (
    <div className={`cl-page cl-practice-page ${activeItem ? 'has-challenge' : ''}`}>
      <div className="practice-browser">
        <header className="practice-heading">
          <h1>Practice</h1>
          <select aria-label="Practice language" value={language} onChange={e => {
            onSelectLanguage(e.target.value as Lang)
            setTopicFilter('All')
            if (challengeId) navigateTo('/practice')
          }}>
            {languages.map(l => <option key={l} value={l}>{labels[l]}</option>)}
          </select>
        </header>
        <div className="practice-progress">
          <ProgressBar value={solvedCount} max={items.length} label="Exercises completed" />
          <span>{solvedCount} / {items.length} completed</span>
        </div>
        <div className="practice-toolbar">
          <div className="cl-search-field">
            <Search size={17} aria-hidden="true" />
            <input aria-label="Search challenges" placeholder="Search challenges…" value={query} onChange={e => setQuery(e.target.value)} />
          </div>
          <Button aria-expanded={filtersOpen} aria-controls="practice-filter-fields" onClick={() => setFiltersOpen(v => !v)}>
            <SlidersHorizontal size={17} /> Filters{activeFilters > 0 ? ` (${activeFilters})` : ''}
          </Button>
        </div>
        {filtersOpen && <div id="practice-filter-fields" className="practice-filter-fields">
          <label>Difficulty<select aria-label="Difficulty filter" value={difficulty} onChange={e => setDifficulty(e.target.value as Difficulty)}>
            {(['All', ...DIFFICULTIES] as const).map(d => <option key={d}>{d}</option>)}
          </select></label>
          <label>Topic<select aria-label="Topic filter" value={topicFilter} onChange={e => setTopicFilter(e.target.value)}>
            {topicOptions.map(t => <option key={t}>{t}</option>)}
          </select></label>
          <label>Status<select aria-label="Status filter" value={statusFilter} onChange={e => setStatusFilter(e.target.value as typeof statusFilter)}>
            <option value="all">All</option><option value="todo">Unfinished</option><option value="solved">Completed</option>
          </select></label>
          <Button variant="ghost" onClick={clearFilters} disabled={!activeFilters}>Clear filters</Button>
        </div>}
        <nav className="practice-list" aria-label="Challenge list">
          {filtered.length === 0 && <div className="practice-empty">
            <p>No challenges match your filters.</p>
            <Button onClick={() => { clearFilters(); setQuery('') }}>Show all challenges</Button>
          </div>}
          {DIFFICULTIES.map(level => {
            const group = filtered.filter(i => i.difficulty === level)
            if (!group.length) return null
            const topics = [...new Set(group.map(i => i.topic))]
            return <section className="practice-group" key={level}>
              <h2>{level} <span>{group.length}</span></h2>
              {topics.map(topic => <div key={topic} className="practice-topic">
                <h3>{topic}</h3>
                {group.filter(i => i.topic === topic).map(item => <button
                  key={item.id}
                  type="button"
                  className={`cl-practice-row ${activeItem?.id === item.id ? 'is-selected' : ''}`}
                  aria-current={activeItem?.id === item.id ? 'page' : undefined}
                  onClick={() => navigateTo(`/practice/${item.id}`)}
                >
                  {item.solved ? <CheckCircle2 size={19} className="cl-icon-success" aria-label="Completed" /> : <Circle size={19} className="cl-icon-muted" aria-label="Not completed" />}
                  <span className="cl-practice-row-copy">
                    <strong>{item.title}</strong>
                    <small>{item.casesCount} tests{item.attempts > 0 ? ` · ${item.attempts} attempts` : ''}</small>
                  </span>
                  <ChevronRight size={16} className="cl-icon-muted" aria-hidden="true" />
                </button>)}
              </div>)}
            </section>
          })}
        </nav>
      </div>
      {activeItem && <PracticeRunner
        key={`${activeItem.id}:${language}`}
        item={activeItem}
        language={language}
        headingRef={headingRef}
        position={items.indexOf(activeItem) + 1}
        total={items.length}
        nextId={nextItem?.id}
        onOpenInLab={onOpenInLab}
        onSolved={() => setRevision(r => r + 1)}
      />}
    </div>
  )
}

function PracticeRunner({
  item,
  language,
  onOpenInLab,
  onSolved, headingRef, position, total, nextId
}: {
  item: PracticeItem
  language: Lang
  onOpenInLab: (p: Program) => void
  onSolved: () => void
  headingRef: React.RefObject<HTMLHeadingElement | null>
  position: number
  total: number
  nextId?: string
}) {
  const isCheckpoint = item.kind === 'checkpoint'
  const curriculumEntry = useMemo(
    () => (isCheckpoint ? buildCurriculum(language)[item.index] : undefined),
    [isCheckpoint, language, item.index]
  )
  const taskRow = !isCheckpoint ? tasks[item.index] : undefined

  const draftKey = isCheckpoint ? `exercise:${language}:${item.title}` : `practice:${language}:${item.index}`
  const defaultCode = isCheckpoint
    ? curriculumEntry?.code || ''
    : language === 'python'
    ? 'return n'
    : 'return n;'

  const [code, setCode] = useState(() => learning.read(draftKey) ?? defaultCode)
  const [results, setResults] = useState<{ label: string; pass: boolean; detail: string }[]>([])
  const [statusMsg, setStatusMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [passed, setPassed] = useState(false)
  const [editorVersion, setEditorVersion] = useState(0)
  const { tabSize } = usePreferences()
  const workspaceRef = useRef<HTMLElement>(null)
  const runRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    const update = () => {
      const inset = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)
      workspaceRef.current?.style.setProperty('--practice-keyboard-inset', inset + 'px')
    }
    viewport.addEventListener('resize', update)
    viewport.addEventListener('scroll', update)
    update()
    return () => {
      viewport.removeEventListener('resize', update)
      viewport.removeEventListener('scroll', update)
    }
  }, [])
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault()
        runRef.current?.click()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])
  const abortRef = useRef<AbortController | null>(null)

  useEffect(() => () => abortRef.current?.abort(), [])

  function updateCode(next: string) {
    setPassed(false)
    setCode(next)
    learning.write(draftKey, next)
    setResults([])
    setStatusMsg('')
  }

  async function runChecks() {
    if (busy || !allowSend(false)) return
    setPassed(false)
    if (isCheckpoint) {
      const controller = (abortRef.current = new AbortController())
      setBusy(true)
      setResults([])
      setStatusMsg('Running test suite…')
      const rows: { label: string; pass: boolean; detail: string }[] = []
      try {
        for (const c of curriculumEntry!.cases!) {
          if (controller.signal.aborted) return
          const r = await submit({ language, source: code, input: c.input }, 'run', 'teacher', controller.signal, () => {})
          if (controller.signal.aborted) return
          const ok = !r.error && r.output === c.output
          rows.push({
            label: `Input ${c.input.trim() || '(empty)'}`,
            pass: ok,
            detail: ok ? 'Passed' : (r.error || `Expected ${JSON.stringify(c.output)}, got ${JSON.stringify(r.output)}`).slice(0, 320)
          })
          setResults([...rows])
          if (!ok) {
            setStatusMsg('Review the failing case and adjust your code.')
            return
          }
        }
        learning.write(`master:${language}:${item.index}`, 'yes')
        document.dispatchEvent(new Event('lens-save'))
        setPassed(true)
        setStatusMsg('All test cases passed. Progress updated.')
        onSolved()
      } catch (e) {
        if (!controller.signal.aborted) setStatusMsg(String(e))
      } finally {
        if (controller.signal.aborted) setStatusMsg('Tests stopped.')
        setBusy(false)
      }
      return
    }

    // Core 12 challenge runner (teaching worker)
    if (code.length > 12000) {
      setStatusMsg('Shorten your solution to 12,000 characters.')
      return
    }
    const controller = (abortRef.current = new AbortController())
    setBusy(true)
    setResults([])
    try {
      const inputs = taskRow![4]
      const rawResults: { error?: string; output?: string }[] = []
      for (const n of inputs) {
        if (controller.signal.aborted) return
        setStatusMsg(`Checking n = ${n}…`)
        const r = await submit({ language, source: harness(language, code, n), input: '' }, 'run', 'teacher', controller.signal, () => {})
        if (controller.signal.aborted) return
        rawResults.push(r)
        if (r.error) break
      }
      const padded = rawResults.concat(inputs.slice(rawResults.length).map(() => ({ error: 'Skipped after error' })))
      const graded = grade(item.index, padded)
      setResults(
        graded.map(g => ({
          label: `n = ${g.n}`,
          pass: g.pass,
          detail: g.pass ? `Returned ${g.want}` : `Expected ${g.want} · Got ${g.actual.slice(0, 160)}`
        }))
      )
      const s = learning.state
      s.attempts[item.index] = (s.attempts[item.index] || 0) + 1
      const allPass = graded.every(g => g.pass)
      if (allPass && !s.solved.includes(item.index)) s.solved.push(item.index)
      setPassed(allPass)
      learning.commit()
      document.dispatchEvent(new Event('lens-save'))
      setStatusMsg(allPass ? 'All cases passed. Your progress has been updated.' : 'Review the first mismatch and try again.')
      onSolved()
    } catch (e) {
      if (!controller.signal.aborted) setStatusMsg(String(e))
    } finally {
      if (controller.signal.aborted) setStatusMsg('Tests stopped.')
      setBusy(false)
    }
  }

  const examples = isCheckpoint
    ? (curriculumEntry?.cases || []).slice(0, 2)
    : taskRow![4].slice(0, 2).map(n => ({ input: `n = ${n}`, output: String(taskRow![5](n)) }))
  const reviewPath = `/learn/${language}/${isCheckpoint ? item.index : taskRow![1]}`

  return (
    <section ref={workspaceRef} className="cl-practice-workspace practice-task" aria-label={item.title}>
      <header className="practice-task-header">
        <button className="practice-back" type="button" onClick={() => navigateTo('/practice')}><ArrowLeft size={19}/> Practice</button>
        <span className="practice-task-position">{position} / {total}</span>
      </header>
      <div className="practice-problem">
        <h1 ref={headingRef} tabIndex={-1}>{item.title}</h1>
        <div className="practice-task-meta">
          <span>{item.difficulty} · {item.topic}</span>
          {item.solved && <span className="cl-icon-success"><CheckCircle2 size={15}/> Completed</span>}
        </div>
        <p>{item.description}</p>
        <h2>Examples</h2>
        <div className="practice-examples">
          {examples.map((example, index) => <div className="practice-example" key={index}>
            <div><span>Input</span><pre>{example.input || '(none)'}</pre></div>
            <div><span>Expected output</span><pre>{example.output || '(empty)'}</pre></div>
          </div>)}
        </div>
        {item.hint && <details className="practice-hint"><summary>Show hint</summary><p>{item.hint}</p></details>}
        <button className="practice-review" type="button" onClick={() => navigateTo(reviewPath)}>
          {isCheckpoint ? 'Review program' : 'Review lesson'} <ArrowRight size={15}/>
        </button>
      </div>
      <div className="practice-editor">
        <div className="cl-practice-editor-label">
          <span>{isCheckpoint ? `${labels[language]} program` : `${labels[language]} · Body of solve(n)`}</span>
          <button type="button" className="practice-reset" disabled={busy} onClick={() => {
            if (code !== defaultCode && !confirm('Restore starter code? Your current draft will be replaced.')) return
            updateCode(defaultCode)
            setEditorVersion(v => v + 1)
          }}><RotateCcw size={15}/> Reset</button>
        </div>
        <div id="practice-code-box" className="practice-editor-host">
          <Suspense fallback={<div className="cl-page-loading">Loading editor…</div>}>
            <Editor key={editorVersion} language={language} source={code} tabSize={tabSize} line={0} error={false} points={NO_POINTS} toggle={() => {}} onEdit={updateCode} readOnly={busy}/>
          </Suspense>
        </div>
      </div>

      <div className="cl-practice-actions practice-run-actions">
        <button ref={runRef} type="button" className="cl-btn cl-btn-primary cl-btn-md" title="Ctrl/⌘ + Enter" onClick={busy ? () => abortRef.current?.abort() : runChecks}>
          <Play size={16} /> {busy ? 'Stop tests' : 'Run Tests'}
        </button>
        <Button variant="secondary" disabled={busy} onClick={() => {
          if (isCheckpoint && curriculumEntry?.cases) onOpenInLab({ language, source: code, input: curriculumEntry.cases[0].input })
          else if (taskRow) onOpenInLab({ name: item.title, language, source: harness(language, code, taskRow[4][0]), input: '' })
        }}><ScanLine size={16}/> Visualize in Code Lab</Button>
      </div>
      {statusMsg && <p className="cl-practice-status" role="status">{statusMsg}</p>}
      {results.length > 0 && <div className="cl-test-results" aria-label="Test results">
        <h2>{results.filter(r => r.pass).length} / {item.casesCount} tests passed</h2>
        {results.map((r, idx) => <div key={idx} className={`cl-test-row ${r.pass ? 'is-pass' : 'is-fail'}`}>
          <span className="cl-test-mark" aria-label={r.pass ? 'Pass' : 'Fail'}>{r.pass ? '✓' : '×'}</span>
          <strong>{r.label}</strong><span>{r.detail}</span>
        </div>)}
      </div>}
      {passed && <Button className="practice-next" variant="primary" onClick={() => navigateTo(nextId ? '/practice/' + nextId : '/practice')}>
        {nextId ? 'Next challenge' : 'Back to challenges'} <ArrowRight size={16}/>
      </Button>}
    </section>
  )
}
