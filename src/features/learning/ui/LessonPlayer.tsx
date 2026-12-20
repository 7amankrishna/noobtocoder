/**
 * LessonPlayer — one bite-sized screen at a time, sticky bottom action.
 * Intro (lesson + Voice Tutor) → adaptive exercise set → celebratory summary.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, Check, CheckCircle2, ChevronRight, Flame, Lightbulb, Sparkles, XCircle } from 'lucide-react'
import type { Exercise } from '../types'
import { LEVEL_NAMES, type Lang, type TopicContent } from '../types'
import { loadTopic } from '../curriculum'
import { checkExercise, outputMatches, type CheckResult, type ExerciseAnswer } from '../grading'
import { pickExercises } from '../mastery'
import { store, topicMastery } from '../store'
import { submitAnswer, saveVoice, useCodeLookState, type GradeOutcome } from '../useCodeLook'
import { Source } from './Walkthrough'
import { ExerciseCard, isReady } from './ExerciseCard'
import { VoiceTutorBar } from './VoiceTutorBar'

/** One exercise inside a generated practice session, with its home topic. */
export interface SessionItem {
  lang: Lang
  topicId: string
  exercise: Exercise
}

/** A generated practice session (Daily Practice, Debugging Lab, …). */
export interface PracticeSession {
  id: string
  title: string
  blurb: string
  items: SessionItem[]
}

export interface LessonPlayerProps {
  lang: Lang
  topicId: string
  onExit: () => void
  onOpenTopic: (topicId: string) => void
  topicIds: string[]
  /** When present, plays a generated session instead of a topic lesson. */
  session?: PracticeSession
}

type Screen = 'loading' | 'intro' | 'exercise' | 'summary' | 'error'

export function LessonPlayer({ lang, topicId, onExit, onOpenTopic, topicIds, session }: LessonPlayerProps) {
  const state = useCodeLookState()
  const [topic, setTopic] = useState<TopicContent | null>(null)
  const [screen, setScreen] = useState<Screen>('loading')
  const [error, setError] = useState('')
  const [index, setIndex] = useState(0)
  const [answer, setAnswer] = useState<ExerciseAnswer | null>(null)
  const [checked, setChecked] = useState(false)
  const [result, setResult] = useState<CheckResult | null>(null)
  const [hints, setHints] = useState(0)
  const [attempts, setAttempts] = useState(1)
  const [firstTry, setFirstTry] = useState(true)
  const [outcome, setOutcome] = useState<GradeOutcome | null>(null)
  const [caseStates, setCaseStates] = useState<('pass' | 'fail' | 'idle')[]>([])
  const [running, setRunning] = useState(false)
  const [toast, setToast] = useState('')
  const [sessionXp, setSessionXp] = useState(0)
  const [sessionCorrect, setSessionCorrect] = useState(0)
  const [selfGraded, setSelfGraded] = useState(false)
  const abortRef = useRef<AbortController | null>(null)

  const mastery = topicMastery(state, lang, topicId)
  const [resume, setResume] = useState<Exercise[]>([])
  const [ordered, setOrdered] = useState<Exercise[]>([])
  const sessionStartLevel = useRef(mastery.level)
  const exercise: Exercise | undefined = ordered[index]

  useEffect(() => {
    let alive = true
    setScreen('loading')
    if (session) {
      // Generated practice session: items arrive fully built.
      setTopic(null)
      setOrdered(session.items.map((i) => i.exercise))
      setResume([])
      setScreen('intro')
      setIndex(0)
      resetExercise()
      return () => {
        alive = false
        abortRef.current?.abort()
      }
    }
    loadTopic(lang, topicId)
      .then((t) => {
        if (!alive) return
        setTopic(t)
        const level = topicMastery(store.read(), lang, topicId).level
        sessionStartLevel.current = level
        const round = pickExercises(t.exercises, level, t.exercises.length)
        const unseen = round.filter((e) => !store.read().seen[e.id])
        setOrdered(round)
        setResume(unseen.length < round.length ? unseen : [])
        setScreen('intro')
        setIndex(0)
        resetExercise()
      })
      .catch((e) => {
        if (!alive) return
        setError(String(e.message || e))
        setScreen('error')
      })
    return () => {
      alive = false
      abortRef.current?.abort()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, topicId, session])

  function resetExercise() {
    setAnswer(null)
    setChecked(false)
    setResult(null)
    setHints(0)
    setAttempts(1)
    setFirstTry(true)
    setOutcome(null)
    setCaseStates([])
    setSelfGraded(false)
  }

  function showToast(text: string) {
    setToast(text)
    window.setTimeout(() => setToast(''), 2600)
  }

  /** Progressive hint ladder: conceptual → worked example → partial solution. */
  function maxHints(ex: Exercise): number {
    return ex.hint3 ? (ex.hint2 ? 3 : 2) : ex.hint2 ? 2 : 1
  }

  function revealHint() {
    if (!exercise) return
    setHints((h) => Math.min(maxHints(exercise), h + 1))
    setFirstTry(false)
  }

  function nextHintLabel(ex: Exercise, hints: number): string {
    if (hints === 0) return 'Hint'
    if (hints >= maxHints(ex)) return 'Hints shown'
    if (hints === 1) return ex.hint2 ? 'Example' : 'Partial fix'
    return 'Partial fix'
  }

  /* ---------------- checking ---------------- */

  async function onCheck() {
    if (!exercise) return
    if (exercise.format === 'explain') {
      setChecked(true)
      return // self-grade buttons decide the result
    }
    if (exercise.format === 'code' || exercise.format === 'fix') {
      await runCodeCases(exercise)
      return
    }
    const r = checkExercise(exercise, answer ?? { kind: 'text', text: '' })
    finish(r)
  }

  async function runCodeCases(ex: Extract<Exercise, { format: 'code' | 'fix' }>) {
    const source =
      answer?.kind === 'text' ? answer.text : ex.format === 'code' ? (ex.starter ?? '') : ex.broken
    if (!source.trim()) {
      showToast('Write your program first')
      return
    }
    setRunning(true)
    setCaseStates(ex.cases.map(() => 'idle'))
    try {
      const ctrl = new AbortController()
      abortRef.current = ctrl
      const { submit } = await import('../../../runtime')
      if (ctrl.signal.aborted) return
      const states: ('pass' | 'fail')[] = []
      let why = ''
      for (let i = 0; i < ex.cases.length; i++) {
        const c = ex.cases[i]
        let out = ''
        let err = ''
        try {
          const rec = await submit(
            { language: lang, source, input: c.input, files: {} },
            'run',
            'teacher',
            ctrl.signal,
            () => {},
          )
          out = rec.output
          err = rec.error
        } catch (e) {
          err = String((e as Error).message || e)
        }
        if (ctrl.signal.aborted) return
        const pass = !err && outputMatches(out, c.output)
        states.push(pass ? 'pass' : 'fail')
        if (!pass && !why) why = err ? err.slice(0, 160) : `Expected:\n${c.output}\nGot:\n${out || '(nothing)'}`
        setCaseStates([...states, ...ex.cases.slice(states.length).map(() => 'idle' as const)])
      }
      finish({
        ok: states.every((s) => s === 'pass'),
        parts: states.map((s) => s === 'pass'),
        why: states.every((s) => s === 'pass') ? undefined : why,
      })
    } catch {
      showToast('Runner unavailable. Please try again.')
    } finally {
      setRunning(false)
      abortRef.current = null
    }
  }

  function finish(r: CheckResult) {
    if (!exercise) return
    const out = submitAnswer(lang, session?.items[index]?.topicId ?? topicId, exercise, r, {
      firstTryCorrect: r.ok && firstTry && hints === 0,
      hintsUsed: hints,
      attempts,
    })
    setResult(r)
    setOutcome(out)
    setChecked(true)
    if (!r.ok) setFirstTry(false)
    if (r.ok) {
      setSessionCorrect((c) => c + 1)
      const gained = out.award.xp + out.bonusXp
      setSessionXp((x) => x + gained)

      if (out.topicCompleted) showToast('🏆 Topic complete · +75 XP')
      for (const a of out.achievements) showToast(`🏅 Achievement: ${a}`)
    }
  }

  function onSelfGrade(ok: boolean) {
    if (!exercise) return
    const r: CheckResult = { ok }
    const out = submitAnswer(lang, session?.items[index]?.topicId ?? topicId, exercise, r, {
      firstTryCorrect: ok && firstTry && hints === 0,
      hintsUsed: hints,
      attempts,
    })
    setResult(r)
    setOutcome(out)
    setSelfGraded(true)
    if (ok) {
      setSessionCorrect((c) => c + 1)
      const gained = out.award.xp + out.bonusXp
      setSessionXp((x) => x + gained)

      for (const a of out.achievements) showToast(`🏅 Achievement: ${a}`)
    }
  }

  function onNext() {
    if (!topic) return
    if (index + 1 < ordered.length) {
      setIndex((i) => i + 1)
      resetExercise()
    } else {
      setScreen('summary')
    }
  }

  function onRetry() {
    setCaseStates([])
    setAttempts((a) => a + 1)
    setChecked(false)
    setResult(null)
    setOutcome(null)
    setSelfGraded(false)
  }

  useEffect(() => {
    window.scrollTo(0, 0)
    document.querySelector<HTMLElement>('.ck-exercise h2')?.focus({ preventScroll: true })
  }, [index, screen])

  useEffect(() => {
    const target = checked ? '.ck-feedback' : hints ? '.ck-hints' : '.ck-exercise'
    const element = document.querySelector(target)
    if (!element) return
    if (checked || hints) {
      // Fixed controls are outside the scroll container. Keep feedback above them.
      const bounds = element.getBoundingClientRect()
      const edge =
        (document.querySelector('.ck-actionbar')?.getBoundingClientRect().top ?? window.innerHeight) - 20
      if (bounds.bottom > edge || bounds.top < 0)
        window.scrollBy(0, Math.min(bounds.top - 16, bounds.bottom - edge))
    } else if (screen === 'exercise') {
      window.scrollTo(0, 0)
    }
  }, [checked, hints, selfGraded, screen])

  /* ---------------- render ---------------- */

  useEffect(() => {
    const viewport = window.visualViewport
    const bar = document.querySelector<HTMLElement>('.ck-player')
    if (!viewport || !bar) return
    function align() {
      if (!viewport || !bar) return
      const inset = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)
      bar.style.setProperty('--keyboard', viewport.scale === 1 ? inset + 'px' : '0px')
    }
    align()
    viewport.addEventListener('resize', align)
    viewport.addEventListener('scroll', align)
    return () => {
      viewport.removeEventListener('resize', align)
      viewport.removeEventListener('scroll', align)
    }
  }, [])
  const voiceSettings = state.profile.voice
  const narrationText = useMemo(() => {
    if (session) return session.blurb
    if (!topic) return ''
    const l = topic.lesson
    return [l.summary, ...(l.paragraphs || []), l.example?.narration || ''].filter(Boolean).join(' ')
  }, [topic, session])

  const progressPct = ordered.length ? Math.round(((index + (checked ? 1 : 0)) / ordered.length) * 100) : 0

  return (
    <div className="ck-player">
      {toast && (
        <div className="ck-toast" role="status">
          <Sparkles size={16} /> {toast}
        </div>
      )}

      <div className="ck-player-top">
        <button type="button" className="ck-back" onClick={onExit} aria-label="Back to the learning path">
          <ArrowLeft size={17} />
        </button>
        <div
          className="ck-bar"
          role="progressbar"
          aria-valuenow={screen === 'intro' ? 0 : screen === 'summary' ? 100 : progressPct}
          aria-label="Lesson progress"
        >
          <i style={{ width: `${screen === 'intro' ? 4 : screen === 'summary' ? 100 : progressPct}%` }} />
        </div>
        <strong>
          {screen === 'exercise'
            ? `${index + 1} of ${ordered.length}`
            : screen === 'summary'
              ? 'Complete'
              : 'Introduction'}
        </strong>
      </div>

      {screen === 'loading' && <div className="ck-lesson">Loading lesson…</div>}
      {screen === 'error' && (
        <div className="ck-lesson">
          <h1>Could not load this lesson</h1>
          <p>{error}</p>
          <button type="button" className="ck-btn ck-btn-primary" onClick={onExit}>
            Back to the path
          </button>
        </div>
      )}

      {screen === 'intro' && (topic || session) && (
        <>
          <VoiceTutorBar
            text={narrationText}
            settings={voiceSettings}
            onSettings={(s) => saveVoice(s)}
            label="Voice tutor"
          />
          {session ? (
            <article className="ck-lesson">
              <span className="ck-chip ck-chip-outline">Practice session</span>
              <h1>{session.title}</h1>
              <p className="ck-summary">{session.blurb}</p>
              <ul className="ck-takeaways">
                <li>
                  <Check size={15} style={{ color: 'var(--ck-fern)', flex: 'none', marginTop: 3 }} />{' '}
                  {ordered.length} exercises, drawn from your learning history
                </li>
                <li>
                  <Check size={15} style={{ color: 'var(--ck-fern)', flex: 'none', marginTop: 3 }} /> Mistakes feed
                  your notebook; XP and mastery update as in any lesson
                </li>
              </ul>
            </article>
          ) : (
            topic && (
              <article className="ck-lesson">
                <span className="ck-chip ck-chip-outline">
                  {LEVEL_NAMES[mastery.level]} stage · {topic.title}
                </span>
                <h1>{topic.lesson.title}</h1>
                <p className="ck-summary">{topic.lesson.summary}</p>
                {topic.lesson.paragraphs.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
                {topic.lesson.example && (
                  <div className="ck-example">
                    <Source code={topic.lesson.example.code} lang={lang} />
                    {topic.lesson.example.output !== undefined && (
                      <div className="ck-example-out">Output → {topic.lesson.example.output}</div>
                    )}
                  </div>
                )}
                {topic.lesson.example?.narration && (
                  <div className="ck-hint">
                    <b>What this code means</b>
                    <div>{topic.lesson.example.narration}</div>
                  </div>
                )}
                {topic.lesson.takeaways && (
                  <ul className="ck-takeaways">
                    {topic.lesson.takeaways.map((t, i) => (
                      <li key={i}>
                        <Check size={15} style={{ color: 'var(--ck-fern)', flex: 'none', marginTop: 3 }} /> {t}
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            )
          )}
          <div className="ck-actionbar">
            <button
              type="button"
              className={resume.length ? 'ck-btn ck-btn-ghost' : 'ck-btn ck-btn-primary'}
              onClick={() => setScreen('exercise')}
            >
              {session
                ? `Start ${ordered.length} exercises`
                : resume.length
                  ? 'Restart lesson'
                  : `Start ${ordered.length} exercises`}{' '}
              <ChevronRight size={17} />
            </button>
            {!session && !!resume.length && (
              <button
                className="ck-btn ck-btn-primary"
                onClick={() => {
                  setOrdered(resume)
                  setScreen('exercise')
                }}
              >
                Resume · {resume.length} left
              </button>
            )}
          </div>
        </>
      )}

      {screen === 'exercise' && exercise && (
        <>
          <VoiceTutorBar
            text={
              checked
                ? exercise.explanation
                : hints >= 3
                  ? exercise.hint3 || exercise.hint2 || exercise.hint
                  : hints === 2
                    ? exercise.hint2 || exercise.hint3 || exercise.hint
                    : hints
                      ? exercise.hint
                      : exercise.prompt
            }
            settings={voiceSettings}
            onSettings={saveVoice}
          />
          <ExerciseCard
            exercise={exercise}
            lang={lang}
            answer={answer}
            checked={checked || running}
            result={result}
            onAnswer={setAnswer}
            caseStates={caseStates}
          />

          {hints > 0 && (
            <div className="ck-hints">
              <div className="ck-hint">
                <b>Hint</b>
                {exercise.hint}
              </div>
              {hints > 1 && (exercise.hint2 || exercise.hint3) && (
                <div className="ck-hint">
                  <b>{exercise.hint2 ? 'Worked example' : 'Partial solution'}</b>
                  {exercise.hint2 || exercise.hint3}
                </div>
              )}
              {hints > 2 && exercise.hint2 && exercise.hint3 && (
                <div className="ck-hint">
                  <b>Partial solution</b>
                  {exercise.hint3}
                </div>
              )}
            </div>
          )}

          {checked && result && !selfGraded && (
            <div role="status" className={`ck-feedback ${result.ok ? 'is-good' : 'is-bad'}`}>
              <h3>
                {result.ok ? <CheckCircle2 size={20} /> : <XCircle size={20} />}
                {result.ok ? (firstTry && hints === 0 ? 'Correct — first try!' : 'Correct!') : 'Not quite'}
              </h3>
              {!result.ok && result.why && <p style={{ whiteSpace: 'pre-wrap' }}>{result.why}</p>}
              <p>{exercise.explanation}</p>
              {exercise.format === 'debug' && 'fix' in exercise && exercise.fix && (
                <div className="ck-fix">Fix → {exercise.fix}</div>
              )}
              {result.ok && outcome && (outcome.award.xp > 0 || outcome.bonusXp > 0) && (
                <p>
                  <span className="ck-chip ck-chip-gold">+{outcome.award.xp + outcome.bonusXp} XP</span>{' '}
                  <small style={{ color: 'var(--ck-ink-soft)' }}>
                    {[...outcome.award.reasons, ...outcome.bonusReasons].join(' · ')}
                  </small>
                </p>
              )}
              {!result.ok && (
                <p>
                  <small style={{ color: 'var(--ck-ink-soft)' }}>
                    This one goes to your Mistake Notebook for daily revision.
                  </small>
                </p>
              )}
            </div>
          )}

          {checked && exercise.format === 'explain' && !selfGraded && (
            <div className="ck-feedback is-good">
              <h3>
                <CheckCircle2 size={20} /> Compare your explanation
              </h3>
              <p>
                Read the model answer above, then grade yourself honestly — self-assessment is a developer skill.
              </p>
              <div style={{ display: 'flex', gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="ck-btn ck-btn-primary ck-btn-sm"
                  onClick={() => onSelfGrade(true)}
                >
                  My explanation matches
                </button>
                <button type="button" className="ck-btn ck-btn-ghost ck-btn-sm" onClick={() => onSelfGrade(false)}>
                  Not yet — revise this
                </button>
              </div>
            </div>
          )}

          {!checked && (
            <div className="ck-actionbar">
              <button
                type="button"
                className="ck-btn ck-btn-ghost"
                onClick={revealHint}
                disabled={hints >= maxHints(exercise)}
              >
                <Lightbulb size={16} /> {nextHintLabel(exercise, hints)}
              </button>
              <button
                type="button"
                className="ck-btn ck-btn-primary"
                onClick={onCheck}
                disabled={running || !isReady(exercise, answer)}
              >
                {running ? 'Running your code…' : 'Check answer'}
              </button>
            </div>
          )}

          {checked && (
            <div className="ck-actionbar">
              {result && !result.ok && (
                <button type="button" className="ck-btn ck-btn-ghost" onClick={onRetry}>
                  Try again
                </button>
              )}
              <button
                type="button"
                className="ck-btn ck-btn-primary"
                onClick={onNext}
                disabled={exercise.format === 'explain' && !selfGraded}
              >
                {index + 1 < ordered.length
                  ? 'Continue'
                  : session
                    ? 'Finish session'
                    : 'Finish lesson'}{' '}
                <ChevronRight size={17} />
              </button>
            </div>
          )}
        </>
      )}

      {screen === 'summary' && (topic || session) && (
        <div className="ck-summary-card">
          <span className="ck-chip ck-chip-gold">{session ? 'Session complete' : 'Lesson complete'}</span>
          <h1>Nicely done! 🌿</h1>
          <p style={{ color: 'var(--ck-ink-soft)' }}>
            {session ? session.title : topic?.title} · you solved {sessionCorrect} of {ordered.length}
          </p>
          <div className="ck-xp-award">
            +{sessionXp} <small>XP this session</small>
          </div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap', marginTop: 8 }}>
            {topic && !session && (
              <>
                <span className="ck-chip">Mastery {Math.round(mastery.mastery)}%</span>
                <span className="ck-chip ck-chip-fern">
                  Level {mastery.level} · {LEVEL_NAMES[mastery.level]}
                </span>
              </>
            )}
            <span className="ck-chip">
              <Flame size={12} /> {state.profile.streak}-day streak
            </span>
          </div>
          {outcome?.topicCompleted && (
            <p style={{ marginTop: 12 }}>
              <span className="ck-chip ck-chip-gold">🏆 Topic mastered — +75 XP bonus</span>
            </p>
          )}
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap', marginTop: 22 }}>
            <button type="button" className="ck-btn ck-btn-primary" onClick={onExit}>
              {session ? 'Back to practice' : 'Back to the path'}
            </button>
            {!session && topicIds.indexOf(topicId) >= 0 && topicIds.indexOf(topicId) + 1 < topicIds.length && (
              <button
                type="button"
                className="ck-btn ck-btn-gold"
                onClick={() => onOpenTopic(topicIds[topicIds.indexOf(topicId) + 1])}
              >
                Next lesson <ChevronRight size={16} />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
