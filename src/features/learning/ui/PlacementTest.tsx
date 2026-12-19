/**
 * PlacementTest — adaptive entry assessment (also used for mastery
 * assessments). One question per screen; per-stage scoring decides which
 * concepts the learner can skip.
 */
import { useEffect, useState } from 'react'
import { ArrowLeft, CheckCircle2, ChevronRight, GraduationCap, XCircle } from 'lucide-react'
import type { Lang, PlacementContent, PlacementQuestion } from '../types'
import { loadPlacement } from '../curriculum'
import { checkExercise, type CheckResult, type ExerciseAnswer } from '../grading'
import { ExerciseCard, isReady } from './ExerciseCard'

export interface PlacementTestProps {
  lang: Lang
  mode: 'placement' | 'assessment'
  onFinish: (result: { score: number; stages: Record<string, { correct: number; total: number }>; granted: string[] }) => void
  onExit: () => void
}

export function PlacementTest({ lang, mode, onFinish, onExit }: PlacementTestProps) {
  const [content, setContent] = useState<PlacementContent | null>(null)
  const [error, setError] = useState('')
  const [index, setIndex] = useState(0)
  const [answer, setAnswer] = useState<ExerciseAnswer | null>(null)
  const [checked, setChecked] = useState(false)
  const [result, setResult] = useState<CheckResult | null>(null)
  const [correct, setCorrect] = useState(0)
  const [perStage, setPerStage] = useState<Record<string, { correct: number; total: number }>>({})

  useEffect(() => {
    loadPlacement(lang)
      .then(setContent)
      .catch(e => setError(String(e.message || e)))
  }, [lang])

  const question: PlacementQuestion | undefined = content?.questions[index]

  function onCheck() {
    if (!question) return
    const r = checkExercise(question, answer ?? { kind: 'text', text: '' })
    setResult(r)
    setChecked(true)
    const stage = question.stage
    setPerStage(prev => {
      const cur = prev[stage] || { correct: 0, total: 0 }
      return { ...prev, [stage]: { correct: cur.correct + (r.ok ? 1 : 0), total: cur.total + 1 } }
    })
    if (r.ok) setCorrect(c => c + 1)
  }

  function onNext() {
    if (!content) return
    if (index + 1 < content.questions.length) {
      setIndex(i => i + 1)
      setAnswer(null)
      setChecked(false)
      setResult(null)
    } else {
      const stages = perStage
      const granted = Object.entries(stages)
        .filter(([, s]) => s.total > 0 && s.correct / s.total >= 0.7)
        .map(([stage]) => stage)
      onFinish({ score: Math.round((correct / content.questions.length) * 100), stages, granted })
    }
  }

  const pct = content ? Math.round((index / content.questions.length) * 100) : 0

  if (error) {
    return (
      <div className="ck-player">
        <div className="ck-lesson">
          <h1>Could not load the assessment</h1>
          <p>{error}</p>
          <button type="button" className="ck-btn ck-btn-primary" onClick={onExit}>Back</button>
        </div>
      </div>
    )
  }

  if (!content || !question) {
    return <div className="ck-player"><div className="ck-lesson">Preparing questions…</div></div>
  }

  return (
    <div className="ck-player">
      <div className="ck-player-top">
        <button type="button" className="ck-back" onClick={onExit} aria-label="Leave the assessment">
          <ArrowLeft size={17} />
        </button>
        <div className="ck-bar"><i style={{ width: `${pct}%` }} /></div>
        <span className="ck-chip ck-chip-outline">{index + 1} of {content.questions.length}</span>
        <span className="ck-chip ck-chip-gold"><GraduationCap size={12} /> {mode === 'placement' ? 'Placement' : 'Assessment'}</span>
      </div>

      <p className="ck-prompt-extra">
        {mode === 'placement'
          ? 'Answer honestly — topics you pass are skipped, and everything else is taught from the right level.'
          : 'This assessment checks real understanding across your topics. Score 70% or more to earn the mastery award.'}
      </p>

      <ExerciseCard
        exercise={question}
        lang={lang}
        answer={answer}
        checked={checked}
        result={result}
        onAnswer={setAnswer}
      />

      {checked && result && (
        <div className={`ck-feedback ${result.ok ? 'is-good' : 'is-bad'}`}>
          <h3>
            {result.ok ? <CheckCircle2 size={20} /> : <XCircle size={20} />}
            {result.ok ? 'Correct!' : 'Not this time'}
          </h3>
          <p>{question.explanation}</p>
          {!result.ok && question.hint && <p><small style={{ color: 'var(--ck-ink-soft)' }}>Hint for next time: {question.hint}</small></p>}
        </div>
      )}

      {!checked ? (
        <div className="ck-actionbar">
          <button type="button" className="ck-btn ck-btn-primary" onClick={onCheck} disabled={!isReady(question,answer)}>
            Check answer <ChevronRight size={16} />
          </button>
        </div>
      ) : (
        <div className="ck-actionbar">
          <button type="button" className="ck-btn ck-btn-primary" onClick={onNext}>
            {index + 1 < content.questions.length ? 'Next question' : 'See my results'} <ChevronRight size={16} />
          </button>
        </div>
      )}
    </div>
  )
}

export interface PlacementSummaryProps {
  mode: 'placement' | 'assessment'
  result: { score: number; stages: Record<string, { correct: number; total: number }>; granted: string[] }
  stageTitles: Record<string, string>
  onExit: () => void
}

export function PlacementSummary({ mode, result, stageTitles, onExit }: PlacementSummaryProps) {
  return (
    <div className="ck-player">
      <div className="ck-summary-card">
        <span className="ck-chip ck-chip-gold">{mode === 'placement' ? 'Placement complete' : 'Assessment complete'}</span>
        <h1>{result.score}%</h1>
        <div className="ck-xp-award">
          +200 <small>XP for completing the assessment</small>
        </div>
        <div className="ck-placement-result">
          {Object.entries(result.stages).map(([stage, s]) => {
            const granted = result.granted.includes(stage)
            return (
              <div key={stage} className={`ck-stage-score ${granted ? 'is-granted' : ''}`}>
                <b>{stageTitles[stage] || stage}</b>
                <span className="ck-spacer" />
                <span className="ck-chip">{s.correct}/{s.total}</span>
                <span className="ck-chip ck-chip-fern">{granted ? 'Skipped — you mastered this' : 'Learning path unlocked'}</span>
              </div>
            )
          })}
        </div>
        <button type="button" className="ck-btn ck-btn-primary" onClick={onExit}>
          Continue <ChevronRight size={16} />
        </button>
      </div>
    </div>
  )
}
