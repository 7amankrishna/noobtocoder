/**
 * CodeLookPage — the CodeLook learning studio hub.
 *
 * Three complementary modes:
 *   Learn    — adaptive, bite-sized, guided programming lessons
 *   Practice — coding challenges, debugging, revision & mastery assessments
 *   Explore  — Code Lab editor, execution visualizer & language tools
 */
import { useEffect, useMemo, useState } from 'react'
import {
  BookOpenCheck,
  Brain,
  CalendarClock,
  Check,
  ChevronRight,
  Compass,
  Dumbbell,
  Flame,
  GraduationCap,
  Keyboard,
  Layers,
  Lock,
  Network,
  Repeat,
  Route,
  Search,
  Sparkles,
  Target,
  Trophy,
  Wand2
} from 'lucide-react'
import type { Exercise, Lang, Manifest, MistakeEntry, PlacementResult } from './types'
import { LANG_LABELS, LANGS, LEVEL_NAMES } from './types'
import { loadManifest, loadTopic, preloadLanguage } from './curriculum'
import { dueMistakes, openMistakes } from './review'
import { topicMastery } from './store'
import { ACHIEVEMENTS, DAILY_GOALS, type AchievementStats } from './rewards'
import {
  achievementStats,
  grantXp,
  recordPlacement,
  saveVoice,
  setDailyGoal,
  submitAnswer,
  submitRevision,
  useCodeLookState
} from './useCodeLook'
import { checkExercise, type ExerciseAnswer } from './grading'
import { LessonPlayer } from './ui/LessonPlayer'
import { PlacementTest, PlacementSummary } from './ui/PlacementTest'
import { ExerciseCard } from './ui/ExerciseCard'
import { VoiceTutorBar } from './ui/VoiceTutorBar'
import { navigateTo } from '../../router'
import './codelook.css'

export type CodeLookView = 'learn' | 'practice' | 'explore' | 'placement'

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

const VIEW_COPY: Record<CodeLookView, { title: string; blurb: string }> = {
  learn: { title: 'Learn', blurb: 'Adaptive, bite-sized lessons that build thinking, not memorization.' },
  practice: { title: 'Practice', blurb: 'Revision, mistake notebook and mastery assessments keep skills alive.' },
  explore: { title: 'Explore', blurb: 'The full Code Lab: editor, execution visualizer and language tools.' },
  placement: { title: 'Placement', blurb: 'Show what you know and skip what you have already mastered.' }
}

export function CodeLookPage({ language, view, topicId }: CodeLookPageProps) {
  const state = useCodeLookState()
  const [lang, setLang] = useState<Lang>(language)
  const [manifests, setManifests] = useState<Partial<Record<Lang, Manifest>>>({})
  const [placementResult, setPlacementResult] = useState<PlacementOutcome | null>(null)

  useEffect(() => setLang(language), [language])

  useEffect(() => {
    let alive = true
    for (const l of LANGS) {
      preloadLanguage(l)
        .then(m => alive && setManifests(prev => ({ ...prev, [l]: m })))
        .catch(() => {})
    }
    return () => {
      alive = false
    }
  }, [])

  const manifest = manifests[lang]
  const placement = state.profile.placement[lang]
  const topicsByStage = useMemo(() => {
    const map: Record<string, string[]> = {}
    for (const s of manifest?.stages || []) map[s.id] = s.topics
    return map
  }, [manifest])

  function go(nextLang: Lang, nextView: CodeLookView, nextTopic?: string) {
    if (nextView === 'learn') navigateTo(nextTopic ? `/code/learn/${nextLang}/${nextTopic}` : `/code/learn/${nextLang}`)
    else if (nextView === 'placement') navigateTo(`/code/placement/${nextLang}`)
    else navigateTo(`/code/${nextView}`)
    if (nextView !== 'learn' && nextView !== 'placement') setLang(nextLang)
  }

  /* -------- placement flow -------- */
  if (view === 'placement') {
    if (placementResult) {
      return (
        <div className="ck-root">
          <PlacementSummary
            mode="placement"
            result={placementResult}
            stageTitles={Object.fromEntries((manifest?.stages || []).map(s => [s.id, s.title]))}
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
          onFinish={r => {
            recordPlacement(lang, r, topicsByStage)
            setPlacementResult(r)
          }}
        />
      </div>
    )
  }

  /* -------- lesson player -------- */
  if (view === 'learn' && topicId && manifest) {
    const allTopicIds = manifest.topics.map(t => t.id)
    return (
      <div className="ck-root">
        <LessonPlayer
          lang={lang}
          topicId={topicId}
          topicIds={allTopicIds}
          onExit={() => go(lang, 'learn')}
          onOpenTopic={id => go(lang, 'learn', id)}
        />
      </div>
    )
  }

  return (
    <div className="ck-root">
      <div className="ck-page">
        {/* ---------- hero ---------- */}
        <header className="ck-hero">
          <span className="ck-hero-kicker">
            <Sparkles size={13} /> CodeLook learning studio
          </span>
          <h1>Don’t memorize code.<br />Learn to think in code.</h1>
          <p className="ck-hero-tagline">
            Short lessons, adaptive difficulty and rewarding progression — built around the way
            programmers actually think.
          </p>
          <div className="ck-hero-stats">
            <div className="ck-stat">
              <b>{state.profile.xp}</b>
              <span>Total XP</span>
            </div>
            <div className="ck-stat">
              <b>🔥 {state.profile.streak}</b>
              <span>Day streak</span>
            </div>
            <div className="ck-stat">
              <b>{state.profile.activeDays}</b>
              <span>Active days</span>
            </div>
            <div className="ck-stat">
              <b>{Object.values(state.profile.achievements).length}/{ACHIEVEMENTS.length}</b>
              <span>Achievements</span>
            </div>
          </div>
          <div className="ck-daily">
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: 6, letterSpacing: '0.05em', textTransform: 'uppercase', color: 'rgba(242,240,233,0.75)' }}>
              <span>Daily goal · {state.profile.dailyXp}/{state.profile.dailyGoal} XP</span>
              <span>{Math.min(100, Math.round((state.profile.dailyXp / state.profile.dailyGoal) * 100))}%</span>
            </div>
            <div className="ck-bar">
              <i style={{ width: `${Math.min(100, (state.profile.dailyXp / state.profile.dailyGoal) * 100)}%` }} />
            </div>
            <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
              {DAILY_GOALS.map(g => (
                <button
                  key={g}
                  type="button"
                  className="ck-chip"
                  style={{
                    cursor: 'pointer',
                    border: 'none',
                    background: state.profile.dailyGoal === g ? 'var(--ck-gold)' : 'rgba(242,240,233,0.14)',
                    color: state.profile.dailyGoal === g ? 'var(--ck-forest-deep)' : 'rgba(242,240,233,0.85)'
                  }}
                  onClick={() => setDailyGoal(g)}
                >
                  {g} XP
                </button>
              ))}
            </div>
          </div>
        </header>

        {/* ---------- language picker ---------- */}
        <div className="ck-lang-tabs" role="tablist" aria-label="Choose a language">
          {LANGS.map(l => (
            <button
              key={l}
              type="button"
              role="tab"
              aria-selected={lang === l}
              className={`ck-lang-tab ${lang === l ? 'is-active' : ''}`}
              onClick={() => {
                setLang(l)
                if (view === 'learn') go(l, 'learn')
              }}
            >
              {LANG_LABELS[l]}
            </button>
          ))}
        </div>

        {/* ---------- mode switcher ---------- */}
        <div className="ck-modes">
          {(['learn', 'practice', 'explore'] as const).map(v => (
            <button
              key={v}
              type="button"
              className={`ck-mode ${view === v ? 'is-active' : ''}`}
              onClick={() => go(lang, v)}
            >
              <b>{VIEW_COPY[v].title}</b>
              <span>{VIEW_COPY[v].blurb}</span>
            </button>
          ))}
        </div>

        {view === 'learn' && <LearnView lang={lang} manifest={manifest} state={state} onOpenTopic={id => go(lang, 'learn', id)} onPlacement={() => go(lang, 'placement')} />}
        {view === 'practice' && <PracticeView lang={lang} state={state} onPlacement={() => go(lang, 'placement')} />}
        {view === 'explore' && <ExploreView lang={lang} />}

        {/* ---------- achievements ---------- */}
        <section className="ck-section">
          <h2>Achievements</h2>
          <p className="ck-lede">Every meaningful milestone earns recognition — no hearts, no punishment for mistakes.</p>
          <AchievementsGrid stats={achievementStats(state)} earned={state.profile.achievements} />
        </section>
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
  onPlacement
}: {
  lang: Lang
  manifest?: Manifest
  state: ReturnType<typeof useCodeLookState>
  onOpenTopic: (id: string) => void
  onPlacement: () => void
}) {
  if (!manifest) return <section className="ck-section">Loading the learning path…</section>
  const placement = state.profile.placement[lang]

  return (
    <>
      {!placement?.done && (
        <section className="ck-section" style={{ marginTop: 4 }}>
          <div className="ck-stage" style={{ borderColor: 'var(--ck-gold)' }}>
            <div className="ck-stage-num" style={{ background: 'var(--ck-gold)', color: 'var(--ck-forest-deep)' }}>
              <GraduationCap size={20} />
            </div>
            <div className="ck-stage-body">
              <b>New here? Take the placement assessment</b>
              <p>Answer a short assessment and skip concepts you have already mastered.</p>
            </div>
            <button type="button" className="ck-btn ck-btn-gold ck-btn-sm" onClick={onPlacement}>
              Start <ChevronRight size={15} />
            </button>
          </div>
        </section>
      )}

      <section className="ck-section">
        <h2>The learning path</h2>
        <p className="ck-lede">
          Six stages take you from first variables to independent projects. Each stage revisits what
          came before — and the difficulty adapts to you.
        </p>
        <div className="ck-stages">
          {manifest.stages.map((stage, i) => {
            const topics = stage.topics.map(id => ({ id, m: topicMastery(state, lang, id), meta: manifest.topics.find(t => t.id === id) }))
            const pct = topics.length ? Math.round(topics.reduce((a, t) => a + t.m.mastery, 0) / topics.length) : 0
            const done = topics.length > 0 && topics.every(t => t.m.completed)
            const current = !done && (i === 0 || manifest.stages[i - 1].topics.some(id => topicMastery(state, lang, id).completed))
            return (
              <div key={stage.id} className={`ck-stage ${done ? 'is-done' : current ? 'is-current' : 'is-locked'}`}>
                <div className="ck-stage-num">{done ? <Check size={19} /> : current ? i + 1 : <Lock size={15} />}</div>
                <div className="ck-stage-body">
                  <b>{i + 1}. {stage.title}</b>
                  <p>{stage.blurb}</p>
                  <div className="ck-bar"><i style={{ width: `${pct}%` }} /></div>
                </div>
                <div className="ck-stage-pct">{pct}%</div>
              </div>
            )
          })}
        </div>

        {manifest.stages.map(stage => (
          <div key={stage.id} className="ck-subsection">
            <h3>{stage.title}</h3>
            <div className="ck-topics">
              {stage.topics.map(id => {
                const meta = manifest.topics.find(t => t.id === id)
                if (!meta) return null
                const m = topicMastery(state, lang, id)
                return (
                  <button key={id} type="button" className="ck-topic" onClick={() => onOpenTopic(id)}>
                    <b>{meta.title}</b>
                    <small>{meta.exerciseCount} exercises · ~{meta.minutes} min</small>
                    <div className="ck-bar"><i style={{ width: `${m.mastery}%` }} /></div>
                    <div className="ck-topic-foot">
                      <span className="ck-level">{LEVEL_NAMES[m.level]} · {m.level}/5</span>
                      {m.completed && <span className="ck-chip ck-chip-fern"><Check size={11} /> complete</span>}
                      <span className="ck-chip ck-chip-outline">{Math.round(m.mastery)}% mastery</span>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </section>
    </>
  )
}

/* ================= Practice view ================= */

function PracticeView({ lang, state, onPlacement }: { lang: Lang; state: ReturnType<typeof useCodeLookState>; onPlacement: () => void }) {
  const [revision, setRevision] = useState<MistakeEntry[] | null>(null)

  const due = dueMistakes(state.mistakes)
  const open = openMistakes(state.mistakes)

  if (revision && revision.length) {
    return <RevisionSession lang={lang} entries={revision} onDone={() => setRevision(null)} />
  }

  return (
    <>
      <section className="ck-section">
        <h2>Daily revision</h2>
        <p className="ck-lede">
          The Mistake Notebook schedules previously failed questions just before you forget them
          (1 → 3 → 7 → 14 days). Mistakes are how programmers learn — nothing here is punished.
        </p>
        <div className="ck-stage" style={{ borderColor: due.length ? 'var(--ck-fern)' : undefined }}>
          <div className="ck-stage-num" style={due.length ? { background: 'var(--ck-fern)', color: '#fff' } : undefined}>
            <CalendarClock size={19} />
          </div>
          <div className="ck-stage-body">
            <b>{due.length ? `${due.length} ${due.length === 1 ? 'mistake is' : 'mistakes are'} due for revision` : 'Nothing due right now'}</b>
            <p>{due.length ? 'A short review session keeps them from becoming permanent.' : 'Answer an exercise wrongly and it will appear here for spaced practice.'}</p>
          </div>
          <button type="button" className="ck-btn ck-btn-primary ck-btn-sm" disabled={!due.length} onClick={() => setRevision(due)}>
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
                  <small>{LANG_LABELS[m.lang]} · missed {m.wrong}× · next review {new Date(m.due).toLocaleDateString()}</small>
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
          <div className="ck-stage-num"><Brain size={19} /></div>
          <div className="ck-stage-body">
            <b>Prove your mastery · +200 XP</b>
            <p>Questions are drawn across the stages. Score 70% to earn the mastery award.</p>
          </div>
          <button type="button" className="ck-btn ck-btn-gold ck-btn-sm" onClick={onPlacement}>
            Start <ChevronRight size={15} />
          </button>
        </div>
        <div className="ck-stage" style={{ marginTop: 10 }}>
          <div className="ck-stage-num"><Target size={19} /></div>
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
      .then(t => setExercise(t.exercises.find(x => x.id === e.exerciseId) || null))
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
        <div className="ck-bar"><i style={{ width: `${(index / entries.length) * 100}%` }} /></div>
        <span className="ck-chip ck-chip-outline">Revision {index + 1} of {entries.length}</span>
        <button type="button" className="ck-btn ck-btn-ghost ck-btn-sm" onClick={onDone}>End</button>
      </div>
      {exercise ? (
        <>
          <ExerciseCard exercise={exercise} lang={lang} answer={answer} checked={checked} result={result} onAnswer={setAnswer} />
          {checked && result && (
            <div className={`ck-feedback ${result.ok ? 'is-good' : 'is-bad'}`}>
              <h3>{result.ok ? 'Correct — spacing increased!' : 'Still tricky — it stays in the notebook'}</h3>
              <p>{exercise.explanation}</p>
            </div>
          )}
          {!checked ? (
            <div className="ck-actionbar">
              <button type="button" className="ck-btn ck-btn-primary" onClick={check} disabled={!answer}>Check answer</button>
            </div>
          ) : (
            <div className="ck-actionbar">
              <button
                type="button"
                className="ck-btn ck-btn-primary"
                onClick={() => (index + 1 < entries.length ? setIndex(i => i + 1) : onDone())}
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
  { icon: Keyboard, title: 'Syntax in Action', desc: 'Write, step through and visualize code in the full IDE.', path: '/lab/syntax' },
  { icon: Repeat, title: 'Loop Walkthrough', desc: 'Step through iteration state and accumulators.', path: '/lab/loops' },
  { icon: Wand2, title: 'Function Explorer', desc: 'Compare standard library calls across the four languages.', path: '/lab/functions' },
  { icon: Network, title: 'Data Structures', desc: 'Linked lists, stacks, queues, trees, hash tables & graphs.', path: '/lab/data-structures' },
  { icon: Route, title: 'Algorithm Lab', desc: 'Dijkstra shortest path and graph execution.', path: '/lab/algorithms' },
  { icon: Layers, title: 'Compare Languages', desc: 'Side-by-side execution and code diffing.', path: '/lab/compare' },
  { icon: BookOpenCheck, title: 'Program library', desc: 'The classic structured curriculum: 49 programs per language.', path: '/learn' },
  { icon: Dumbbell, title: 'Challenge library', desc: 'Coding challenges, checkpoints and difficulty filters.', path: '/practice' },
  { icon: Compass, title: 'My Work', desc: 'Saved programs, helper files and cloud backups.', path: '/work' }
]

function ExploreView({ lang }: { lang: Lang }) {
  return (
    <section className="ck-section">
      <h2>Explore the workshop</h2>
      <p className="ck-lede">
        Everything you learn in lessons is powered by these tools — open any of them to run code,
        trace execution and experiment freely.
      </p>
      <div className="ck-tool-cards">
        {TOOLS.map(t => (
          <a key={t.title} className="ck-tool-card" href={`#${t.path}${t.path.startsWith('/lab') ? '/' + lang : ''}`} onClick={e => {
            e.preventDefault()
            navigateTo(`${t.path}${t.path.startsWith('/lab') ? '/' + lang : ''}`)
          }}>
            <span className="ck-tool-icon"><t.icon size={18} /></span>
            <b>{t.title}</b>
            <span>{t.desc}</span>
          </a>
        ))}
      </div>
    </section>
  )
}

/* ================= Achievements ================= */

function AchievementsGrid({ stats, earned }: { stats: AchievementStats; earned: Record<string, number> }) {
  return (
    <div className="ck-achievements">
      {ACHIEVEMENTS.map(a => {
        const p = a.progress(stats)
        const has = !!earned[a.id]
        return (
          <div key={a.id} className={`ck-ach ${has ? 'is-earned' : ''}`}>
            <span className="ck-ach-icon">{a.icon}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <b>{a.title}</b>
              <small>{a.desc}</small>
              <div className="ck-bar">
                <i style={{ width: `${Math.round((p.value / p.goal) * 100)}%` }} />
              </div>
              <small style={{ marginTop: 3 }}>{p.value}/{p.goal}</small>
            </div>
          </div>
        )
      })}
    </div>
  )
}
