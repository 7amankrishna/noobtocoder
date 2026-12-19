/**
 * ExerciseCard — interactive renderers for the twelve CodeLook exercise
 * formats. Pure presentation + answer collection; grading and feedback
 * live in the LessonPlayer.
 */
import { useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, Bug } from 'lucide-react'
import type { Exercise, Lang } from '../types'
import { FORMAT_LABELS } from '../types'
import { normalize, seedFromId, shuffleWithSeed, type CheckResult, type ExerciseAnswer } from '../grading'

const KEYS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']

export interface ExerciseCardProps {
  exercise: Exercise
  lang: Lang
  answer: ExerciseAnswer | null
  checked: boolean
  result: CheckResult | null
  onAnswer: (a: ExerciseAnswer) => void
  /** Code-format support: source edits + per-case run state from the player. */
  caseStates?: ('pass' | 'fail' | 'idle')[]
}

export function ExerciseCard({ exercise, lang, answer, checked, result, onAnswer, caseStates }: ExerciseCardProps) {
  return (
    <section className="ck-exercise">
      <header className="ck-ex-head">
        <span className="ck-chip ck-chip-outline">{FORMAT_LABELS[exercise.format]}</span>
        <span className="ck-level">Level {exercise.level}</span>
        <span className="ck-spacer" />
        {exercise.tags?.map(t => (
          <span key={t} className="ck-chip">{t}</span>
        ))}
      </header>
      <h2>{exercise.prompt}</h2>
      <Body exercise={exercise} lang={lang} answer={answer} checked={checked} result={result} onAnswer={onAnswer} caseStates={caseStates} />
    </section>
  )
}

type BodyProps = Omit<ExerciseCardProps, 'exercise'> & { exercise: Exercise }

function Body(props: BodyProps) {
  const { exercise } = props
  switch (exercise.format) {
    case 'quiz':
    case 'compare':
      return <ChoiceBody {...props} options={exercise.options} correct={exercise.answer} />
    case 'predict':
    case 'recursion':
      return <PredictBody {...props} />
    case 'arrange':
    case 'pseudocode':
      return <ArrangeBody {...props} />
    case 'debug':
      return <DebugBody {...props} />
    case 'trace':
      return <TraceBody {...props} />
    case 'fill':
      return <FillBody {...props} />
    case 'match':
      return <MatchBody {...props} />
    case 'code':
      return <CodeBody {...props} />
    case 'explain':
      return <ExplainBody {...props} />
    default:
      return null
  }
}

/* ---------------- choice options ---------------- */

function OptionRows({
  options,
  selected,
  correct,
  checked,
  onSelect
}: {
  options: string[]
  selected: number | null
  correct: number
  checked: boolean
  onSelect: (i: number) => void
}) {
  return (
    <div className="ck-options" role="radiogroup">
      {options.map((opt, i) => {
        let cls = 'ck-option'
        if (!checked && selected === i) cls += ' is-selected'
        if (checked && i === correct) cls += ' is-correct'
        if (checked && selected === i && i !== correct) cls += ' is-wrong'
        return (
          <button key={i} type="button" className={cls} role="radio" aria-checked={selected === i} disabled={checked} onClick={() => onSelect(i)}>
            <span className="ck-key">{KEYS[i] ?? i + 1}</span>
            <span>{opt}</span>
          </button>
        )
      })}
    </div>
  )
}

function ChoiceBody(props: BodyProps & { options: string[]; correct: number }) {
  const sel = props.answer?.kind === 'choice' ? props.answer.index : null
  return (
    <>
      {props.exercise.format === 'compare' && (
        <CompareBlocks a={props.exercise.a} b={props.exercise.b} />
      )}
      <OptionRows options={props.options} selected={sel} correct={props.correct} checked={props.checked} onSelect={i => props.onAnswer({ kind: 'choice', index: i })} />
    </>
  )
}

function CompareBlocks({ a, b }: { a: { label: string; code: string }; b: { label: string; code: string } }) {
  return (
    <div style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
      {[a, b].map(x => (
        <div key={x.label} className="ck-code-block">
          <span className="ck-code-lang">{x.label}</span>
          <pre>{x.code}</pre>
        </div>
      ))}
    </div>
  )
}

/* ---------------- predict / recursion ---------------- */

function PredictBody(props: BodyProps) {
  const ex = props.exercise
  if (ex.format !== 'predict' && ex.format !== 'recursion') return null
  const textVal = props.answer?.kind === 'text' ? props.answer.text : ''
  return (
    <>
      {ex.format === 'recursion' && <p className="ck-prompt-extra">Follow each call down to the base case, then unwind.</p>}
      <div className="ck-code-block">
        <span className="ck-code-lang">{(ex.format === 'predict' && ex.language) || props.lang}</span>
        <pre>{ex.code}</pre>
      </div>
      {ex.choices ? (
        <OptionRows
          options={ex.choices}
          selected={props.answer?.kind === 'choice' ? props.answer.index : textVal ? ex.choices.findIndex(c => normalize(c) === normalize(textVal)) : null}
          correct={ex.choices.findIndex(c => normalize(c) === normalize(ex.answer))}
          checked={props.checked}
          onSelect={i => props.onAnswer({ kind: 'choice', index: i })}
        />
      ) : (
        <textarea
          className="ck-text-answer"
          placeholder="Type the exact output…"
          value={textVal}
          disabled={props.checked}
          onChange={e => props.onAnswer({ kind: 'text', text: e.target.value })}
          rows={3}
        />
      )}
    </>
  )
}

/* ---------------- arrange / pseudocode ---------------- */

function ArrangeBody(props: BodyProps) {
  const ex = props.exercise
  if (ex.format !== 'arrange' && ex.format !== 'pseudocode') return null
  const seed = useMemo(() => seedFromId(ex.id), [ex.id])
  const initial = useMemo(() => {
    let order = shuffleWithSeed(ex.lines.map((_, i) => i), seed)
    if (order.every((v, i) => v === i) && ex.lines.length > 1) order = [order[1], order[0], ...order.slice(2)]
    return order
  }, [ex.lines, seed])
  const placed: number[] = props.answer?.kind === 'order' ? props.answer.order : initial

  // Publish the initial order once so Check can see it even if untouched.
  useEffect(() => {
    if (!props.checked && props.answer?.kind !== 'order') props.onAnswer({ kind: 'order', order: initial })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ex.id])

  function move(from: number, to: number) {
    if (props.checked || to < 0 || to >= placed.length) return
    const next = placed.slice()
    const [x] = next.splice(from, 1)
    next.splice(to, 0, x)
    props.onAnswer({ kind: 'order', order: next })
  }

  return (
    <>
      {ex.format === 'pseudocode' && (
        <div className="ck-code-block" style={{ background: 'var(--ck-stone-deep)', color: 'var(--ck-ink)' }}>
          <span className="ck-code-lang" style={{ color: 'var(--ck-ink-soft)' }}>Pseudocode</span>
          <pre>{ex.pseudo.join('\n')}</pre>
        </div>
      )}
      <p className="ck-prompt-extra">Move the lines into the right order.</p>
      <div className="ck-lines">
        {placed.map((lineIdx, pos) => {
          const correctPos = props.checked && lineIdx === pos
          return (
            <div key={lineIdx} className={`ck-line-row ${props.checked && !correctPos ? 'is-off' : ''}`} style={props.checked && correctPos ? { borderColor: 'var(--ck-good)' } : undefined}>
              <button type="button" className="ck-move" aria-label="Move up" disabled={props.checked || pos === 0} onClick={() => move(pos, pos - 1)}>
                <ArrowUp size={15} />
              </button>
              <button type="button" className="ck-move" aria-label="Move down" disabled={props.checked || pos === placed.length - 1} onClick={() => move(pos, pos + 1)}>
                <ArrowDown size={15} />
              </button>
              <pre>{ex.lines[lineIdx]}</pre>
            </div>
          )
        })}
      </div>
    </>
  )
}

/* ---------------- debug ---------------- */

function DebugBody(props: BodyProps) {
  const ex = props.exercise
  if (ex.format !== 'debug') return null
  const lines = ex.code.split('\n')
  const sel = props.answer?.kind === 'debug' ? props.answer : null
  return (
    <>
      <div className="ck-code-block">
        <span className="ck-code-lang"><Bug size={11} style={{ verticalAlign: -1 }} /> find the bug</span>
        <pre>
          {lines.map((l, i) => (
            <div key={i} style={props.checked && i + 1 === ex.bugLine ? { background: 'rgba(205,183,125,0.22)', borderRadius: 4 } : undefined}>
              <span style={{ opacity: 0.45, display: 'inline-block', width: '2.2em' }}>{i + 1}</span>
              {l || ' '}
            </div>
          ))}
        </pre>
      </div>
      <p className="ck-prompt-extra">Which line holds the bug?</p>
      <div className="ck-line-choices">
        {ex.lineChoices.map(n => {
          let cls = 'ck-line-choice'
          if (!props.checked && sel?.line === n) cls += ' is-selected'
          if (props.checked && n === ex.bugLine) cls += ' is-correct'
          if (props.checked && sel?.line === n && n !== ex.bugLine) cls += ' is-wrong'
          return (
            <button key={n} type="button" className={cls} disabled={props.checked} onClick={() => props.onAnswer({ kind: 'debug', line: n, reason: sel?.reason ?? -1 })}>
              <b>LINE {n}</b>
              <span>{(lines[n - 1] || '').trim() || '…'}</span>
            </button>
          )
        })}
      </div>
      <p className="ck-prompt-extra">Why is it wrong?</p>
      <OptionRows
        options={ex.reasons}
        selected={sel && sel.reason >= 0 ? sel.reason : null}
        correct={ex.reasonAnswer}
        checked={props.checked}
        onSelect={i => props.onAnswer({ kind: 'debug', line: sel?.line ?? -1, reason: i })}
      />
    </>
  )
}

/* ---------------- trace ---------------- */

function TraceBody(props: BodyProps) {
  const ex = props.exercise
  if (ex.format !== 'trace') return null
  const answers = props.answer?.kind === 'trace' ? props.answer.answers : []
  return (
    <>
      <div className="ck-code-block">
        <span className="ck-code-lang">{props.lang}</span>
        <pre>{ex.code}</pre>
      </div>
      <table className="ck-trace-table">
        <thead>
          <tr>
            <th>Line</th>
            <th>Variables</th>
            <th>Note</th>
          </tr>
        </thead>
        <tbody>
          {ex.table.map((row, i) => (
            <tr key={i}>
              <td>{row.line}</td>
              <td>
                {Object.entries(row.vars).map(([k, v]) => (
                  <div key={k}>
                    {k} = <b>{v}</b>
                  </div>
                ))}
              </td>
              <td className="ck-note">{row.note}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="ck-asks">
        {ex.asks.map((a, i) => (
          <div className="ck-ask" key={i}>
            <label>{i + 1}. {a.question}</label>
            {a.choices ? (
              <OptionRows
                options={a.choices}
                selected={answers[i] !== undefined ? a.choices.findIndex(c => normalize(c) === normalize(answers[i])) : null}
                correct={a.choices.findIndex(c => normalize(c) === normalize(a.answer))}
                checked={props.checked}
                onSelect={k => {
                  const next = answers.slice()
                  next[i] = a.choices![k]
                  props.onAnswer({ kind: 'trace', answers: next })
                }}
              />
            ) : (
              <input
                className="ck-text-answer"
                value={answers[i] ?? ''}
                disabled={props.checked}
                placeholder="Your answer…"
                onChange={e => {
                  const next = answers.slice()
                  next[i] = e.target.value
                  props.onAnswer({ kind: 'trace', answers: next })
                }}
              />
            )}
            {props.checked && props.result?.parts && (
              <small style={{ color: props.result.parts[i] ? 'var(--ck-good)' : 'var(--ck-bad)', fontWeight: 700 }}>
                {props.result.parts[i] ? '✓ correct' : `✕ the answer is ${a.answer}`}
              </small>
            )}
          </div>
        ))}
      </div>
    </>
  )
}

/* ---------------- fill ---------------- */

function FillBody(props: BodyProps) {
  const ex = props.exercise
  if (ex.format !== 'fill') return null
  const tokens = props.answer?.kind === 'fill' ? props.answer.tokens : []
  const parts = ex.code.split(/(\{\{\d+\}\})/g)
  return (
    <>
      <div className="ck-fill-code">
        {parts.map((p, i) => {
          const m = p.match(/^\{\{(\d+)\}\}$/)
          if (!m) return <span key={i}>{p}</span>
          const b = Number(m[1])
          const blank = ex.blanks[b]
          const val = tokens[b] ?? ''
          const partOk = props.result?.parts?.[b]
          return (
            <span key={i} className={`ck-blank ${val ? 'is-filled' : ''}`} style={props.checked ? { background: partOk ? 'var(--ck-good)' : 'var(--ck-bad)', color: '#fff' } : undefined}>
              <select
                value={val}
                disabled={props.checked}
                aria-label={`Blank ${b + 1}`}
                onChange={e => {
                  const next = ex.blanks.map((_, j) => tokens[j] ?? '')
                  next[b] = e.target.value
                  props.onAnswer({ kind: 'fill', tokens: next })
                }}
              >
                <option value="">???</option>
                {blank.choices.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </span>
          )
        })}
      </div>
    </>
  )
}

/* ---------------- match ---------------- */

function MatchBody(props: BodyProps) {
  const ex = props.exercise
  if (ex.format !== 'match') return null
  const seed = useMemo(() => seedFromId(ex.id + 'm'), [ex.id])
  const rightOrder = useMemo(() => shuffleWithSeed(ex.pairs.map((_, i) => i), seed), [ex.pairs, seed])
  const pairs = props.answer?.kind === 'match' ? props.answer.pairs : []
  const [selLeft, setSelLeft] = useState<number | null>(null)

  return (
    <>
      <p className="ck-prompt-extra">Tap a left item, then tap its match on the right.</p>
      <div className="ck-match">
        <div className="ck-match-col">
          {ex.pairs.map((p, i) => {
            let cls = 'ck-match-item'
            if (!props.checked && selLeft === i) cls += ' is-selected'
            if (props.checked && pairs[i] === i) cls += ' is-correct'
            if (props.checked && pairs[i] !== i) cls += ' is-wrong'
            return (
              <button key={p.left} type="button" className={cls} disabled={props.checked} onClick={() => setSelLeft(i)}>
                {p.left}
                {pairs[i] !== undefined && <small>→ {ex.pairs[pairs[i]]?.right}</small>}
              </button>
            )
          })}
        </div>
        <div className="ck-match-col">
          {rightOrder.map(j => {
            const chosen = pairs.indexOf(j)
            let cls = 'ck-match-item'
            if (!props.checked && chosen >= 0) cls += ' is-selected'
            if (props.checked && j === rightOrder.indexOf(j) && pairs[j] === j) cls += ' is-correct'
            return (
              <button
                key={j}
                type="button"
                className={cls}
                disabled={props.checked}
                onClick={() => {
                  if (selLeft === null) return
                  const next = ex.pairs.map((_, i) => pairs[i] ?? -1)
                  next[selLeft] = j
                  props.onAnswer({ kind: 'match', pairs: next })
                  setSelLeft(null)
                }}
              >
                {ex.pairs[j].right}
                {chosen >= 0 && <small>← {ex.pairs[chosen].left}</small>}
              </button>
            )
          })}
        </div>
      </div>
    </>
  )
}

/* ---------------- code ---------------- */

function CodeBody(props: BodyProps) {
  const ex = props.exercise
  if (ex.format !== 'code') return null
  const source = props.answer?.kind === 'text' ? props.answer.text : ex.starter ?? ''
  return (
    <>
      <textarea
        className="ck-editor"
        value={source}
        spellCheck={false}
        onChange={e => props.onAnswer({ kind: 'text', text: e.target.value })}
        onKeyDown={e => {
          if (e.key === 'Tab') {
            e.preventDefault()
            const t = e.currentTarget
            const s = t.selectionStart
            const next = source.slice(0, s) + '    ' + source.slice(t.selectionEnd)
            props.onAnswer({ kind: 'text', text: next })
            requestAnimationFrame(() => {
              t.selectionStart = t.selectionEnd = s + 4
            })
          }
        }}
      />
      <div className="ck-cases">
        {ex.cases.map((c, i) => {
          const st = props.caseStates?.[i] ?? 'idle'
          return (
            <div key={i} className={`ck-case ${st === 'pass' ? 'is-pass' : st === 'fail' ? 'is-fail' : ''}`}>
              <div>
                <b>Input</b>
                <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{c.input || '(none)'}</pre>
              </div>
              <div>
                <b>Expected output</b>
                <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{c.output}</pre>
              </div>
              {st !== 'idle' && <div style={{ alignSelf: 'center', fontWeight: 700, color: st === 'pass' ? 'var(--ck-good)' : 'var(--ck-bad)' }}>{st === 'pass' ? '✓ pass' : '✗ fail'}</div>}
            </div>
          )
        })}
      </div>
    </>
  )
}

/* ---------------- explain ---------------- */

function ExplainBody(props: BodyProps) {
  const ex = props.exercise
  if (ex.format !== 'explain') return null
  const text = props.answer?.kind === 'text' ? props.answer.text : ''
  return (
    <>
      <textarea
        className="ck-text-answer"
        rows={5}
        placeholder="Explain your reasoning in your own words…"
        value={text}
        onChange={e => props.onAnswer({ kind: 'text', text: e.target.value })}
      />
      {props.checked && (
        <div className="ck-hint">
          <b>Model answer</b>
          <div>{ex.modelAnswer}</div>
        </div>
      )}
    </>
  )
}
