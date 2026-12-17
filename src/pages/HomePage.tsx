import { useEffect, useState } from 'react'
import { ArrowRight, BookOpen, CheckCircle2, Circle, ClipboardList, FolderOpen, School, Sparkles } from 'lucide-react'
import { labels, languages, learning, tasks, type Lang } from '../model'
import { guidance, topics } from '../course'
import { defaultLang, navigateTo, resumeLesson } from '../router'
import { Button, LanguageBadge, ProgressBar } from '../components/ui/Primitives'

interface AssignmentPreview {
  title: string
  detail: string
  room: string
  id: string
}

export function HomePage() {
  const [lang] = useState<Lang>(defaultLang)
  const teacher = learning.read('role') === 'teacher'
  const currentLessonIndex = (() => {
    const r = resumeLesson(lang)
    if (learning.read('master:' + lang + ':' + r) !== 'yes') return r
    const next = topics.findIndex((_, j) => learning.read('master:' + lang + ':' + j) !== 'yes')
    return next < 0 ? r : next
  })()

  const completedInLang = topics.filter((_, i) => learning.read('master:' + lang + ':' + i) === 'yes').length
  const state = learning.state
  const [assignments, setAssignments] = useState<AssignmentPreview[]>([])
  const [classNotice, setClassNotice] = useState('')

  useEffect(() => {
    let live = true
    async function loadClasses() {
      if (!learning.address || !state.rooms.length) return
      setClassNotice('Checking upcoming classwork…')
      try {
        const f = await import('../firebase')
        if (!live || !f.uid()) return
        const items: AssignmentPreview[] = []
        for (const key of state.rooms.slice(0, 6)) {
          const base = 'rooms/' + key
          const room = await f.read(base)
          if (!room || teacher !== (room.owner === f.uid())) continue
          const list = await f.list(base + '/tasks')
          for (const entry of list) {
            const task = JSON.parse(entry.data.body)
            let detail = task.due ? 'Due ' + new Date(task.due).toLocaleDateString() : 'Open'
            if (teacher) {
              const [answers, reviews] = await Promise.all([f.list(base + '/tasks/' + entry.key + '/answers'), f.list(base + '/tasks/' + entry.key + '/reviews')])
              const graded = new Map(reviews.map(r => [r.key, JSON.parse(r.data.body).revision]))
              const pending = answers.filter(a => graded.get(a.key) !== a.data.version).length
              detail = `${answers.length} submitted · ${pending} to review`
            } else {
              const [a, r] = await Promise.all(['answers', 'reviews'].map(p => f.read(base + '/tasks/' + entry.key + '/' + p + '/' + f.uid())))
              const g = r && JSON.parse(r.body)
              if (a) detail = g?.revision === a.version ? `Graded · ${g.score}/100` : `Submitted · v${a.version}`
              else if (task.due && Date.parse(task.due) < Date.now()) detail = 'Overdue · ' + detail
            }
            items.push({ title: String(task.title), detail: `${room.title} · ${detail}`, room: key, id: entry.key })
          }
        }
        if (live) {
          setAssignments(items.slice(0, 4))
          setClassNotice('')
        }
      } catch {
        if (live) setClassNotice('Could not refresh class updates.')
      }
    }
    loadClasses()
    return () => {
      live = false
    }
  }, [learning.address, state.rooms.length, teacher])

  const now = new Date()
  const hour = now.getHours()
  const greeting = teacher
    ? 'Teaching desk.'
    : hour < 12
    ? 'Good morning.'
    : hour < 18
    ? 'Good afternoon.'
    : 'Good evening.'
  const dateLabel = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }).toUpperCase()

  const upcomingLessons = [
    currentLessonIndex,
    ...topics.map((_, idx) => idx).filter(idx => idx > currentLessonIndex)
  ].slice(0, 3)

  return (
    <div className="cl-page cl-home">
      {/* Editorial Greeting */}
      <section className="cl-greeting">
        <span className="cl-eyebrow">{dateLabel}</span>
        <h1 className="cl-hero-heading">{greeting}</h1>
        <p className="cl-subtitle">
          {teacher
            ? 'Craft starter programs in Code Lab, publish assignments, and review student submissions.'
            : `Continue your ${labels[lang]} track, test ideas in Code Lab, or tackle a practice challenge.`}
        </p>
      </section>

      {/* Primary Visual Anchor: Continue Learning */}
      <section className="cl-continue-hero" aria-label="Continue learning">
        <svg className="cl-hero-art" viewBox="0 0 320 200" aria-hidden="true">
          <circle cx="250" cy="40" r="95" fill="none" stroke="currentColor" strokeWidth="0.9" />
          <circle cx="250" cy="40" r="62" fill="none" stroke="currentColor" strokeWidth="0.9" />
          <path d="M180 185 L295 70 M220 195 L310 105" stroke="currentColor" strokeWidth="0.8" />
        </svg>

        <div className="cl-continue-body">
          <div className="cl-continue-meta">
            <LanguageBadge lang={lang} showLabel />
            <span>{teacher ? 'Teacher Studio' : `Lesson ${currentLessonIndex + 1} of ${topics.length}`}</span>
          </div>
          <h2>{teacher ? 'Prepare a guided exercise' : topics[currentLessonIndex]}</h2>
          <p>
            {teacher
              ? 'Prototype starter code and trace steps in Code Lab before assigning it to your class.'
              : guidance(lang, currentLessonIndex)[0]}
          </p>

          {!teacher && (
            <div className="cl-continue-progress">
              <div className="cl-continue-progress-label">
                <span>{labels[lang]} progress</span>
                <span>{completedInLang} / {topics.length} completed</span>
              </div>
              <ProgressBar value={completedInLang} max={topics.length} label="Current language progress" gold />
            </div>
          )}
        </div>

        <div className="cl-continue-action">
          {teacher ? (
            <Button variant="gold" size="lg" onClick={() => navigateTo('/lab')}>
              Open Code Lab <ArrowRight size={17} />
            </Button>
          ) : (
            <Button variant="gold" size="lg" onClick={() => navigateTo(`/learn/${lang}/${currentLessonIndex}`)}>
              {completedInLang === topics.length ? 'Review lesson' : 'Continue lesson'} <ArrowRight size={17} />
            </Button>
          )}
        </div>
      </section>

      {/* Two-Column Content Grid */}
      <div className="cl-home-grid">
        <div className="cl-home-col">
          {/* Learning Progress across all 4 languages as clean rows */}
          <section className="cl-panel">
            <div className="cl-panel-head">
              <h2>Language progress</h2>
              <button type="button" className="cl-text-link" onClick={() => navigateTo('/learn')}>
                View curriculum
              </button>
            </div>
            <div className="cl-lang-rows">
              {languages.map(l => {
                const count = topics.filter((_, i) => learning.read('master:' + l + ':' + i) === 'yes').length
                return (
                  <button
                    key={l}
                    type="button"
                    className="cl-lang-row"
                    onClick={() => navigateTo(`/learn/${l}`)}
                  >
                    <LanguageBadge lang={l} />
                    <div className="cl-lang-row-main">
                      <div className="cl-lang-row-title">
                        <strong>{labels[l]}</strong>
                        <span>{count} / {topics.length}</span>
                      </div>
                      <ProgressBar value={count} max={topics.length} label={`${labels[l]} completion`} />
                    </div>
                    <ArrowRight size={15} className="cl-row-arrow" />
                  </button>
                )
              })}
            </div>
          </section>

          {/* Next Up / Lesson Sequence */}
          <section className="cl-panel">
            <div className="cl-panel-head">
              <h2>Up next in {labels[lang]}</h2>
              <button type="button" className="cl-text-link" onClick={() => navigateTo('/practice')}>
                {state.solved.length}/{tasks.length} challenges
              </button>
            </div>
            <div className="cl-activity-list">
              {upcomingLessons.map(idx => {
                const isDone = learning.read('master:' + lang + ':' + idx) === 'yes'
                return (
                  <button
                    key={idx}
                    type="button"
                    className="cl-activity-row"
                    onClick={() => navigateTo(`/learn/${lang}/${idx}`)}
                  >
                    {isDone ? <CheckCircle2 size={17} className="cl-icon-success" /> : <Circle size={17} className="cl-icon-muted" />}
                    <div className="cl-activity-copy">
                      <strong>{String(idx + 1).padStart(2, '0')} · {topics[idx]}</strong>
                      <small>{isDone ? 'Completed' : 'Guided lesson'}</small>
                    </div>
                    <ArrowRight size={15} className="cl-row-arrow" />
                  </button>
                )
              })}
            </div>
          </section>
        </div>

        <div className="cl-home-col">
          {/* Recent Activity & Saved Work */}
          <section className="cl-panel">
            <div className="cl-panel-head">
              <h2>Recent activity</h2>
              <button type="button" className="cl-text-link" onClick={() => navigateTo('/work')}>
                All programs
              </button>
            </div>
            {state.projects.length > 0 ? (
              <div className="cl-activity-list">
                {state.projects.slice(0, 4).map((project, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="cl-activity-row"
                    onClick={() => window.lab.open(project)}
                  >
                    <FolderOpen size={17} className="cl-icon-emerald" />
                    <div className="cl-activity-copy">
                      <strong>{project.name}</strong>
                      <small>
                        {labels[project.language]} · {project.time ? new Date(project.time).toLocaleDateString() : 'Saved program'}
                      </small>
                    </div>
                    <ArrowRight size={15} className="cl-row-arrow" />
                  </button>
                ))}
              </div>
            ) : (
              <div className="cl-compact-empty">
                <Sparkles size={18} />
                <div>
                  <strong>No saved programs yet</strong>
                  <p>Experiment in Code Lab and save snippets to My Work to see them here.</p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => navigateTo('/lab')}>
                  Open Lab
                </Button>
              </div>
            )}
          </section>

          {/* Contextual Upcoming Assignments (compact when empty) */}
          <section className="cl-panel" id="agenda">
            <div className="cl-panel-head">
              <h2>{teacher ? 'Submissions to review' : 'Upcoming assignments'}</h2>
              <button type="button" className="cl-text-link" onClick={() => navigateTo('/classroom')}>
                Open Classroom
              </button>
            </div>

            {assignments.length > 0 ? (
              <div className="cl-activity-list">
                {assignments.map(item => (
                  <button
                    key={item.room + item.id}
                    type="button"
                    className="cl-activity-row"
                    onClick={() => navigateTo(`/classroom/${item.room}/assignments/${item.id}`)}
                  >
                    <ClipboardList size={17} className="cl-icon-emerald" />
                    <div className="cl-activity-copy">
                      <strong>{item.title}</strong>
                      <small>{item.detail}</small>
                    </div>
                    <ArrowRight size={15} className="cl-row-arrow" />
                  </button>
                ))}
              </div>
            ) : (
              <div className="cl-compact-empty">
                <School size={18} />
                <div>
                  <strong>{classNotice || (learning.address ? 'No pending assignments' : 'Join a class')}</strong>
                  <p>
                    {learning.address
                      ? 'Join a class with an invite code or create your own in Classroom.'
                      : 'Sign in when ready to join classes, submit work, and receive teacher feedback.'}
                  </p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => navigateTo('/classroom')}>
                  <BookOpen size={14} /> Open
                </Button>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
