import { useState, type ReactNode } from 'react'
import { classHighlighter, highlightTree } from '@lezer/highlight'
import { parser as pythonLanguage } from '@lezer/python'
import { parser as cppLanguage } from '@lezer/cpp'
import { parser as javaLanguage } from '@lezer/java'
import type { Lang, TraceExercise } from '../types'
import { ArrowLeft, ArrowRight } from 'lucide-react'

export function Source({ code, lang }: { code: string; lang: Lang }) {
  const language = lang === 'python' ? pythonLanguage : lang === 'java' ? javaLanguage : cppLanguage
  const nodes: ReactNode[] = []
  let offset = 0
  highlightTree(language.parse(code), classHighlighter, (from, to, cls) => {
    nodes.push(
      code.slice(offset, from),
      <span key={from} className={cls}>
        {code.slice(from, to)}
      </span>,
    )
    offset = to
  })
  return (
    <pre>
      {nodes}
      {code.slice(offset)}
    </pre>
  )
}

function Steps({ frames, label }: { frames: ReactNode[]; label: string }) {
  const [step, set] = useState(0)
  if (!frames.length) return null
  return (
    <section className="ck-steps" aria-label={label}>
      <div className="ck-eyebrow">{label}</div>
      <div aria-live="polite">{frames[step]}</div>
      <div className="ck-stepper">
        <button aria-label="Previous step" disabled={!step} onClick={() => set(step - 1)}>
          <ArrowLeft size={16} />
        </button>
        Step {step + 1} / {frames.length}
        <button aria-label="Next step" disabled={step === frames.length - 1} onClick={() => set(step + 1)}>
          <ArrowRight size={16} />
        </button>
      </div>
    </section>
  )
}

export function Memory({ rows }: { rows: TraceExercise['table'] }) {
  return (
    <Steps
      label="Memory"
      frames={rows.map((row, i) => (
        <div key={i}>
          <div className="ck-vars">
            {Object.entries(row.vars).map(([name, value]) => (
              <code key={name + value}>
                {name}
                <b>{value}</b>
              </code>
            ))}
          </div>
          {row.note}
        </div>
      ))}
    />
  )
}

// Both current recursion lessons use the same factorial recurrence.
// Never infer frames for an unrelated program.
export function Calls({ code }: { code: string }) {
  const start = Number(code.match(/\bf\((\d+)\)/)?.[1])
  if (
    !Number.isInteger(start) ||
    start > 12 ||
    !code.includes('n * f(n - 1)') ||
    !code.includes('return 1') ||
    !code.includes('n == 0')
  )
    return null
  const values = [1]
  for (let n = 1; n <= start; n++) values.push(n * values[n - 1])
  const frames = Array.from({ length: start * 2 + 1 }, (_, i) => {
    const top = Math.abs(start - i)
    return (
      <div key={i} className="ck-stack">
        {values.slice(top).map((_, j) => (
          <code key={j + top}>
            f({j + top}){' '}
            {j
              ? '· waiting'
              : i < start
                ? '→ calls f(' + (top - 1) + ')'
                : top === 0
                  ? '→ base case'
                  : '→ ' + top + ' × ' + values[top - 1]}
          </code>
        ))}
      </div>
    )
  })
  return <Steps label="Call stack" frames={frames} />
}
