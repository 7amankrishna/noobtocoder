import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, GitCompare } from 'lucide-react'
import { diffLines, files, labels, languages, learning, type Lang, type Program, type Recording } from '../../model'
import { example, topics } from '../../course'
import { submit } from '../../runtime'
import { DESIGN_THEME } from '../../design/theme'
import { Button, LanguageBadge } from '../ui/Primitives'

const CATALOG = [
  ['Absolute value', '-12', 'Return the distance from zero.', 'abs(x)', 'Math.abs(x)', 'abs(x)', 'std::abs(x)'],
  ['Square root', '81', 'Return the nonnegative square root.', 'math.sqrt(x)', 'Math.sqrt(x)', 'sqrt(x)', 'std::sqrt(x)'],
  ['Power', '3, 4', 'Raise x to the power y.', 'pow(x, y)', 'Math.pow(x, y)', 'pow(x, y)', 'std::pow(x, y)'],
  ['Minimum', '7, 3', 'Select the smaller argument.', 'min(x, y)', 'Math.min(x, y)', 'fmin(x, y)', 'std::min(x, y)'],
  ['Maximum', '8, 12', 'Select the larger argument.', 'max(x, y)', 'Math.max(x, y)', 'fmax(x, y)', 'std::max(x, y)'],
  ['Length', 'CodeLens', 'Count characters in an ASCII string.', 'len(x)', 'x.length()', 'strlen(x)', 'std::string(x).size()']
] as const

export function FunctionExplorerView({
  initialLang,
  onOpenInLab
}: {
  initialLang: Lang
  onOpenInLab: (p: Program) => void
}) {
  const [l, setL] = useState<Lang>(initialLang)
  const [i, pick] = useState(0)
  const [raw, setRaw] = useState<string>(CATALOG[0][1])
  const [filter, setFilter] = useState('')
  const [out, setOut] = useState('')
  const [busy, setBusy] = useState(false)
  const job = useRef<AbortController | null>(null)

  function clear() {
    job.current?.abort()
    setOut('')
    setBusy(false)
  }

  useEffect(() => () => job.current?.abort(), [])

  const row = CATALOG[i]
  const col = 3 + languages.indexOf(l)
  const text = i === 5
  const values = raw.split(',').map(s => s.trim())
  const valid = text
    ? /^[ -~]{0,100}$/.test(raw)
    : values.length === (i >= 2 ? 2 : 1) &&
      values.every(x => /^-?(0|[1-9]\d{0,4})$/.test(x)) &&
      (i !== 1 || +raw >= 0) &&
      (i !== 2 || (+values[1] >= 0 && +values[1] <= 12))
  const expr = row[col].replace(/\b[xy]\b/g, k => (text ? JSON.stringify(raw) : values[k === 'x' ? 0 : 1] || '0'))
  const source = {
    python: `import math\nprint(${expr})`,
    java: `public class Main {\n  public static void main(String[] args) {\n    System.out.println(${expr});\n  }\n}`,
    cpp: `#include <iostream>\n#include <algorithm>\n#include <string>\n#include <cmath>\nint main() {\n  std::cout << ${expr} << std::endl;\n}`,
    c: `#include <stdio.h>\n#include <stdlib.h>\n#include <math.h>\n#include <string.h>\nint main(void) {\n  printf("%g\\n", (double)(${expr}));\n  return 0;\n}`
  }[l]
  const program: Program = { language: l, source, input: '' }

  async function run() {
    clear()
    setBusy(true)
    const c = (job.current = new AbortController())
    try {
      const r = await submit(program, 'run', 'teaching', c.signal, setOut)
      if (!c.signal.aborted) setOut(r.error || r.output)
    } catch (e) {
      if (!c.signal.aborted) setOut(String(e))
    } finally {
      if (!c.signal.aborted) setBusy(false)
    }
  }

  return (
    <div className="cl-sublab-grid cl-functions-grid">
      <aside className="cl-sublab-sidebar">
        <label className="cl-field-label" htmlFor="fn-lang-select">Language</label>
        <select
          id="fn-lang-select"
          className="cl-select"
          aria-label="Function language"
          value={l}
          onChange={e => {
            clear()
            setL(e.target.value as Lang)
          }}
        >
          {languages.map(v => (
            <option key={v} value={v}>
              {labels[v]}
            </option>
          ))}
        </select>

        <input
          className="cl-input"
          placeholder="Find a function…"
          value={filter}
          onChange={e => setFilter(e.target.value)}
        />

        <div className="cl-sublab-list">
          {CATALOG.map(
            (r, j) =>
              (r[0] + r[col]).toLowerCase().includes(filter.toLowerCase()) && (
                <button
                  key={j}
                  type="button"
                  aria-pressed={i === j}
                  onClick={() => {
                    pick(j)
                    clear()
                    setRaw(r[1])
                  }}
                >
                  <span>{r[0]}</span>
                  <code>{r[col]}</code>
                </button>
              )
          )}
        </div>
      </aside>

      <article className="cl-sublab-main">
        <span className="cl-eyebrow">
          {labels[l]} / {row[0]}
        </span>
        <h2 className="cl-mono-title">{row[col]}</h2>
        <p className="cl-subtitle">{row[2]}</p>
        <pre className="cl-code-preview">{valid ? source : 'Check the arguments to continue.'}</pre>
        <Button variant="secondary" disabled={!valid} onClick={() => onOpenInLab(program)}>
          Open in Code Lab <ArrowRight size={15} />
        </Button>
      </article>

      <aside className="cl-sublab-runner">
        <h3>Try arguments</h3>
        <label className="cl-field-label" htmlFor="fn-arg-input">
          {text ? 'ASCII text' : i >= 2 ? 'Integers · x, y' : 'Integer · x'}
        </label>
        <input
          id="fn-arg-input"
          className="cl-input"
          value={raw}
          onChange={e => {
            clear()
            setRaw(e.target.value)
          }}
        />
        {!valid && (
          <p className="cl-text-error">
            {text
              ? 'Use up to 100 printable ASCII characters.'
              : 'Use up to five digits per integer. Square roots need a nonnegative value. Exponents range from 0 to 12.'}
          </p>
        )}
        <Button variant="primary" disabled={!valid || busy} onClick={run}>
          {busy ? 'Running…' : 'Run locally'}
        </Button>
        <div className="cl-runner-output">
          <small>Output</small>
          <pre aria-live="polite">{out || 'Run to view output.'}</pre>
        </div>
      </aside>
    </div>
  )
}

const STRUCTURE_MODES = ['Linked list', 'Stack', 'Queue', 'Binary search tree', 'Hash table', 'Graph'] as const
type Edge = [number, number]
type Snapshot = { data: number[]; edges: Edge[]; note: string; order: number[] }
const INITIAL_SNAPSHOT: Snapshot = { data: [], edges: [], note: 'Insert a value to begin.', order: [] }

function buildTree(data: number[]) {
  const edges: Edge[] = []
  const depth = new Map<number, number>()
  data.forEach(v => {
    let n = data[0]
    let d = 0
    while (n !== v) {
      const link = edges.find(([p, c]) => p === n && c < n === v < n)
      d++
      if (!link) {
        edges.push([n, v])
        break
      }
      n = link[1]
    }
    depth.set(v, d)
  })
  return { edges, depth }
}

const bucket = (v: number) => ((v % 7) + 7) % 7

export function StructuresLabView() {
  const [mode, setMode] = useState(0)
  const [value, setValue] = useState('')
  const [other, setOther] = useState('')
  const [steps, setSteps] = useState([INITIAL_SNAPSHOT])
  const [at, setAt] = useState(0)

  const { data, edges, note, order } = steps[at]
  const stack = mode === 1
  const queue = mode === 2
  const bst = mode === 3
  const hash = mode === 4
  const graph = mode === 5
  const x = Number(value)
  const y = Number(other)
  const valid = /^-?\d{1,3}$/.test(value)
  const sorted = data.slice().sort((a, b) => a - b)
  const t = buildTree(data)
  const links = bst ? t.edges : edges

  function record(nextNote: string, nextOrder: number[] = [], values = data, pairs = edges) {
    setSteps([...steps.slice(0, at + 1), { note: nextNote, order: nextOrder, data: values, edges: pairs }])
    setAt(at + 1)
  }

  const insertLabel = stack ? 'Push' : queue ? 'Enqueue' : 'Insert'
  const removeLabel = stack ? 'Pop' : queue ? 'Dequeue' : 'Delete'

  function add() {
    if (data.includes(x)) return record('Keys must be unique in this exercise.', [x])
    record(insertLabel + ' ' + x + (hash ? ' into bucket ' + bucket(x) : ''), [x], [...data, x])
  }

  function del() {
    const n = stack ? data[data.length - 1] : queue ? data[0] : x
    if (!data.includes(n)) return record(n + ' is absent.')
    const values = data.filter(k => k !== n)
    if (bst) {
      const sub = t.edges.filter(([p]) => p === n)
      if (sub.length === 2) {
        const next = sorted[sorted.indexOf(n) + 1]
        values.splice(values.indexOf(next), 1)
        values.splice(data.indexOf(n), 0, next)
      }
    }
    record(removeLabel + ' ' + n, [], values, edges.filter(e => !e.includes(n)))
  }

  function traverse(search = false) {
    let path = stack ? [...data].reverse() : bst ? sorted : hash ? [...data].sort((a, b) => bucket(a) - bucket(b)) : data
    if (graph) {
      const start = valid && data.includes(x) ? x : data[0]
      path = [start]
      for (const n of path) {
        for (const [a, b] of edges) {
          if (a === n && !path.includes(b)) path.push(b)
          if (b === n && !path.includes(a)) path.push(a)
        }
      }
    }
    if (search && bst) {
      path = []
      let n: number | undefined = data[0]
      while (n !== undefined) {
        path.push(n)
        if (n === x) break
        const current: number = n
        n = t.edges.find(([a, b]) => a === current && b < a === x < a)?.[1]
      }
    }
    if (search && hash) path = path.filter(v => bucket(v) === bucket(x))
    if (search && graph) path = [...data]
    const idx = path.indexOf(x)
    if (search && idx >= 0) path = path.slice(0, idx + 1)
    record(search ? (idx < 0 ? 'No match for ' : 'Found ') + x : graph ? 'Breadth-first traversal' : bst ? 'In-order traversal' : 'Traversal', path)
  }

  function cell(v: number) {
    return (
      <b key={v} className={order.includes(v) ? 'visited' : ''}>
        {v}
      </b>
    )
  }

  const point = (v: number) => {
    const a = (2 * Math.PI * data.indexOf(v)) / data.length
    return bst ? [34 + sorted.indexOf(v) * 56, 36 + 62 * t.depth.get(v)!] : [330 + 253 * Math.sin(a), 183 - 140 * Math.cos(a)]
  }

  return (
    <div className="cl-sublab-grid structureLab">
      <aside className="cl-sublab-sidebar">
        <div className="cl-sublab-list">
          {STRUCTURE_MODES.map((name, idx) => (
            <button
              key={name}
              type="button"
              aria-pressed={mode === idx}
              onClick={() => {
                setMode(idx)
                setSteps([INITIAL_SNAPSHOT])
                setAt(0)
                setValue('')
                setOther('')
              }}
            >
              {name}
            </button>
          ))}
        </div>
        <small className="cl-muted-note">Switching structures starts a fresh exercise.</small>
      </aside>

      <article className="cl-sublab-main cl-structure-main">
        <h2 className="cl-serif-heading">{STRUCTURE_MODES[mode]}</h2>
        <div className="cl-structure-controls">
          <input className="cl-input" aria-label="Integer key" placeholder="Key" value={value} onChange={e => setValue(e.target.value)} />
          <Button variant="primary" disabled={!valid || data.length >= 12} onClick={add}>
            {insertLabel}
          </Button>
          <Button variant="secondary" disabled={!data.length || (!valid && !stack && !queue)} onClick={del}>
            {removeLabel}
          </Button>
          <Button variant="secondary" disabled={!valid || !data.length} onClick={() => traverse(true)}>
            Search
          </Button>
          <Button variant="secondary" disabled={!data.length} onClick={() => traverse()}>
            {graph ? 'BFS' : 'Traverse'}
          </Button>
          {graph && (
            <>
              <input className="cl-input" aria-label="Second key" placeholder="To" value={other} onChange={e => setOther(e.target.value)} />
              <Button
                variant="secondary"
                disabled={!valid || !other || !data.includes(y) || !data.includes(x) || x === y}
                onClick={() => {
                  const existing = edges.find(e => e.includes(x) && e.includes(y))
                  record(
                    (existing ? 'Disconnect ' : 'Connect ') + x + ' and ' + y,
                    [x, y],
                    data,
                    existing ? edges.filter(e => e !== existing) : [...edges, [x, y]]
                  )
                }}
              >
                Toggle edge
              </Button>
            </>
          )}
        </div>

        <small className="cl-muted-note">
          Up to 12 unique integers from −999 to 999.{' '}
          {hash
            ? 'Bucket = key mod 7. Collisions use chaining.'
            : graph
            ? 'Use two existing keys for an undirected edge. BFS starts at the selected key or first vertex.'
            : ''}
        </small>

        <div className="structureCanvas">
          {!data.length ? (
            <p>Empty {STRUCTURE_MODES[mode].toLowerCase()}</p>
          ) : bst || graph ? (
            <svg viewBox={'0 0 690 ' + (bst ? 80 + Math.max(...t.depth.values()) * 62 : 366)}>
              {links.map(([a, b]) => (
                <line key={a + ':' + b} x1={point(a)[0]} y1={point(a)[1]} x2={point(b)[0]} y2={point(b)[1]} stroke="currentColor" />
              ))}
              {data.map(v => (
                <g key={v} transform={'translate(' + point(v).join(' ') + ')'}>
                  <circle
                    r="23"
                    fill={order.includes(v) ? DESIGN_THEME.viz.gold : 'var(--surface-sage-note)'}
                    stroke="currentColor"
                  />
                  <text textAnchor="middle" y="5" fill={order.includes(v) ? DESIGN_THEME.viz.goldInk : 'currentColor'}>
                    {v}
                  </text>
                </g>
              ))}
            </svg>
          ) : hash ? (
            <div>
              {Array.from({ length: 7 }, (_, i) => (
                <div className="chain" key={i}>
                  {i}
                  <ArrowRight size={14} />
                  {data.filter(v => bucket(v) === i).map(cell)}
                </div>
              ))}
            </div>
          ) : (
            <div className={'chain ' + (stack ? 'vertical' : '')}>
              {stack ? 'Top' : queue ? 'Front' : 'Head'}
              {(stack ? [...data].reverse() : data).map(v => (
                <span key={v}>
                  {!stack && <ArrowRight size={14} />}
                  {cell(v)}
                </span>
              ))}
              {stack ? 'Base' : queue ? 'Rear' : '→ null'}
            </div>
          )}
        </div>

        <p role="status" className="cl-structure-status">
          {note} {order.length > 1 && ' · ' + order.join(' → ')}
        </p>
        <div className="cl-structure-history">
          <Button variant="secondary" size="sm" disabled={!at} onClick={() => setAt(at - 1)}>
            Previous
          </Button>
          <span>
            Operation {at} / {steps.length - 1}
          </span>
          <Button variant="secondary" size="sm" disabled={at === steps.length - 1} onClick={() => setAt(at + 1)}>
            Next
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSteps([INITIAL_SNAPSHOT])
              setAt(0)
            }}
          >
            Reset
          </Button>
        </div>
      </article>
    </div>
  )
}

export function CompareLabView({
  currentProgram,
  onSelectLessonLanguage
}: {
  currentProgram: Program
  onSelectLessonLanguage: (l: Lang, lessonIdx: number) => void
}) {
  const [mode, setMode] = useState<'languages' | 'diff'>('languages')
  const [lessonIdx, setLessonIdx] = useState(() => Math.min(25, Math.max(0, Number(learning.read('resume:' + currentProgram.language)) || 0)))
  const [reports, setReports] = useState<Partial<Record<Lang, string>>>({})
  const [baselineIdx, setBaselineIdx] = useState<string>('-1')
  const [baselineCode, setBaselineCode] = useState(currentProgram.source)

  useEffect(() => {
    if (mode !== 'languages') return
    setReports({})
    const cleanup = languages.map(language => {
      const worker = new Worker('/worker.js')
      let finished = false
      function finish(text: string) {
        if (finished) return
        finished = true
        clearTimeout(id)
        worker.terminate()
        setReports(r => ({ ...r, [language]: text }))
      }
      const id = window.setTimeout(() => finish('Time limit reached'), 3000)
      worker.onerror = () => finish('Worker unavailable')
      worker.onmessage = ({ data: r }: { data: Recording }) => finish(r.error || r.output || 'No output')
      worker.postMessage({ language, source: example(language, lessonIdx), mode: 'run', input: '' })
      return () => {
        finished = true
        window.clearTimeout(id)
        worker.terminate()
      }
    })
    return () => cleanup.forEach(dispose => dispose())
  }, [lessonIdx, mode])

  useEffect(() => {
    if (baselineIdx === '-1') {
      setBaselineCode(example(currentProgram.language, lessonIdx))
    } else {
      const proj = learning.state.projects[Number(baselineIdx)]
      if (proj) setBaselineCode(proj.source)
    }
  }, [baselineIdx, currentProgram.language, lessonIdx])

  const diffRows = useMemo(() => {
    try {
      return { rows: diffLines(baselineCode, currentProgram.source), error: '' }
    } catch (e) {
      return { rows: [], error: e instanceof Error ? e.message : String(e) }
    }
  }, [baselineCode, currentProgram.source])

  return (
    <div className="cl-compare-page">
      <div className="cl-compare-bar">
        <div className="cl-segmented" role="tablist" aria-label="Comparison mode">
          <button type="button" role="tab" aria-selected={mode === 'languages'} onClick={() => setMode('languages')}>
            4-Language Side-by-Side
          </button>
          <button type="button" role="tab" aria-selected={mode === 'diff'} onClick={() => setMode('diff')}>
            <GitCompare size={14} /> Diff with Editor
          </button>
        </div>

        <label className="cl-inline-select">
          <span>Lesson</span>
          <select aria-label="Lesson to compare" value={lessonIdx} onChange={e => setLessonIdx(Number(e.target.value))}>
            {topics.map((t, i) => (
              <option key={t} value={i}>
                {i + 1}. {t}
              </option>
            ))}
          </select>
        </label>
      </div>

      {mode === 'languages' ? (
        <>
          <p className="cl-subtitle">
            Lesson examples executed independently in each language’s teaching interpreter. Select a language to open its guided lesson.
          </p>
          <div className="cl-compare-grid">
            {languages.map(l => (
              <article key={l} className="cl-compare-card">
                <div className="cl-compare-card-head">
                  <LanguageBadge lang={l} showLabel />
                  <Button variant="ghost" size="sm" onClick={() => onSelectLessonLanguage(l, lessonIdx)}>
                    Open {labels[l]} <ArrowRight size={14} />
                  </Button>
                </div>
                <pre className="cl-code-preview">{example(l, lessonIdx)}</pre>
                <div className="cl-compare-out">
                  <small>OUTPUT</small>
                  <pre className="answer">{reports[l] ?? 'Running…'}</pre>
                </div>
              </article>
            ))}
          </div>
        </>
      ) : (
        <div className="cl-diff-panel">
          <div className="cl-diff-controls">
            <label>
              Compare baseline
              <select
                aria-label="Baseline source"
                value={baselineIdx}
                onChange={e => setBaselineIdx(e.target.value)}
              >
                <option value="-1">Original lesson example ({labels[currentProgram.language]})</option>
                {learning.state.projects.map((p, idx) => (
                  <option key={idx} value={String(idx)}>
                    {p.name} · {labels[p.language]}
                  </option>
                ))}
              </select>
            </label>
            <div className="cl-diff-stats">
              {!diffRows.error && (
                <span>
                  +{diffRows.rows.filter(r => r[0] === '+').length} added · −{diffRows.rows.filter(r => r[0] === '-').length} removed ·{' '}
                  {files[currentProgram.language]}
                </span>
              )}
            </div>
          </div>

          <label className="cl-field-label" htmlFor="diff-baseline-input">Baseline code (editable)</label>
          <textarea
            id="diff-baseline-input"
            className="cl-code-textarea"
            rows={6}
            value={baselineCode}
            onChange={e => setBaselineCode(e.target.value)}
          />

          {diffRows.error ? (
            <p className="cl-text-error">{diffRows.error}</p>
          ) : (
            <pre className="cl-diff-view">
              {diffRows.rows.map(([sign, a, b, text], idx) => (
                <span key={idx} className={sign === '+' ? 'is-plus' : sign === '-' ? 'is-minus' : 'is-plain'}>
                  {String(a).padStart(3)} {String(b).padStart(3)} {sign} {text}
                </span>
              ))}
            </pre>
          )}
        </div>
      )}
    </div>
  )
}
