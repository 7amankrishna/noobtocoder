/**
 * CodeLookPage — the CodeLook learning studio hub.
 *
 * Learning sections:
 *   Learn    — adaptive, bite-sized, guided programming lessons
 *   Practice — coding challenges, debugging, revision & mastery assessments
 *   Progress — activity, goals and topic mastery
 *   Explore  — Code Lab editor, execution visualizer & language tools
 */
import { useEffect, useMemo, useState } from 'react'
import {
  BookOpenCheck,
  Brain,
  Briefcase,
  Bug,
  CalendarClock,
  Check,
  ChevronRight,
  ClipboardCheck,
  Compass,
  Cpu,
  Dumbbell,
  Eye,
  GraduationCap,
  Hammer,
  Keyboard,
  Lock,
  Repeat,
  ChartNoAxesColumn,
  Clock,
  ArrowRight,
  Play,
  Shuffle,
  Target,
  Workflow,
  Zap,
} from 'lucide-react'
import { SESSION_KINDS, buildSession, loadSessionBank, type SessionKind } from './sessions'
import type { PracticeSession } from './ui/LessonPlayer'
import type { Exercise, Lang, Manifest, MistakeEntry } from './types'
import { LANG_LABELS, LANGS, LEVEL_NAMES } from './types'
import { loadTopic, preloadLanguage } from './curriculum'
import { dueMistakes, openMistakes } from './review'
import { topicMastery } from './store'
import { todayKey, DAILY_GOALS } from './rewards'
import { achievementStats, recordPlacement, setDailyGoal, submitRevision, useCodeLookState } from './useCodeLook'
import { checkExercise, type ExerciseAnswer } from './grading'
import { LessonPlayer } from './ui/LessonPlayer'
import { PlacementTest, PlacementSummary } from './ui/PlacementTest'
import { ExerciseCard, isReady } from './ui/ExerciseCard'
import { navigateTo } from '../../router'
import { AchievementsGallery } from './ui/AchievementsGallery'
import './codelook.css'

export type CodeLookView = 'learn' | 'practice' | 'explore' | 'placement' | 'progress'

export interface PlacementOutcome {
  score: number
  stages: Record<string, { correct: number; total: number }>
  granted: string[]
}

export interface CodeLookPageProps {
  language: Lang
  view: CodeLookView
  topicId?: string
}

// Streaks are measured in UTC by the existing reward engine.
function latestStreak(end: string, days: number) {
  const last = Date.parse(end)
  if (!days || !Number.isFinite(last)) return 'No activity yet'
  const dates = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' })
  const start = last - (days - 1) * 86400000
  return days === 1 ? dates.format(last) : dates.formatRange(start, last)
}

export function CodeLookPage({ language, view, topicId }: CodeLookPageProps) {
  const state = useCodeLookState()
  const lang = language
  const [failed, setFailed] = useState<Partial<Record<Lang, boolean>>>({})
  const [manifests, setManifests] = useState<Partial<Record<Lang, Manifest>>>({})
  const [placementResult, setPlacementResult] = useState<PlacementOutcome | null>(null)
  const [session, setSession] = useState<PracticeSession | null>(null)

  useEffect(() => {
    let alive = true
    for (const l of LANGS) {
      preloadLanguage(l)
        .then((m) => alive && setManifests((prev) => ({ ...prev, [l]: m })))
        .catch(() => alive && setFailed((old) => ({ ...old, [l]: true })))
    }
    return () => {
      alive = false
    }
  }, [])

  const manifest = manifests[lang]
  const topicsByStage = useMemo(() => {
    const map: Record<string, string[]> = {}
    for (const s of manifest?.stages || []) map[s.id] = s.topics
    return map
  }, [manifest])

  function go(nextLang: Lang, nextView: CodeLookView, nextTopic?: string) {
    if (nextView === 'learn')
      navigateTo(nextTopic ? `/code/learn/${nextLang}/${nextTopic}` : `/code/learn/${nextLang}`)
    else if (nextView === 'placement') navigateTo(`/code/placement/${nextLang}`)
    else navigateTo(`/code/${nextView}/${nextLang}`)
  }

  /* -------- placement flow -------- */
  if (view === 'placement') {
    if (placementResult) {
      return (
        <div className="ck-root">
          <PlacementSummary
            mode="placement"
            result={placementResult}
            stageTitles={Object.fromEntries((manifest?.stages || []).map((s) => [s.id, s.title]))}
            onExit={() => {
              setPlacementResult(null)
              go(lang, 'learn')
            }}
          />
        </div>
      )
    }
    return (
      <div className="ck-root">
        <PlacementTest
          lang={lang}
          mode="placement"
          onExit={() => go(lang, 'learn')}
          onFinish={(r) => {
            recordPlacement(lang, r, topicsByStage)
            setPlacementResult(r)
          }}
        />
      </div>
    )
  }

  if (topicId && !manifest)
    return (
      <div className="ck-root">
        <div className="ck-player">
          {failed[lang] ? (
            <button className="ck-btn ck-btn-primary" onClick={() => go(lang, 'learn')}>
              Course unavailable · Back
            </button>
          ) : (
            'Loading lesson…'
          )}
        </div>
      </div>
    )
  /* -------- lesson player -------- */
  if (view === 'learn' && topicId && manifest) {
    const allTopicIds = manifest.topics.map((t) => t.id)
    return (
      <div className="ck-root">
        <LessonPlayer
          key={lang + topicId}
          lang={lang}
          topicId={topicId}
          topicIds={allTopicIds}
          onExit={() => go(lang, 'learn')}
          onOpenTopic={(id) => go(lang, 'learn', id)}
        />
      </div>
    )
  }

  /* -------- generated practice session (fullscreen player) -------- */
  if (view === 'practice' && session) {
    return (
      <div className="ck-root">
        <LessonPlayer
          key={'session:' + session.id}
          lang={lang}
          topicId={session.id}
          session={session}
          topicIds={[]}
          onExit={() => setSession(null)}
          onOpenTopic={() => setSession(null)}
        />
      </div>
    )
  }

  return (
    <div className="ck-root">
      <div className="ck-page">
        <div className="ck-heading">
          <h1>My learning</h1>
          <select aria-label="Course language" value={lang} onChange={(e) => go(e.target.value as Lang, view)}>
            {LANGS.map((l) => (
              <option key={l} value={l}>
                {LANG_LABELS[l]}
              </option>
            ))}
          </select>
        </div>
        <nav className="ck-tabs" aria-label="Learning sections">
          {(['learn', 'practice', 'explore', 'progress'] as const).map((v, i) => {
            const Icon = [BookOpenCheck, Dumbbell, Compass, ChartNoAxesColumn][i]
            return (
              <button key={v} aria-current={view === v ? 'page' : undefined} onClick={() => go(lang, v)}>
                <Icon size={17} />
                {({ learn: 'Lessons', practice: 'Revision', explore: 'Resources', progress: 'Progress' })[v]}
              </button>
            )
          })}
        </nav>
        {failed[lang] && (
          <p role="alert">
            Course unavailable.{' '}
            <button className="ck-btn ck-btn-primary" onClick={() => location.reload()}>
              Retry
            </button>
          </p>
        )}
        {view === 'learn' && !failed[lang] && (
          <LearnView
            lang={lang}
            manifest={manifest}
            state={state}
            onOpenTopic={(id) => go(lang, 'learn', id)}
            onPlacement={() => go(lang, 'placement')}
          />
        )}
        {view === 'practice' && !session && (
          <PracticeView
            lang={lang}
            state={state}
            onPlacement={() => go(lang, 'placement')}
            onStartSession={setSession}
          />
        )}
        {view === 'explore' && <ExploreView lang={lang} />}
        {view === 'progress' && (
          <section className="ck-section">
            <h2>Your progress</h2>
            <div className="ck-totals">
              <div>
                <b>{state.profile.xp}</b>Total XP
              </div>
              <div>
                <b>{state.profile.streak}</b>Day streak
              </div>
              <div>
                <b>{state.profile.activeDays}</b>Active days
              </div>
            </div>
            <p>Latest streak · {latestStreak(state.profile.lastActiveDay, state.profile.streak)}</p>
            <label>
              Daily goal · {state.profile.dailyDay === todayKey() ? state.profile.dailyXp : 0} of{' '}
              <select
                aria-label="Daily goal"
                value={state.profile.dailyGoal}
                onChange={(e) => setDailyGoal(Number(e.target.value))}
              >
                {DAILY_GOALS.map((g) => (
                  <option key={g} value={g}>
                    {g} XP
                  </option>
                ))}
              </select>
            </label>
            <AchievementsGallery stats={achievementStats(state)} earned={state.profile.achievements} featured={state.profile.featuredAchievements} />
            <h2>{LANG_LABELS[lang]} mastery</h2>
            {manifest?.topics.map((t) => {
              const m = topicMastery(state, lang, t.id)
              return (
                <div className="ck-score" key={t.id}>
                  {t.title}
                  <small>
                    {LEVEL_NAMES[m.level]} · {Math.round(m.mastery)}%
                  </small>
                </div>
              )
            })}
          </section>
        )}
      </div>
    </div>
  )
}

/* ================= Learn view ================= */

export function LearnView({
  lang,
  manifest,
  state,
  onOpenTopic,
  onPlacement,
}: {
  lang: Lang
  manifest?: Manifest
  state: ReturnType<typeof useCodeLookState>
  onOpenTopic: (id: string) => void
  onPlacement: () => void
}) {
  if (!manifest) return <section className="ck-section">Loading the learning path…</section>
  const placement = state.profile.placement[lang]

  const lessons = manifest.stages.flatMap((stage, i) =>
    stage.topics.flatMap((id) => {
      const meta = manifest.topics.find((t) => t.id === id)
      return meta ? [{ stage, i, meta, m: topicMastery(state, lang, id) }] : []
    }),
  )
  const remaining = lessons.filter((x) => !x.m.completed)
  const current =
    remaining.filter((x) => x.m.lastSeen).sort((a, b) => b.m.lastSeen - a.m.lastSeen)[0] ||
    remaining[0] ||
    lessons[0]
  if (!current) return <p>No lessons available.</p>
  const started = lessons.some((x) => x.m.lastSeen || x.m.completed)
  return (
    <div className="ck-course">
      <aside>
        <div className="ck-next">
          <div className="ck-landscape" aria-hidden="true" />
          <div className="ck-next-body">
            <span className="ck-eyebrow">
              {LANG_LABELS[lang]} · {remaining.length ? 'Stage ' + (current.i + 1) : 'Review'}
            </span>
            <h2>{current.meta.title}</h2>
            <p>
              <Clock size={15} /> {current.meta.minutes} min · {current.meta.exerciseCount} exercises
            </p>
            <button className="ck-btn ck-btn-primary" onClick={() => onOpenTopic(current.meta.id)}>
              {remaining.length ? (started ? 'Continue learning' : 'Start lesson') : 'Review lesson'}
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
        <button className="ck-placement" onClick={onPlacement}>
          <GraduationCap size={20} />
          {placement?.done ? 'Retake' : 'Take'} placement test
          <ChevronRight size={16} />
        </button>
      </aside>
      <section>
        <div className="ck-road-title">
          <h2>Learning path</h2>
          <small>
            {lessons.length - remaining.length} of {lessons.length} complete
          </small>
        </div>
        <ol className="ck-road">
          {lessons.map(({ meta, m, stage, i }, n) => {
            const status = m.completed
              ? 'Completed'
              : current.meta.id === meta.id
                ? 'Current'
                : m.lastSeen || n <= lessons.indexOf(current) + 1
                  ? 'Available'
                  : 'Locked'
            const Icon =
              status === 'Completed'
                ? Check
                : status === 'Current'
                  ? Play
                  : status === 'Locked'
                    ? Lock
                    : BookOpenCheck
            const row = (
              <>
                <span className="ck-node">
                  <Icon size={18} />
                </span>
                <span>
                  <span className="ck-eyebrow">
                    {String(i + 1).padStart(2, '0')} · {stage.title}
                  </span>
                  <strong>{meta.title}</strong>
                </span>
                <ChevronRight size={16} />
              </>
            )
            return (
              <li key={meta.id} data-state={status}>
                {status === 'Locked' ? (
                  <details>
                    <summary aria-label={'Locked · ' + meta.title}>{row}</summary>
                    <p>
                      Finish the previous stage on the guided path, or{' '}
                      <button onClick={() => onOpenTopic(meta.id)}>study ahead</button>.
                    </p>
                  </details>
                ) : (
                  <button
                    aria-current={status === 'Current' ? 'step' : undefined}
                    onClick={() => onOpenTopic(meta.id)}
                  >
                    <span className="ck-sr">{status}</span>
                    {row}
                  </button>
                )}
              </li>
            )
          })}
        </ol>
      </section>
    </div>
  )
}

/* ================= Practice view ================= */

const SESSION_ICONS: Record<SessionKind, typeof Dumbbell> = {
  daily: Dumbbell,
  quick: Zap,
  weak: Target,
  debug: Bug,
  output: Eye,
  algorithm: Workflow,
  memory: Cpu,
  syntax: Keyboard,
  interview: Briefcase,
  mixed: Shuffle,
  exam: ClipboardCheck,
  project: Hammer,
}

function PracticeView({
  lang,
  state,
  onPlacement,
  onStartSession,
}: {
  lang: Lang
  state: ReturnType<typeof useCodeLookState>
  onPlacement: () => void
  onStartSession: (s: PracticeSession) => void
}) {
  const [revision, setRevision] = useState<MistakeEntry[] | null>(null)
  const [building, setBuilding] = useState<SessionKind | null>(null)

  const due = dueMistakes(state.mistakes)
  const open = openMistakes(state.mistakes)

  async function startSession(kind: SessionKind) {
    if (building) return
    setBuilding(kind)
    try {
      const bank = await loadSessionBank(lang)
      const built = buildSession(kind, bank, todayKey() + lang)
      if (built) onStartSession(built)
    } catch {
      // Bank failed to load — keep the picker visible so the learner can retry.
    } finally {
      setBuilding(null)
    }
  }

  if (revision && revision.length) {
    return <RevisionSession lang={lang} entries={revision} onDone={() => setRevision(null)} />
  }

  return (
    <>
      <section className="ck-section">
        <h2>Training sessions</h2>
        <p className="ck-lede">
          Short sessions generated from your question bank and learning history — due revisions and weak topics
          rise to the top, and repeat questions are avoided unless revision needs them.
        </p>
        <div className="ck-session-grid">
          {SESSION_KINDS.map((k) => {
            const Icon = SESSION_ICONS[k.id]
            const busy = building === k.id
            return (
              <button
                key={k.id}
                type="button"
                className="ck-tool-card ck-session-card"
                disabled={!!building}
                aria-busy={busy || undefined}
                onClick={() => startSession(k.id)}
              >
                <span className="ck-tool-icon">
                  <Icon size={18} />
                </span>
                <b>{busy ? 'Building…' : k.title}</b>
                <span>{k.blurb}</span>
              </button>
            )
          })}
        </div>
      </section>

      <section className="ck-section">
        <h2>Daily revision</h2>
        <p className="ck-lede">
          The Mistake Notebook schedules previously failed questions just before you forget them (1 → 3 → 7 → 14
          days). Mistakes are how programmers learn — nothing here is punished.
        </p>
        <div className="ck-stage" style={{ borderColor: due.length ? 'var(--ck-fern)' : undefined }}>
          <div
            className="ck-stage-num"
            style={due.length ? { background: 'var(--ck-fern)', color: '#fff' } : undefined}
          >
            <CalendarClock size={19} />
          </div>
          <div className="ck-stage-body">
            <b>
              {due.length
                ? `${due.length} ${due.length === 1 ? 'mistake is' : 'mistakes are'} due for revision`
                : 'Nothing due right now'}
            </b>
            <p>
              {due.length
                ? 'A short review session keeps them from becoming permanent.'
                : 'Answer an exercise wrongly and it will appear here for spaced practice.'}
            </p>
          </div>
          <button
            type="button"
            className="ck-btn ck-btn-primary ck-btn-sm"
            disabled={!due.length}
            onClick={() => setRevision(due)}
          >
            Review now <Repeat size={15} />
          </button>
        </div>
      </section>

      <section className="ck-section">
        <h2>Mistake notebook</h2>
        <p className="ck-lede">Everything you have missed, tracked until it is truly fixed.</p>
        {open.length === 0 ? (
          <div className="ck-notebook">
            <div className="ck-note-row">
              <span style={{ fontSize: '1.3rem' }}>🌱</span>
              <div>
                <b>Your notebook is empty</b>
                <small>A clean notebook is nice — but the notebook is where the learning happens.</small>
              </div>
            </div>
          </div>
        ) : (
          <div className="ck-notebook">
            {open.slice(0, 12).map((m, i) => (
              <div key={i} className="ck-note-row">
                <span style={{ fontSize: '1.2rem' }}>🐞</span>
                <div>
                  <b>{m.exerciseId.split('.').slice(-2).join(' · ')}</b>
                  <small>
                    {LANG_LABELS[m.lang]} · missed {m.wrong}× · next review {new Date(m.due).toLocaleDateString()}
                  </small>
                </div>
                <span className="ck-spacer" />
                <span className="ck-chip ck-chip-outline">{m.fixed ? 'fixed' : `interval ${m.interval}d`}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="ck-section">
        <h2>Mastery assessment</h2>
        <p className="ck-lede">
          XP measures activity — mastery measures real understanding. The assessment checks both.
        </p>
        <div className="ck-stage">
          <div className="ck-stage-num">
            <Brain size={19} />
          </div>
          <div className="ck-stage-body">
            <b>Prove your mastery · +200 XP</b>
            <p>Questions are drawn across the stages. Score 70% to earn the mastery award.</p>
          </div>
          <button type="button" className="ck-btn ck-btn-gold ck-btn-sm" onClick={onPlacement}>
            Start <ChevronRight size={15} />
          </button>
        </div>
        <div className="ck-stage" style={{ marginTop: 10 }}>
          <div className="ck-stage-num">
            <Target size={19} />
          </div>
          <div className="ck-stage-body">
            <b>Full challenge library</b>
            <p>12 core coding challenges and editable function checkpoints in the Practice workspace.</p>
          </div>
          <button type="button" className="ck-btn ck-btn-ghost ck-btn-sm" onClick={() => navigateTo('/practice')}>
            Open <ChevronRight size={15} />
          </button>
        </div>
      </section>
    </>
  )
}

/* ================= Revision session ================= */

function RevisionSession({ lang, entries, onDone }: { lang: Lang; entries: MistakeEntry[]; onDone: () => void }) {
  const [index, setIndex] = useState(0)
  const [exercise, setExercise] = useState<Exercise | null>(null)
  const [answer, setAnswer] = useState<ExerciseAnswer | null>(null)
  const [checked, setChecked] = useState(false)
  const [result, setResult] = useState<ReturnType<typeof checkExercise> | null>(null)

  useEffect(() => {
    const e = entries[index]
    if (!e) return
    setAnswer(null)
    setChecked(false)
    setResult(null)
    setExercise(null)
    loadTopic(e.lang, e.topicId)
      .then((t) => setExercise(t.exercises.find((x) => x.id === e.exerciseId) || null))
      .catch(() => {})
  }, [index, entries])

  const entry = entries[index]
  if (!entry) return null

  function check() {
    if (!exercise) return
    const r = checkExercise(exercise, answer ?? { kind: 'text', text: '' })
    setResult(r)
    setChecked(true)
    submitRevision(entry.exerciseId, r.ok)
  }

  return (
    <div className="ck-player">
      <div className="ck-player-top">
        <div className="ck-bar">
          <i style={{ width: `${(index / entries.length) * 100}%` }} />
        </div>
        <span className="ck-chip ck-chip-outline">
          Revision {index + 1} of {entries.length}
        </span>
        <button type="button" className="ck-btn ck-btn-ghost ck-btn-sm" onClick={onDone}>
          End
        </button>
      </div>
      {exercise ? (
        <>
          <ExerciseCard
            exercise={exercise}
            lang={entry.lang}
            answer={answer}
            checked={checked}
            result={result}
            onAnswer={setAnswer}
          />
          {checked && result && (
            <div className={`ck-feedback ${result.ok ? 'is-good' : 'is-bad'}`}>
              <h3>{result.ok ? 'Correct — spacing increased!' : 'Still tricky — it stays in the notebook'}</h3>
              <p>{exercise.explanation}</p>
            </div>
          )}
          {!checked ? (
            <div className="ck-actionbar">
              <button
                type="button"
                className="ck-btn ck-btn-primary"
                onClick={check}
                disabled={!isReady(exercise, answer)}
              >
                Check answer
              </button>
            </div>
          ) : (
            <div className="ck-actionbar">
              <button
                type="button"
                className="ck-btn ck-btn-primary"
                onClick={() => (index + 1 < entries.length ? setIndex((i) => i + 1) : onDone())}
              >
                {index + 1 < entries.length ? 'Next revision' : 'Finish session'} <ChevronRight size={16} />
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="ck-lesson">Loading the exercise…</div>
      )}
    </div>
  )
}

/* ================= Explore view ================= */

const TOOLS = [
  {
    icon: Keyboard,
    title: 'Code Lab',
    desc: 'Visualization, functions, data structures, algorithms and language comparison.',
    path: '/lab/syntax',
  },
  {
    icon: BookOpenCheck,
    title: 'Program library',
    desc: 'The classic structured curriculum: 49 programs per language.',
    path: '/learn',
  },
  {
    icon: Dumbbell,
    title: 'Challenge library',
    desc: 'Coding challenges, checkpoints and difficulty filters.',
    path: '/practice',
  },
  { icon: Compass, title: 'My Work', desc: 'Saved programs, helper files and cloud backups.', path: '/work' },
]

function ExploreView({ lang }: { lang: Lang }) {
  return (
    <section className="ck-section">
      <h2>Learning resources</h2>
      <div className="ck-tool-cards">
        {TOOLS.map((t) => (
          <a
            key={t.title}
            className="ck-tool-card"
            href={`#${t.path}${t.path.startsWith('/lab') ? '/' + lang : ''}`}
            onClick={(e) => {
              e.preventDefault()
              navigateTo(`${t.path}${t.path.startsWith('/lab') ? '/' + lang : ''}`)
            }}
          >
            <span className="ck-tool-icon">
              <t.icon size={18} />
            </span>
            <b>{t.title}</b>
            <span>{t.desc}</span>
          </a>
        ))}
      </div>
    </section>
  )
}
