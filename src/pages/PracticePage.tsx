import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, CheckCircle2, Circle, Play, RotateCcw, ScanLine, Search } from 'lucide-react'
import { grade, harness, labels, languages, learning, tasks, type Lang, type Program } from '../model'
import { buildCurriculum } from '../config/curriculum'
import { topics } from '../course'
import { allowSend, submit } from '../runtime'
import { navigateTo } from '../router'
import { Button, LanguageBadge } from '../components/ui/Primitives'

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
      description: cp.why + ' ' + cp.challenge,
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

  const [selectedId, setSelectedId] = useState<string>(() => challengeId || items[0]?.id || 'task-0')
  useEffect(() => {
    if (challengeId) setSelectedId(challengeId)
  }, [challengeId])

  const activeItem = items.find(i => i.id === selectedId) || filtered[0] || items[0]
  const solvedCount = items.filter(i => i.solved).length

  return (
    <div className="cl-page cl-practice-page">
      <header className="cl-practice-header">
        <div>
          <span className="cl-eyebrow">PRACTICE &amp; CHECKPOINTS</span>
          <h1 className="cl-page-heading">Coding Practice</h1>
          <p className="cl-subtitle">
            {solvedCount} of {items.length} exercises completed in {labels[language]}. Write functions, run automated checks, and visualize traces.
          </p>
        </div>

        <div className="cl-practice-lang">
          <label htmlFor="practice-lang-select">Language</label>
          <select
            id="practice-lang-select"
            aria-label="Practice language"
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
      </header>

      {/* Filters Bar */}
      <div className="cl-practice-filters">
        <div className="cl-search-field">
          <Search size={15} />
          <input
            aria-label="Search challenges"
            placeholder="Search challenges…"
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
        </div>

        <select aria-label="Difficulty filter" value={difficulty} onChange={e => setDifficulty(e.target.value as Difficulty)}>
          {(['All', 'Foundations', 'Intermediate', 'Applied'] as const).map(d => (
            <option key={d} value={d}>
              Difficulty: {d}
            </option>
          ))}
        </select>

        <select aria-label="Topic filter" value={topicFilter} onChange={e => setTopicFilter(e.target.value)}>
          {topicOptions.map(t => (
            <option key={t} value={t}>
              Topic: {t}
            </option>
          ))}
        </select>

        <select aria-label="Status filter" value={statusFilter} onChange={e => setStatusFilter(e.target.value as 'all' | 'solved' | 'todo')}>
          <option value="all">All status</option>
          <option value="todo">Unfinished</option>
          <option value="solved">Completed</option>
        </select>
      </div>

      {/* Structured List + Integrated Workspace */}
      <div className="cl-practice-split">
        <aside className="cl-practice-list" aria-label="Challenge list">
          {filtered.length === 0 ? (
            <p className="cl-muted-note">No challenges match these filters.</p>
          ) : (
            filtered.map(item => (
              <button
                key={item.id}
                type="button"
                className={`cl-practice-row ${activeItem?.id === item.id ? 'is-selected' : ''}`}
                aria-current={activeItem?.id === item.id ? 'true' : undefined}
                onClick={() => {
                  setSelectedId(item.id)
                  navigateTo(`/practice/${item.id}`)
                }}
              >
                {item.solved ? (
                  <CheckCircle2 size={16} className="cl-icon-success" />
                ) : (
                  <Circle size={16} className="cl-icon-muted" />
                )}
                <div className="cl-practice-row-copy">
                  <strong>{item.title}</strong>
                  <small>
                    {item.difficulty} · {item.casesCount} tests
                    {item.attempts > 0 ? ` · ${item.attempts} tries` : ''}
                  </small>
                </div>
              </button>
            ))
          )}
        </aside>

        {activeItem && (
          <PracticeRunner
            key={`${activeItem.id}:${language}`}
            item={activeItem}
            language={language}
            onOpenInLab={onOpenInLab}
            onSolved={() => setRevision(r => r + 1)}
          />
        )}
      </div>
    </div>
  )
}

function PracticeRunner({
  item,
  language,
  onOpenInLab,
  onSolved
}: {
  item: PracticeItem
  language: Lang
  onOpenInLab: (p: Program) => void
  onSolved: () => void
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
  const abortRef = useRef<AbortController | null>(null)

  useEffect(() => () => abortRef.current?.abort(), [])

  function updateCode(next: string) {
    setCode(next)
    learning.write(draftKey, next)
    setResults([])
    setStatusMsg('')
  }

  async function runChecks() {
    if (isCheckpoint) {
      if (!allowSend(false)) return
      const controller = (abortRef.current = new AbortController())
      setBusy(true)
      setResults([])
      setStatusMsg('Running test suite…')
      const rows: { label: string; pass: boolean; detail: string }[] = []
      try {
        for (const c of curriculumEntry!.cases!) {
          if (controller.signal.aborted) return
          const r = await submit({ language, source: code, input: c.input }, 'run', 'teacher', controller.signal, () => {})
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
        setStatusMsg('All test cases passed. Progress updated.')
        onSolved()
      } catch (e) {
        setStatusMsg(String(e))
      } finally {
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
      learning.commit()
      document.dispatchEvent(new Event('lens-save'))
      setStatusMsg(allPass ? 'All cases passed. Your progress has been updated.' : 'Review the first mismatch and try again.')
      onSolved()
    } catch (e) {
      setStatusMsg(String(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="cl-practice-workspace" aria-label={item.title}>
      <div className="cl-practice-ws-head">
        <div>
          <div className="cl-practice-badges">
            <LanguageBadge lang={language} showLabel />
            <span className="cl-badge-subtle">{item.difficulty}</span>
            <span className="cl-badge-subtle">{item.topic}</span>
          </div>
          <h2 className="cl-serif-heading">{item.title}</h2>
        </div>

        {!isCheckpoint && taskRow && (
          <Button variant="ghost" size="sm" onClick={() => navigateTo(`/learn/${language}/${taskRow[1]}`)}>
            Review lesson <ArrowRight size={14} />
          </Button>
        )}
      </div>

      <div className="cl-callout-sage">
        <p>{item.description}</p>
      </div>

      {item.hint && (
        <details className="cl-expected-disclosure">
          <summary>Show hint</summary>
          <p>{item.hint}</p>
        </details>
      )}

      <div className="cl-practice-editor-wrap">
        <div className="cl-practice-editor-label">
          <label htmlFor="practice-code-box">
            {isCheckpoint ? `${labels[language]} program` : `${labels[language]} · Write the body of solve(n)`}
          </label>
          <button type="button" className="cl-text-link" onClick={() => updateCode(defaultCode)}>
            <RotateCcw size={13} /> Restore starter
          </button>
        </div>
        <textarea
          id="practice-code-box"
          className="cl-code-textarea"
          spellCheck={false}
          disabled={busy}
          rows={isCheckpoint ? 11 : 7}
          value={code}
          onChange={e => updateCode(e.target.value)}
        />
      </div>

      <div className="cl-practice-actions">
        <Button
          variant="primary"
          onClick={busy ? () => abortRef.current?.abort() : runChecks}
        >
          <Play size={14} /> {busy ? 'Stop checks' : `Run ${item.casesCount} checks`}
        </Button>
        <Button
          variant="secondary"
          disabled={busy}
          onClick={() => {
            if (isCheckpoint && curriculumEntry?.cases) {
              onOpenInLab({ language, source: code, input: curriculumEntry.cases[0].input })
            } else if (taskRow) {
              onOpenInLab({ name: item.title, language, source: harness(language, code, taskRow[4][0]), input: '' })
            }
          }}
        >
          <ScanLine size={15} /> Visualize in Code Lab
        </Button>
      </div>

      {statusMsg && (
        <p className="cl-practice-status" role="status">
          {statusMsg}
        </p>
      )}

      {results.length > 0 && (
        <div className="cl-test-results" aria-label="Test results">
          {results.map((r, idx) => (
            <div key={idx} className={`cl-test-row ${r.pass ? 'is-pass' : 'is-fail'}`}>
              <span className="cl-test-mark">{r.pass ? '✓' : '×'}</span>
              <strong>{r.label}</strong>
              <span>{r.detail}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
