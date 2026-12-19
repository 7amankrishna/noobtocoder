/**
 * ExerciseCard — interactive renderers for the twelve CodeLook exercise
 * formats. Pure presentation + answer collection; grading and feedback
 * live in the LessonPlayer.
 */
import { useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react'
import type { Exercise, Lang } from '../types'
import { FORMAT_LABELS } from '../types'
import { normalize, seedFromId, shuffleWithSeed, type CheckResult, type ExerciseAnswer } from '../grading'

import { Source, Memory, Calls } from './Walkthrough'

export function isReady(ex: Exercise, a: ExerciseAnswer | null) {
  if (!a) return false
  switch (a.kind) {
    case 'debug':
      return a.line > 0 && a.reason >= 0
    case 'text':
      return !!a.text.trim()
    case 'fill':
      return ex.format === 'fill' && ex.blanks.every((_, i) => !!a.tokens[i]?.trim())
    case 'trace':
      return ex.format === 'trace' && ex.asks.every((_, i) => !!a.answers[i]?.trim())
    case 'match':
      return ex.format === 'match' && ex.pairs.every((_, i) => a.pairs[i] >= 0)
    default:
      return true
  }
}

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

export function ExerciseCard({
  exercise,
  lang,
  answer,
  checked,
  result,
  onAnswer,
  caseStates,
}: ExerciseCardProps) {
  return (
    <section className="ck-exercise" data-format={exercise.format}>
      <header className="ck-ex-head">{FORMAT_LABELS[exercise.format]}</header>
      <h2 tabIndex={-1}>{exercise.prompt}</h2>
      <Body
        key={exercise.id}
        exercise={exercise}
        lang={lang}
        answer={answer}
        checked={checked}
        result={result}
        onAnswer={onAnswer}
        caseStates={caseStates}
      />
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
  onSelect,
}: {
  options: string[]
  selected: number | null
  correct: number
  checked: boolean
  onSelect: (i: number) => void
}) {
  return (
    <div className="ck-options" role="group">
      {options.map((opt, i) => {
        let cls = 'ck-option'
        if (!checked && selected === i) cls += ' is-selected'
        if (checked && i === correct) cls += ' is-correct'
        if (checked && selected === i && i !== correct) cls += ' is-wrong'
        return (
          <button
            key={i}
            type="button"
            className={cls}
            aria-pressed={selected === i}
            disabled={checked}
            onClick={() => onSelect(i)}
          >
            <span className="ck-key">
              {checked && i === correct ? '✓' : checked && selected === i ? '×' : (KEYS[i] ?? i + 1)}
            </span>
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
        <CompareBlocks lang={props.lang} a={props.exercise.a} b={props.exercise.b} />
      )}
      <OptionRows
        options={props.options}
        selected={sel}
        correct={props.correct}
        checked={props.checked}
        onSelect={(i) => props.onAnswer({ kind: 'choice', index: i })}
      />
    </>
  )
}

function CompareBlocks({
  a,
  b,
  lang,
}: {
  lang: Lang
  a: { label: string; code: string }
  b: { label: string; code: string }
}) {
  return (
    <div style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
      {[a, b].map((x) => (
        <div key={x.label} className="ck-code-block">
          <span className="ck-code-lang">{x.label}</span>
          <Source code={x.code} lang={lang} />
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
      <div className={ex.format === 'recursion' ? 'ck-split' : ''}>
        <div className="ck-code-block">
          <span className="ck-code-lang">{(ex.format === 'predict' && ex.language) || props.lang}</span>
          <Source code={ex.code} lang={ex.format === 'predict' ? ex.language || props.lang : props.lang} />
        </div>
        {ex.format === 'recursion' && <Calls code={ex.code} />}
      </div>
      {ex.choices ? (
        <OptionRows
          options={ex.choices}
          selected={
            props.answer?.kind === 'choice'
              ? props.answer.index
              : textVal
                ? ex.choices.findIndex((c) => normalize(c) === normalize(textVal))
                : null
          }
          correct={ex.choices.findIndex((c) => normalize(c) === normalize(ex.answer))}
          checked={props.checked}
          onSelect={(i) => props.onAnswer({ kind: 'choice', index: i })}
        />
      ) : (
        <textarea
          className="ck-text-answer"
          aria-label="Program output"
          autoCapitalize="off"
          spellCheck={false}
          placeholder="Type the exact output…"
          value={textVal}
          disabled={props.checked}
          onChange={(e) => props.onAnswer({ kind: 'text', text: e.target.value })}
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
    let order = shuffleWithSeed(
      ex.lines.map((_, i) => i),
      seed,
    )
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
      <div className={ex.format === 'pseudocode' ? 'ck-split' : ''}>
        {ex.format === 'pseudocode' && (
          <div className="ck-code-block" style={{ background: 'var(--ck-stone-deep)', color: 'var(--ck-ink)' }}>
            <span className="ck-code-lang" style={{ color: 'var(--ck-ink-soft)' }}>
              Pseudocode
            </span>
            <pre>{ex.pseudo.join('\n')}</pre>
          </div>
        )}
        <div>
          <p className="ck-prompt-extra">Drag lines or use the arrows to reorder.</p>
          <div className="ck-lines">
            {placed.map((lineIdx, pos) => {
              const correctPos = props.checked && lineIdx === pos
              return (
                <div
                  key={lineIdx}
                  data-line={lineIdx}
                  draggable={!props.checked}
                  onDragStart={(e) => e.dataTransfer.setData('application/x-codelook', String(pos))}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault()
                    const from = e.dataTransfer.getData('application/x-codelook')
                    if (from) move(Number(from), pos)
                  }}
                  className={`ck-line-row ${props.checked && !correctPos ? 'is-off' : ''}`}
                  style={props.checked && correctPos ? { borderColor: 'var(--ck-good)' } : undefined}
                >
                  <GripVertical size={16} />
                  <pre>{ex.lines[lineIdx]}</pre>
                  <button
                    type="button"
                    className="ck-move"
                    aria-label={`Move line ${pos + 1} up`}
                    disabled={props.checked || pos === 0}
                    onClick={() => move(pos, pos - 1)}
                  >
                    <ArrowUp size={15} />
                  </button>
                  <button
                    type="button"
                    className="ck-move"
                    aria-label={`Move line ${pos + 1} down`}
                    disabled={props.checked || pos === placed.length - 1}
                    onClick={() => move(pos, pos + 1)}
                  >
                    <ArrowDown size={15} />
                  </button>
                </div>
              )
            })}
          </div>
        </div>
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
  const [edit, setEdit] = useState('')
  return (
    <div className="ck-split">
      <div>
        <div className="ck-code-block">
          <span className="ck-code-lang">Select the faulty line</span>
          {lines.map((line, i) => (
            <button
              key={i}
              className="ck-debug"
              disabled={props.checked || !line.trim()}
              aria-pressed={sel?.line === i + 1}
              aria-label={'Line ' + (i + 1) + ' ' + line}
              onClick={() => {
                setEdit(line)
                props.onAnswer({ kind: 'debug', line: i + 1, reason: sel?.reason ?? -1 })
              }}
            >
              <span>{i + 1}</span>
              {line || ' '}
            </button>
          ))}
        </div>
        {sel && sel.line > 0 && (
          <label>
            Try a correction (optional)
            <input
              className="ck-text-answer"
              disabled={props.checked}
              value={edit}
              onChange={(e) => setEdit(e.target.value)}
            />
          </label>
        )}
      </div>
      <div>
        <p className="ck-prompt-extra">Why is it wrong?</p>
        <OptionRows
          options={ex.reasons}
          selected={sel && sel.reason >= 0 ? sel.reason : null}
          correct={ex.reasonAnswer}
          checked={props.checked}
          onSelect={(i) => props.onAnswer({ kind: 'debug', line: sel?.line ?? -1, reason: i })}
        />
      </div>
    </div>
  )
}

/* ---------------- trace ---------------- */

function TraceBody(props: BodyProps) {
  const ex = props.exercise
  if (ex.format !== 'trace') return null
  const answers = props.answer?.kind === 'trace' ? props.answer.answers : []
  return (
    <>
      <div className="ck-split">
        <div className="ck-code-block">
          <span className="ck-code-lang">{props.lang}</span>
          <Source lang={props.lang} code={ex.code} />
        </div>
        <Memory rows={ex.table} />
      </div>
      <div className="ck-asks">
        {ex.asks.map((a, i) => (
          <div className="ck-ask" key={i}>
            <label>
              {i + 1}. {a.question}
            </label>
            {a.choices ? (
              <OptionRows
                options={a.choices}
                selected={
                  answers[i] !== undefined
                    ? a.choices.findIndex((c) => normalize(c) === normalize(answers[i]))
                    : null
                }
                correct={a.choices.findIndex((c) => normalize(c) === normalize(a.answer))}
                checked={props.checked}
                onSelect={(k) => {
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
                aria-label={a.question}
                placeholder="Your answer…"
                onChange={(e) => {
                  const next = answers.slice()
                  next[i] = e.target.value
                  props.onAnswer({ kind: 'trace', answers: next })
                }}
              />
            )}
            {props.checked && props.result?.parts && (
              <small
                style={{ color: props.result.parts[i] ? 'var(--ck-good)' : 'var(--ck-bad)', fontWeight: 700 }}
              >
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
            <span
              key={i}
              className={`ck-blank ${val ? 'is-filled' : ''}`}
              style={
                props.checked
                  ? { background: partOk ? 'var(--ck-good)' : 'var(--ck-bad)', color: '#fff' }
                  : undefined
              }
            >
              <input
                autoCapitalize="off"
                autoComplete="off"
                spellCheck={false}
                list={'tokens' + b}
                size={Math.max(4, val.length + 1)}
                placeholder="___"
                value={val}
                disabled={props.checked}
                aria-label={`Blank ${b + 1}`}
                onChange={(e) => {
                  const next = ex.blanks.map((_, j) => tokens[j] ?? '')
                  next[b] = e.target.value
                  props.onAnswer({ kind: 'fill', tokens: next })
                }}
              />
              <datalist id={'tokens' + b}>
                {blank.choices.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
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
  const rightOrder = useMemo(
    () =>
      shuffleWithSeed(
        ex.pairs.map((_, i) => i),
        seed,
      ),
    [ex.pairs, seed],
  )
  const pairs = props.answer?.kind === 'match' ? props.answer.pairs : []
  const [selLeft, setSelLeft] = useState<number | null>(null)

  return (
    <>
      <p className="ck-prompt-extra">Tap a left item, then tap its match on the right.</p>
      <div className="ck-match">
        <div className="ck-match-col">
          {ex.pairs.map((p, i) => {
            let cls = 'ck-match-item'
            if (!props.checked && pairs[i] >= 0) cls += ' is-linked'
            if (!props.checked && selLeft === i) cls += ' is-selected'
            if (props.checked && pairs[i] === i) cls += ' is-correct'
            if (props.checked && pairs[i] !== i) cls += ' is-wrong'
            return (
              <button
                aria-pressed={selLeft === i}
                key={p.left}
                type="button"
                className={cls}
                disabled={props.checked}
                onClick={() => setSelLeft(i)}
              >
                <b>{KEYS[i]}</b> {p.left}
                {pairs[i] >= 0 && <span className="ck-sr"> matched to {ex.pairs[pairs[i]].right}</span>}
              </button>
            )
          })}
        </div>
        <div className="ck-match-col">
          {rightOrder.map((j) => {
            const chosen = pairs.indexOf(j)
            let cls = 'ck-match-item'
            if (!props.checked && chosen >= 0) cls += ' is-linked'
            if (props.checked && pairs[j] === j) cls += ' is-correct'
            return (
              <button
                aria-pressed={chosen >= 0}
                key={j}
                type="button"
                className={cls}
                disabled={props.checked}
                onClick={() => {
                  if (selLeft === null) return
                  const next = ex.pairs.map((_, i) => pairs[i] ?? -1)
                  if (chosen >= 0) next[chosen] = -1
                  next[selLeft] = j
                  props.onAnswer({ kind: 'match', pairs: next })
                  setSelLeft(null)
                }}
              >
                {chosen >= 0 && <b>{KEYS[chosen]}</b>} <span>{ex.pairs[j].right}</span>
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
  const source = props.answer?.kind === 'text' ? props.answer.text : (ex.starter ?? '')
  return (
    <>
      <div className="ck-split">
        <div>
          <h3>Editor · {props.lang}</h3>
          <textarea
            className="ck-editor"
            aria-label="Program editor"
            disabled={props.checked}
            autoCapitalize="off"
            autoCorrect="off"
            value={source}
            spellCheck={false}
            onChange={(e) => props.onAnswer({ kind: 'text', text: e.target.value })}
          />
        </div>
        <div>
          <h3>Test cases</h3>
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
                  {st !== 'idle' && (
                    <div
                      style={{
                        alignSelf: 'center',
                        fontWeight: 700,
                        color: st === 'pass' ? 'var(--ck-good)' : 'var(--ck-bad)',
                      }}
                    >
                      {st === 'pass' ? '✓ pass' : '✗ fail'}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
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
        aria-label="Your reasoning"
        disabled={props.checked}
        rows={5}
        placeholder="Explain your reasoning in your own words…"
        value={text}
        onChange={(e) => props.onAnswer({ kind: 'text', text: e.target.value })}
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
