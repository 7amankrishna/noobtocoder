/**
 * ExerciseCard — interactive renderers for the twelve CodeLook exercise
 * formats. Pure presentation + answer collection; grading and feedback
 * live in the LessonPlayer.
 */
import { useEffect, useMemo, useState } from 'react'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  GripVertical,
  Plus,
  RotateCcw,
  Trash2,
  Undo2,
  Check as CheckIcon
} from 'lucide-react'
import type { Exercise, Lang } from '../types'
import { FORMAT_LABELS } from '../types'
import {
  describeArrayOp,
  normalize,
  seedFromId,
  shuffleWithSeed,
  simulateArray,
  simulateMemory,
  type CheckResult,
  type ExerciseAnswer
} from '../grading'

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
      return (ex.format === 'trace' || ex.format === 'memlab') && ex.asks.every((_, i) => !!a.answers[i]?.trim())
    case 'match':
      return ex.format === 'match' && ex.pairs.every((_, i) => a.pairs[i] >= 0)
    case 'multi':
      return a.indices.length > 0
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
    case 'step':
      return <StepBody {...props} />
    case 'complexity':
      return <ComplexityBody {...props} />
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
    case 'memlab':
      return <MemLabBody {...props} />
    case 'fill':
      return <FillBody {...props} />
    case 'match':
      return <MatchBody {...props} />
    case 'multiselect':
      return <MultiSelectBody {...props} />
    case 'truefalse':
      return <TrueFalseBody {...props} />
    case 'arraylab':
      return <ArrayLabBody {...props} />
    case 'code':
    case 'fix':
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

/* ---------------- step (predict next execution) ---------------- */

function StepBody(props: BodyProps) {
  const ex = props.exercise
  if (ex.format !== 'step') return null
  return (
    <>
      <div className="ck-code-block">
        <span className="ck-code-lang">{ex.language || props.lang}</span>
        <Source code={ex.code} lang={ex.language || props.lang} />
      </div>
      {ex.state && (
        <p className="ck-prompt-extra">
          <b>Machine state:</b> {ex.state}
        </p>
      )}
      <p className="ck-prompt-extra">What happens next?</p>
      <OptionRows
        options={ex.options}
        selected={props.answer?.kind === 'choice' ? props.answer.index : null}
        correct={ex.answer}
        checked={props.checked}
        onSelect={(i) => props.onAnswer({ kind: 'choice', index: i })}
      />
    </>
  )
}

/* ---------------- complexity (time / space) ---------------- */

function ComplexityBody(props: BodyProps) {
  const ex = props.exercise
  if (ex.format !== 'complexity') return null
  return (
    <>
      <div className="ck-code-block">
        <span className="ck-code-lang">
          {ex.language || props.lang} · {ex.measure === 'space' ? 'space cost' : 'time cost'}
        </span>
        <Source code={ex.code} lang={ex.language || props.lang} />
      </div>
      <OptionRows
        options={ex.options}
        selected={props.answer?.kind === 'choice' ? props.answer.index : null}
        correct={ex.answer}
        checked={props.checked}
        onSelect={(i) => props.onAnswer({ kind: 'choice', index: i })}
      />
    </>
  )
}

/* ---------------- multiselect (all that apply) ---------------- */

function MultiSelectBody(props: BodyProps) {
  const ex = props.exercise
  if (ex.format !== 'multiselect') return null
  const chosen = props.answer?.kind === 'multi' ? props.answer.indices : []
  const toggle = (i: number) => {
    if (props.checked) return
    const next = chosen.includes(i) ? chosen.filter(x => x !== i) : [...chosen, i].sort((a, b) => a - b)
    props.onAnswer({ kind: 'multi', indices: next })
  }
  return (
    <>
      <p className="ck-prompt-extra">Select every correct option — there is more than one.</p>
      <div className="ck-options" role="group" aria-label="Choose all correct options">
        {ex.options.map((opt, i) => {
          const picked = chosen.includes(i)
          const correct = ex.answers.includes(i)
          let cls = 'ck-option'
          if (!props.checked && picked) cls += ' is-selected'
          if (props.checked && correct) cls += ' is-correct'
          if (props.checked && picked && !correct) cls += ' is-wrong'
          return (
            <button
              key={i}
              type="button"
              className={cls}
              aria-pressed={picked}
              disabled={props.checked}
              onClick={() => toggle(i)}
            >
              <span className="ck-key">
                {props.checked ? (correct ? '✓' : picked ? '×' : '·') : picked ? '☑' : '☐'}
              </span>
              <span>{opt}</span>
            </button>
          )
        })}
      </div>
      {props.checked && props.result?.parts && (
        <small style={{ color: props.result.ok ? 'var(--ck-good)' : 'var(--ck-ink-soft)' }}>
          {props.result.parts.filter(Boolean).length} of {ex.options.length} options judged correctly
        </small>
      )}
    </>
  )
}

/* ---------------- true / false ---------------- */

function TrueFalseBody(props: BodyProps) {
  const ex = props.exercise
  if (ex.format !== 'truefalse') return null
  const sel = props.answer?.kind === 'tf' ? props.answer.value : null
  return (
    <>
      {ex.code && (
        <div className="ck-code-block">
          <span className="ck-code-lang">{ex.language || props.lang}</span>
          <Source code={ex.code} lang={ex.language || props.lang} />
        </div>
      )}
      <div className="ck-options ck-tf" role="group" aria-label="True or false">
        {[true, false].map((v) => {
          const isCorrect = v === ex.answer
          let cls = 'ck-option'
          if (!props.checked && sel === v) cls += ' is-selected'
          if (props.checked && isCorrect) cls += ' is-correct'
          if (props.checked && sel === v && !isCorrect) cls += ' is-wrong'
          return (
            <button
              key={String(v)}
              type="button"
              className={cls}
              aria-pressed={sel === v}
              disabled={props.checked}
              onClick={() => props.onAnswer({ kind: 'tf', value: v })}
            >
              <span className="ck-key">{props.checked ? (isCorrect ? '✓' : sel === v ? '×' : '·') : v ? 'T' : 'F'}</span>
              <span>{v ? 'True' : 'False'}</span>
            </button>
          )
        })}
      </div>
    </>
  )
}

/* ---------------- code / fix ---------------- */

function CodeBody(props: BodyProps) {
  const ex = props.exercise
  if (ex.format !== 'code' && ex.format !== 'fix') return null
  const isFix = ex.format === 'fix'
  const source = props.answer?.kind === 'text' ? props.answer.text : isFix ? ex.broken : (ex.starter ?? '')
  const cases = ex.cases
  return (
    <>
      <div className="ck-split">
        <div>
          <h3>{isFix ? 'Repair the program' : 'Editor'} · {props.lang}</h3>
          <textarea
            className="ck-editor"
            aria-label={isFix ? 'Broken program editor' : 'Program editor'}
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
            {cases.map((c, i) => {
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

/* ---------------- arraylab (interactive array workbench) ---------------- */

function sameArray(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((v, i) => normalize(v) === normalize(b[i]))
}

function ArrayLabBody(props: BodyProps) {
  const ex = props.exercise
  if (ex.format !== 'arraylab') return null
  const start = ex.start // captured: hoisted helpers below need the narrowed value
  const values = props.answer?.kind === 'array' ? props.answer.values : start
  const [selected, setSelected] = useState(0)
  const [val, setVal] = useState('')
  const [history, setHistory] = useState<string[][]>([])

  // Publish the starting array once so Check works even if untouched.
  useEffect(() => {
    if (!props.checked && props.answer?.kind !== 'array') props.onAnswer({ kind: 'array', values: start })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ex.id])

  // Expected state after each prefix of the authored operation list.
  const states = useMemo(() => {
    const s = [ex.start]
    for (let k = 1; k <= ex.ops.length; k++) s.push(simulateArray(ex.start, ex.ops.slice(0, k)))
    return s
  }, [ex])

  const idx = Math.max(0, Math.min(selected, Math.max(0, values.length - 1)))
  const target = states[states.length - 1]
  const parts = props.checked && props.result?.parts ? props.result.parts : null

  function apply(next: string[]) {
    if (props.checked) return
    setHistory((h) => [...h, values])
    props.onAnswer({ kind: 'array', values: next })
  }

  function insert() {
    const v = val.trim()
    if (!v) return
    const next = values.slice()
    next.splice(idx, 0, v)
    apply(next)
    setVal('')
  }

  function update() {
    const v = val.trim()
    if (!v || idx >= values.length) return
    const next = values.slice()
    next[idx] = v
    apply(next)
    setVal('')
  }

  function remove() {
    if (idx >= values.length) return
    const next = values.slice()
    next.splice(idx, 1)
    apply(next)
    setSelected(Math.max(0, idx - 1))
  }

  function undo() {
    if (!history.length) return
    const prev = history[history.length - 1]
    setHistory(history.slice(0, -1))
    props.onAnswer({ kind: 'array', values: prev })
  }

  function reset() {
    setHistory([])
    setSelected(0)
    setVal('')
    props.onAnswer({ kind: 'array', values: start })
  }

  return (
    <>
      <div className="ck-array">
        <div className="ck-array-cells" role="group" aria-label="Array cells">
          {values.map((v, i) => {
            let cls = 'ck-array-cell'
            if (!props.checked && i === idx) cls += ' is-selected'
            if (parts && parts[i] === false) cls += ' is-bad'
            if (parts && parts[i] === true) cls += ' is-ok'
            return (
              <button
                key={i}
                type="button"
                className={cls}
                aria-pressed={i === idx}
                aria-label={`Index ${i}, value ${v}`}
                disabled={props.checked}
                onClick={() => setSelected(i)}
              >
                <small>{i}</small>
                <b>{v}</b>
              </button>
            )
          })}
          {values.length === 0 && <span className="ck-array-empty">array is empty</span>}
        </div>

        <div className="ck-array-ops">
          <b>Operations · apply in order</b>
          <ol>
            {ex.ops.map((o, k) => {
              const done = sameArray(values, states[k + 1])
              return (
                <li key={k} data-done={done || undefined}>
                  {describeArrayOp(o)} {done && <CheckIcon size={13} aria-label="done" />}
                </li>
              )
            })}
          </ol>
        </div>

        <div className="ck-array-controls">
          <input
            className="ck-text-answer"
            aria-label="Value"
            placeholder="value…"
            value={val}
            disabled={props.checked}
            autoCapitalize="off"
            spellCheck={false}
            onChange={(e) => setVal(e.target.value)}
          />
          <button type="button" className="ck-btn ck-btn-ghost ck-btn-sm" disabled={props.checked} onClick={insert}>
            <Plus size={14} /> Insert at {idx}
          </button>
          <button type="button" className="ck-btn ck-btn-ghost ck-btn-sm" disabled={props.checked} onClick={update}>
            Set {idx} =
          </button>
          <button type="button" className="ck-btn ck-btn-ghost ck-btn-sm" disabled={props.checked} onClick={remove}>
            <Trash2 size={14} /> Remove {idx}
          </button>
          <button
            type="button"
            className="ck-btn ck-btn-ghost ck-btn-sm"
            disabled={props.checked || !history.length}
            onClick={undo}
          >
            <Undo2 size={14} /> Undo
          </button>
          <button type="button" className="ck-btn ck-btn-ghost ck-btn-sm" disabled={props.checked} onClick={reset}>
            <RotateCcw size={14} /> Reset
          </button>
        </div>
        <p className="ck-prompt-extra">
          Tap a cell to select index {idx}, then use the controls. Apply every operation, then check.
        </p>
      </div>
      {props.checked && target && (
        <p className="ck-prompt-extra">
          <b>Target state:</b> [{target.join(', ')}]
        </p>
      )}
    </>
  )
}

/* ---------------- memlab (interactive memory / pointer lab) ---------------- */

function MemLabBody(props: BodyProps) {
  const ex = props.exercise
  if (ex.format !== 'memlab') return null
  const frames = useMemo(() => simulateMemory(ex.ops), [ex])
  const [step, setStep] = useState(0)
  const frame = frames[Math.min(step, Math.max(0, frames.length - 1))]
  const answers = props.answer?.kind === 'trace' ? props.answer.answers : []

  return (
    <>
      <div className="ck-memlab" data-sim="conceptual">
        <div className="ck-memlab-head">
          <span className="ck-chip ck-chip-outline">Conceptual simulation</span>
          <div className="ck-stepper">
            <button
              type="button"
              aria-label="Previous memory step"
              disabled={!step || props.checked}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
            >
              <ArrowLeft size={15} />
            </button>
            Step {frames.length ? step + 1 : 0} / {frames.length}
            <button
              type="button"
              aria-label="Next memory step"
              disabled={step >= frames.length - 1 || props.checked}
              onClick={() => setStep((s) => Math.min(frames.length - 1, s + 1))}
            >
              <ArrowRight size={15} />
            </button>
          </div>
        </div>

        {frame && (
          <>
            <div className="ck-code-block">
              <span className="ck-code-lang">operation</span>
              <pre>{frame.label}</pre>
            </div>
            <div className="ck-memlab-grid">
              <div>
                <b className="ck-eyebrow">Stack</b>
                <div className="ck-vars">
                  {Object.keys(frame.stack).length === 0 && <small>—</small>}
                  {Object.entries(frame.stack).map(([k, v]) => (
                    <code key={k}>
                      {k}
                      <b>{v}</b>
                    </code>
                  ))}
                </div>
              </div>
              <div>
                <b className="ck-eyebrow">Heap</b>
                <table className="ck-mem-table">
                  <thead>
                    <tr>
                      <th>addr</th>
                      <th>size</th>
                      <th>value</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {frame.heap.length === 0 && (
                      <tr>
                        <td colSpan={4}>
                          <small>no blocks yet</small>
                        </td>
                      </tr>
                    )}
                    {frame.heap.map((b) => (
                      <tr key={b.id} data-freed={b.freed || undefined}>
                        <td>{b.addr}</td>
                        <td>{b.bytes}B</td>
                        <td>{b.value ?? '—'}</td>
                        <td>{b.freed ? 'freed' : 'live'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div>
                <b className="ck-eyebrow">Pointers</b>
                <div className="ck-vars">
                  {Object.keys(frame.pointers).length === 0 && <small>—</small>}
                  {Object.entries(frame.pointers).map(([k, v]) => {
                    const dangling =
                      v !== null && frame.heap.some((b) => b.addr === v && b.freed)
                    return (
                      <code key={k} data-dangling={dangling || undefined}>
                        {k}
                        <b>{v ?? 'NULL'}</b>
                      </code>
                    )
                  })}
                </div>
              </div>
            </div>
            {frame.note && <p className="ck-prompt-extra">{frame.note}</p>}
          </>
        )}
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
