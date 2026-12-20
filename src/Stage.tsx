import { useState, useEffect, useRef, useLayoutEffect, useMemo } from 'react'
import { ArrowRight, History, Layers, Printer, CornerDownLeft, Grid2x2, X, Lightbulb } from 'lucide-react'
import { usePreferences } from './preferences'
import { type Trace } from './useTrace'
import { explain, format, typeOf, correction, type Frame, type Value, type Step } from './model'
import { DESIGN_THEME } from './design/theme'
import { BrandMark } from './components/ui/Primitives'

function Cells({ value, index }: { value: Value[]; index?: number }) {
  return (
    <span className="cells">
      {value.map((v, i) =>
        Array.isArray(v) ? (
          <Cells key={i} value={v} index={index} />
        ) : (
          <span key={i} className={index === i ? 'touched' : ''}>
            <b>{format(v)}</b>
            <small>{i}</small>
          </span>
        )
      )}
    </span>
  )
}

function Structure({ vars: v }: { vars: Frame['vars'] }) {
  const { queue, front, rear, stack, count, seen, fromNode, toNode, node, low, high, data } = v
  if (Array.isArray(seen) && seen.length > 0 && seen.length <= 12 && Array.isArray(fromNode) && Array.isArray(toNode) && fromNode.length === toNode.length) {
    const points = seen.map((_, i) => {
      const a = (i * 2 * Math.PI) / seen.length - Math.PI / 2
      return [145 + 99 * Math.cos(a), 85 + 63 * Math.sin(a)]
    })
    return (
      <svg className="graph" role="img" aria-label="Directed graph, filled nodes have been discovered" viewBox="0 0 290 170">
        <defs>
          <marker id="tip" orient="auto" markerWidth="7" markerHeight="7" refX="6" refY="3">
            <path d="M0 0L6 3L0 6Z" fill="currentColor" />
          </marker>
        </defs>
        {fromNode.map((x, i) => {
          const y = toNode[i]
          if (typeof x !== 'number' || typeof y !== 'number' || !points[x] || !points[y]) return null
          const [a, b] = points[x]
          const [c, d] = points[y]
          const theta = Math.atan2(d - b, c - a)
          return x === y ? (
            <circle key={i} cx={a + 14} cy={b - 10} r={11} stroke="currentColor" fill="none" />
          ) : (
            <line
              key={i}
              x1={a}
              y1={b}
              x2={c - 19 * Math.cos(theta)}
              y2={d - 19 * Math.sin(theta)}
              stroke={v.edge === i ? 'var(--accent-gold)' : 'currentColor'}
              strokeWidth={1.7}
              markerEnd="url(#tip)"
            />
          )
        })}
        {points.map(([x, y], i) => (
          <g key={i}>
            <circle
              cx={x}
              cy={y}
              r="16"
              fill={node === i ? DESIGN_THEME.viz.gold : seen[i] ? 'var(--accent-primary)' : 'var(--surface-elevated)'}
              stroke="currentColor"
            />
            <text
              x={x}
              y={y + 5}
              textAnchor="middle"
              fill={node === i ? DESIGN_THEME.viz.goldInk : seen[i] ? 'var(--text-on-emerald)' : 'currentColor'}
            >
              {i}
            </text>
          </g>
        ))}
      </svg>
    )
  }
  if (Array.isArray(queue) && typeof front === 'number' && typeof rear === 'number' && front >= 0 && rear >= front && rear <= queue.length) {
    return (
      <div className="links">
        <small>front</small>
        {queue.slice(front, rear).map((x, i) => (
          <b key={i + front}>{format(x)}</b>
        ))}
        <small>{front === rear ? 'empty' : '← rear'}</small>
      </div>
    )
  }
  if (Array.isArray(stack) && typeof count === 'number' && count >= 0 && count <= stack.length) {
    return (
      <div className="links">
        <small>base</small>
        {stack.slice(0, count).map((x, i) => (
          <b className={i === count - 1 ? 'hot' : ''} key={i}>
            {format(x)}
          </b>
        ))}
        <small>{count ? '← top' : 'empty'}</small>
      </div>
    )
  }
  if (Array.isArray(data) && typeof low === 'number' && typeof high === 'number' && low >= 0 && high < data.length) {
    return (
      <div className="links">
        <small>Search</small>
        {data.map((x, i) => (
          <b key={i} style={{ opacity: i < low || i > high ? 0.35 : 1 }} className={i === v.mid ? 'hot' : ''}>
            {format(x)}
          </b>
        ))}
      </div>
    )
  }
  return null
}

function Links({ vars: v }: { vars: Frame['vars'] }) {
  const { data, next, left, right, head, node } = v
  if (!Array.isArray(data)) return null
  if (Array.isArray(next) && typeof head === 'number') {
    let k: Value = head
    const path = new Set<number>()
    while (typeof k === 'number' && Number.isInteger(k) && k >= 0 && k < data.length && !path.has(k)) {
      path.add(k)
      k = next[k]
    }
    return (
      <div className="links">
        <small>head</small>
        {[...path].map(i => (
          <span key={i}>
            <ArrowRight size={15} />
            <b className={i === node ? 'hot' : ''}>
              {format(data[i])}
              <small>#{i}</small>
            </b>
          </span>
        ))}
        <ArrowRight size={15} />
        {k === -1 ? 'null' : typeof k === 'number' && path.has(k) ? '↩ #' + k : 'invalid'}
      </div>
    )
  }
  if (Array.isArray(left) && Array.isArray(right)) {
    return (
      <div className="links">
        {data.map((n, i) => (
          <span key={i}>
            <b>
              #{i} · {format(n)}
              <small>
                L {format(left[i])} / R {format(right[i])}
              </small>
            </b>
          </span>
        ))}
      </div>
    )
  }
  return null
}

function HistoryList({ t, id, name }: { t: Trace; id: number; name: string }) {
  const rows = useMemo(() => {
    let last: string | undefined
    return t.events.flatMap(e => {
      const frame = e.stackFrames.find(f => f.id === id)
      if (!frame || !Object.hasOwn(frame.vars, name)) return []
      const value = format(frame.vars[name])
      if (value === last) return []
      last = value
      return [{ at: e.step, value, line: e.sourceLine }]
    })
  }, [t.events, id, name])
  return (
    <div className="changes">
      {rows.map(r => (
        <button key={r.at} type="button" onClick={() => t.jump(r.at)} className={r.at <= t.at ? 'past' : ''}>
          Step {r.at} · L{r.line} <b>{r.value}</b>
        </button>
      ))}
    </div>
  )
}

function Grid({ t }: { t: Trace }) {
  const rows = t.output.split('\n')
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (el) {
      el.scrollTop = el.scrollHeight
      el.scrollLeft = el.scrollWidth
    }
  }, [t.output])
  const chunk = t.s?.stdoutDelta || ''
  const tail = chunk.endsWith('\n') ? chunk.slice(0, -1) : chunk
  return (
    <>
      <div className="paperGrid" ref={ref}>
        {rows.map((line, i) => (
          <div key={i}>
            {[...line].map((ch, k) => (
              <span
                key={k}
                style={
                  i === rows.length - (chunk.endsWith('\n') ? 2 : 1) && k >= line.length - tail.length
                    ? { animationDelay: (k - line.length + tail.length) * Math.min(85, 480 / (tail.length * t.speed)) + 'ms' }
                    : undefined
                }
                className={ch === ' ' ? 'space' : ''}
              >
                {ch === ' ' ? '·' : ch}
              </span>
            ))}
            {i < rows.length - 1 ? <CornerDownLeft size={14} /> : <i />}
          </div>
        ))}
      </div>
      <small>
        Next · row {rows.length}, column {[...rows.at(-1)!].length + 1} &nbsp; · = space &nbsp; ↵ = newline
      </small>
    </>
  )
}

function flow(s: Step, speed: number) {
  const get = (sel: string) => document.querySelector<HTMLElement>(sel)
  const card = (name?: string) => name && get('[data-variable="' + CSS.escape(name) + '"] .bigValue')
  const active = get('.cm-line.executing')
  const op = get('.operation')
  const printing = !!s.stdoutDelta
  const start = card(s.from) || (active?.offsetWidth ? active : get('.mobileLine')) || op
  const end = printing ? get('[data-origin="' + s.step + '"]') : card(s.variable?.name) || op
  const label = printing
    ? s.stdoutDelta.replace(/\n/g, '↵').replace(/ /g, '·')
    : s.variable
    ? format(s.variable.currentValue)
    : s.from
    ? format(s.stackFrames.at(-1)?.vars[s.from])
    : ''
  if (!label || !start || !end || start === end || speed >= 8 || matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'off') return
  const a = start.getBoundingClientRect()
  const b = end.getBoundingClientRect()
  if (!b.width) return
  const chip = document.createElement('span')
  chip.className = 'transfer'
  chip.textContent = label.slice(0, 18)
  document.body.append(chip)
  const x = a.width ? a.x + Math.min(145, a.width / 2) : b.x + b.width / 2
  const y = a.height ? a.y + a.height / 2 : b.y - 65
  const dx = b.x + Math.min(64, b.width / 2) - x
  const dy = b.y + b.height / 2 - y
  const pos = (n: number, r = 0) => `translate(${x + dx * n}px,${y + dy * n - r}px) translate(-50%,-50%)`
  const duration = Math.min(950, (s.eventType === 'read' ? 395 : 575) / speed)
  const arrival = printing ? end.animate([{ opacity: 0 }, { opacity: 0, offset: 0.67 }, { opacity: 1 }], duration) : null
  const anim = chip.animate(
    [
      { transform: pos(0), opacity: 0 },
      { transform: pos(0.12, 9), opacity: 1, offset: 0.15 },
      { transform: pos(0.56, 26), opacity: 1 },
      { transform: pos(1), opacity: 0 }
    ],
    { duration, easing: 'ease-in-out' }
  )
  anim.onfinish = () => chip.remove()
  return () => {
    anim.cancel()
    arrival?.cancel()
    chip.remove()
  }
}

export type StageTab = 'execution' | 'variables' | 'memory' | 'output'

export function Stage({
  source,
  walk,
  t,
  pattern,
  grid,
  setGrid,
  activeLine,
  native,
  forcedTab,
  compact = false
}: {
  source: string
  walk: () => void
  t: Trace
  native: boolean
  activeLine: string
  pattern: boolean
  grid: boolean
  setGrid: (b: boolean) => void
  forcedTab?: StageTab
  compact?: boolean
}) {
  const { s, at, events, total, index, output } = t
  const [view, setView] = useState<StageTab>('execution')
  const { explanationLevel } = usePreferences()
  const [level, setLevel] = useState<number>(explanationLevel)
  const [history, inspect] = useState<{ id: number; name: string } | null>(null)
  const frame = s?.stackFrames.at(-1)
  const values = frame?.vars || {}
  const op = s?.operation
  const hot = s?.variable?.name || s?.access?.name || s?.from
  const [predict, setPredict] = useState(false)
  const [guess, answer] = useState('')
  const [feedback, note] = useState('')
  const last = useRef(0)
  const tape = useRef<HTMLPreElement>(null)
  const previous = events[at - 2]
  const error = s?.eventType === 'error' || (t.data.error && at === total) ? t.data.error : ''
  const next = events.find((e, i) => i >= at && e.stdoutDelta)

  const activeView: StageTab = forcedTab || view
  const showGrid = grid && activeView !== 'output'

  useEffect(() => {
    inspect(null)
    setView('execution')
  }, [events])

  useEffect(() => {
    setPredict(false)
    note('')
    answer('')
  }, [at, events])

  useLayoutEffect(() => {
    const el = tape.current
    if (el) {
      el.scrollTop = el.scrollHeight
      el.scrollLeft = el.scrollWidth
    }
    const forward = at === last.current + 1
    last.current = at
    if (forward && s) return flow(s, t.speed)
  }, [at, events])

  const delta = s?.variable
  const pass = s?.loops.at(-1)
  const match = pass && source.split('\n')[pass.line - 1]?.match(/^\s*for\s+(\w+)\s+in\s+(\w+)\s*:/)
  const list = match && values[match[2]]
  const position = pass && match && Array.isArray(list) && list[pass.iteration - 1] === values[match[1]] ? pass.iteration - 1 : undefined
  const plus = activeLine.trim().match(/^(\w+)\s*\+=\s*(\w+)$/)
  const before = delta?.previousValue
  const term = plus && values[plus[2]]
  const sum = plus && delta?.name === plus[1] && typeof before === 'number' && typeof term === 'number' && before + term === delta.currentValue
  const count = index.counts[at] ?? 0
  const parts = useMemo(
    () =>
      index.prints.slice(0, count).map(p => (
        <span
          key={p.at}
          role="button"
          tabIndex={0}
          onKeyDown={e => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              e.stopPropagation()
              t.jump(p.at)
            }
          }}
          data-origin={p.at}
          title={(p.line ? 'Jump to line ' + p.line + ', step ' : 'Jump to output step ') + p.at}
          onClick={() => t.jump(p.at)}
        >
          {p.text}
        </span>
      )),
    [index, count]
  )

  const operation = sum ? (
    <>
      {before} + {term} <ArrowRight size={16} /> <b>{format(delta?.currentValue)}</b>
    </>
  ) : op ? (
    <>
      {format(op.a)} {op.op} {format(op.b)} <ArrowRight size={16} /> <b>{format(op.result)}</b>
    </>
  ) : delta ? (
    <>
      {delta.name} ← <b>{format(delta.currentValue)}</b>
    </>
  ) : s?.eventType === 'output' ? (
    <>
      print <ArrowRight size={16} /> <b>{format(s.stdoutDelta)}</b>
    </>
  ) : (
    s?.explanation
  )

  return (
    <section className={`stage ${compact ? 'cl-stage-compact' : ''}`} data-view={activeView} aria-label="Execution visualization">
      {!compact && !!s?.sourceLine && (
        <code className="mobileLine">
          {s.sourceLine}  {activeLine.trim()}
        </code>
      )}

      <div className="stageTabs">
        {([
          ['execution', 'Execution'],
          ['variables', 'Variables'],
          ['memory', 'Memory'],
          ['output', 'Output']
        ] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={activeView === key && !showGrid}
            onClick={() => {
              setView(key)
              setGrid(false)
              inspect(null)
            }}
          >
            {label}
          </button>
        ))}

        <button
          type="button"
          title="Toggle output grid"
          aria-label="Pattern grid"
          aria-pressed={grid}
          onClick={() => {
            setView('execution')
            setGrid(!grid)
            inspect(null)
          }}
        >
          <Grid2x2 size={16} />
          {pattern ? 'Pattern' : 'Grid'}
        </button>
      </div>

      {compact && activeView !== 'output' && (
        <div className="cl-stage-current">
          <div><span>Current statement</span><span>{s?.sourceLine ? 'Line ' + s.sourceLine : 'Ready'}</span></div>
          <code>{activeLine.trim() || 'Choose Visualize to trace your program.'}</code>
        </div>
      )}
      {compact && !forcedTab && (
        <label className="cl-stage-mobile-view">
          View
          <select aria-label="Visualization view" value={showGrid ? 'grid' : view} onChange={e => {
            setGrid(e.target.value === 'grid')
            setView(e.target.value === 'grid' ? 'execution' : e.target.value as StageTab)
            inspect(null)
          }}>
            <option value="execution">Execution</option>
            <option value="variables">Variables</option>
            <option value="memory">Memory</option>
            <option value="output">Output</option>
            <option value="grid">{pattern ? 'Pattern' : 'Output grid'}</option>
          </select>
        </label>
      )}
      <div className="canvas">
        <div className="scope">
          <span>
            <Layers size={15} />
            {native ? 'Runtime · ' : ''}
            {frame?.name || (native ? 'Output' : 'main')}
          </span>
          {s?.loops.map(l => (
            <button
              key={l.id}
              type="button"
              onClick={() =>
                t.jump(
                  events.find(
                    e => e.eventType === 'iteration' && e.loops.at(-1)?.id === l.id && e.loops.at(-1)?.iteration === l.iteration
                  )?.step || at
                )
              }
            >
              L{l.line} · Pass {l.iteration}
              {l.counter && l.counter in values ? ' · ' + l.counter + ' = ' + format(values[l.counter]) : ''}
            </button>
          ))}
        </div>

        <div className="inventory">
          {showGrid ? (
            <Grid t={t} />
          ) : activeView === 'memory' ? (
            <Memory
              frames={s?.stackFrames || []}
              native={native}
              inspect={(name, id) => {
                t.pause()
                inspect({ name, id })
              }}
            />
          ) : activeView === 'output' ? (
            <div className="cl-stage-output-focus">
              <div className="cl-stage-output-card">
                <small>Standard output stream</small>
                <pre data-testid={activeView === 'output' ? undefined : 'output-preview'}>{total ? parts : output || 'No output emitted yet.'}</pre>
              </div>
              {t.data.diagnostics && <pre className="cl-stage-diag">{t.data.diagnostics}</pre>}
            </div>
          ) : (
            <>
              {activeView === 'execution' && (
                <>
                  <Weighted frames={s?.stackFrames || []} />
                  <Structure vars={values} />
                  <Links vars={values} />
                </>
              )}

              <div className="blocks">
                {Object.entries(values).map(([name, v]) => (
                  <button
                    type="button"
                    className={'slot ' + (hot === name || s?.access?.name === name ? 'hot' : '')}
                    data-variable={name}
                    key={frame?.id + ':' + name}
                    title={'Inspect ' + name + ' history'}
                    onClick={() => {
                      t.pause()
                      inspect({ name, id: frame!.id })
                    }}
                  >
                    <span className="varhead">
                      {name}
                      <small>{frame?.types?.[name] || typeOf(v)}</small>
                    </span>
                    <span className="bigValue" key={format(v)}>
                      {Array.isArray(v) ? (
                        <Cells value={v} index={s?.access?.name === name ? s.access.index : match?.[2] === name ? position : undefined} />
                      ) : (
                        format(v)
                      )}
                    </span>
                    {delta?.name === name && delta?.previousValue !== undefined && (
                      <small className="old">was {format(delta.previousValue)}</small>
                    )}
                  </button>
                ))}
              </div>

              {!Object.keys(values).length && !s && !error && !output && (
                <div className="ready">
                  <BrandMark size={34} />
                  <b>{t.busy ? t.phase : total ? 'Ready for the first step' : 'See your code in motion'}</b>
                  <span>{total ? 'Press play or step forward.' : 'Choose Visualize to follow each operation.'}</span>
                  {!total && !t.busy && (
                    <button type="button" className="tryLoop" onClick={walk}>
                      Explore a Python loop <ArrowRight size={15} />
                    </button>
                  )}
                </div>
              )}

              {s && activeView === 'execution' && (
                <div key={at} className="operation">
                  {operation}
                  {sum && <small>Store the result in {delta?.name}</small>}
                </div>
              )}

              {activeView === 'variables' && Object.keys(values).length === 0 && (
                <p className="cl-muted-empty">No local variables in scope at this step.</p>
              )}
            </>
          )}
        </div>

        {history && (
          <aside className="history">
            <div>
              <History size={16} />
              <b>{history.name} · changes</b>
              <button type="button" onClick={() => inspect(null)} aria-label="Close history">
                <X size={16} />
              </button>
            </div>
            {typeof values[history.name] === 'string' && <Cells value={[...String(values[history.name])]} />}
            <HistoryList t={t} {...history} />
          </aside>
        )}
      </div>

      <div className={'explanation ' + (error ? 'problem' : '')}>
        <div>
          <Lightbulb size={16} />
          <strong>What’s happening?</strong>
          <select aria-label="Explanation level" value={level} onChange={e => setLevel(+e.target.value)}>
            {['Beginner', 'Intermediate', 'Advanced'].map((x, i) => (
              <option key={x} value={i}>
                {x}
              </option>
            ))}
          </select>
        </div>
        <p>
          {error ? (
            <>
              <span className="diagnostic">{error}</span> {correction(error)}
            </>
          ) : s ? (
            <>
              {s.eventType === 'update' && previous?.operation && level === 0 ? previous.explanation + '. ' : ''}
              {explain(s, level)}
            </>
          ) : t.busy ? (
            t.phase
          ) : total ? (
            'Start the trace to see the first instruction.'
          ) : (
            'Edit the code, then run it for output or visualize each step.'
          )}
        </p>
      </div>

      {t.data.notice && <div className="traceNote">{t.data.notice}</div>}
      {t.data.diagnostics && t.data.diagnostics !== error && (
        <details className="traceNote">
          <summary>Standard error &amp; compiler warnings</summary>
          <pre>{t.data.diagnostics}</pre>
        </details>
      )}

      <section className="console">
        <div className="consoleBar">
          <Printer size={15} />
          <b>Output</b>
          {next && (
            <button
              type="button"
              onClick={() => {
                t.pause()
                setPredict(!predict)
              }}
            >
              Predict next print
            </button>
          )}
        </div>
        {predict && next ? (
          <form
            onSubmit={e => {
              e.preventDefault()
              note(
                guess === next.stdoutDelta.replace(/\n$/, '')
                  ? 'Correct!'
                  : (next.sourceLine ? 'Actual text at line ' + next.sourceLine + ' is ' : 'Actual text is ') + format(next.stdoutDelta)
              )
            }}
          >
            <input aria-label="Prediction" placeholder="Text before newline" value={guess} onChange={e => answer(e.target.value)} />
            <button type="submit">Check</button>
            <span>{feedback}</span>
          </form>
        ) : (
          <pre ref={tape} data-testid="output">
            {total ? parts : output}
          </pre>
        )}
      </section>
    </section>
  )
}

function Weighted({ frames }: { frames: Frame[] }) {
  const { graph, dist, node, heap } = Object.assign(Object.create(null), ...frames.map(f => f.vars))
  if (!graph || !dist || typeof graph !== 'object' || typeof dist !== 'object' || Array.isArray(graph)) return null
  const names = Object.keys(graph)
  if (names.length < 2 || names.length > 7 || names.some(k => k.length > 3 || !Array.isArray(graph[k]) || !(k in dist))) return null
  const points = names.map((_, i) => [158 - 123 * Math.cos((i * 2 * Math.PI) / names.length), 90 - 66 * Math.sin((i * 2 * Math.PI) / names.length)])
  const edges: [number, number, number][] = []
  for (const [i, k] of names.entries()) {
    for (const pair of graph[k]) {
      if (!Array.isArray(pair) || typeof pair[1] !== 'number') return null
      const j = names.indexOf(pair[0])
      if (j < 0 || !graph[pair[0]].some((v: Value) => Array.isArray(v) && v[0] === k && v[1] === pair[1])) return null
      if (j > i) edges.push([i, j, pair[1]])
    }
  }
  return (
    <div className="weighted">
      <svg viewBox="0 0 316 180" aria-label="Weighted graph">
        {edges.map(([i, j, w], k) => {
          const [x, y] = points[i]
          const [a, b] = points[j]
          return (
            <g key={k}>
              <path d={'M' + x + ' ' + y + 'L' + a + ' ' + b} stroke="currentColor" />
              <text x={(x + a) / 2} y={(y + b) / 2 + 4}>
                {w}
              </text>
            </g>
          )
        })}
        {points.map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r={18} stroke="currentColor" fill={names[i] === node ? DESIGN_THEME.viz.gold : 'var(--surface-sage-note)'} />
            <text x={x} y={y + 5}>
              {names[i]}
            </text>
          </g>
        ))}
      </svg>
      <div>
        <b>Distance</b>
        {names.map(k => (
          <code key={k}>
            {k} → {format(dist[k])}
          </code>
        ))}
        <small>Heap · {format(heap)}</small>
      </div>
    </div>
  )
}

function Memory({ frames, native, inspect }: { frames: Frame[]; native: boolean; inspect: (name: string, id: number) => void }) {
  const objects = new Map<string, { value: Value; names: string[] }>()
  for (const f of frames) {
    for (const [name, value] of Object.entries(f.vars)) {
      const ref = f.refs?.[name]
      if (!ref) continue
      if (!objects.has(ref)) objects.set(ref, { value, names: [] })
      objects.get(ref)!.names.push(name)
    }
  }
  return (
    <div className="frames memoryMap">
      <small>
        {native
          ? 'Debugger samples · reference IDs identify objects in this run. Only & labels denote observed addresses.'
          : 'Logical values by scope · call frames & object references'}
      </small>
      {!frames.length && <p>Visualize a program to inspect recorded stack frames and memory.</p>}
      {frames
        .slice()
        .reverse()
        .map(f => (
          <div key={f.id}>
            <strong>
              Frame {f.id} · {f.name}
            </strong>
            {Object.entries(f.vars).map(([name, v]) => (
              <button key={name} type="button" onClick={() => inspect(name, f.id)}>
                <code>{name}</code>
                <small>{f.types?.[name] || typeOf(v)}</small>
                <ArrowRight size={14} />
                <code>{f.refs?.[name] ? 'ref ' + f.refs[name] : format(v)}</code>
              </button>
            ))}
          </div>
        ))}
      {objects.size > 0 && <strong>Referenced objects</strong>}
      {[...objects].map(([ref, o]) => (
        <div key={ref}>
          <small>
            ref {ref} · {o.names.join(', ')}
          </small>
          {Array.isArray(o.value) ? <Cells value={o.value} /> : <code>{format(o.value)}</code>}
        </div>
      ))}
    </div>
  )
}
