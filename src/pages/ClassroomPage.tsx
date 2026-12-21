import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Copy, Plus, RefreshCw, School, Users } from 'lucide-react'
import { labels, languages, learning, type Program } from '../model'
import { allowSend, submit } from '../runtime'
import { configured, list, read, uid, watch, write } from '../firebase'
import { classTarget } from '../Mobile'
import { navigateTo } from '../router'
import { Button, EmptyState, SmallDialog } from '../components/ui/Primitives'

type Test = { input: string; output: string }
type Task = { hint?: string; due?: string; id: string; title: string; description: string; starter: Program; cases: Test[] }
type Answer = { sent?: string; id: string; version: number; code: Program; step: number }
type Grade = { status?: 'graded'|'revision'; inlineComments?: {line:number;comment:string}[]; rubric?: number[]; score: number; comment: string; revision: number; version: number }
type Room = { title: string; owner: string; alias: string }

const CRITERIA = ['Correctness', 'Clarity', 'Test coverage']
const WEIGHTS = [50, 30, 20]

function Scoring({ review }: { review?: Grade }) {
  const [rubric, enable] = useState(!!review?.rubric)
  const [points, set] = useState(review?.rubric || [0, 0, 0])
  return (
    <div className="cl-scoring-fields">
      <label className="cl-checkbox-label">
        <input type="checkbox" name="rubric" checked={rubric} onChange={e => enable(e.target.checked)} />
        Use scoring rubric
      </label>
      {rubric && (
        <div className="cl-rubric-grid">
          {CRITERIA.map((name, i) => (
            <label key={name}>
              {name} / {WEIGHTS[i]}
              <input
                type="number"
                className="cl-input"
                min="0"
                max={WEIGHTS[i]}
                required
                name={'criterion' + i}
                defaultValue={points[i]}
                onChange={e => set(points.map((v, j) => (i === j ? Number(e.target.value) : v)))}
              />
            </label>
          ))}
        </div>
      )}
      <label>
        Score out of 100
        {rubric ? (
          <input className="cl-input" name="score" type="number" readOnly value={points.reduce((a, b) => a + b, 0)} />
        ) : (
          <input className="cl-input" type="number" name="score" min="0" max="100" required defaultValue={review?.score} />
        )}
      </label>
    </div>
  )
}

function safeURL(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : ''
  } catch {
    return ''
  }
}

function validProgram(p: Program): Program {
  if (!p || !languages.includes(p.language) || typeof p.source !== 'string' || typeof p.input !== 'string') {
    throw Error('Invalid shared program')
  }
  const files = p.files || {}
  const ext = { python: 'py', java: 'java', c: 'h', cpp: 'hpp' }[p.language]
  if (
    Object.entries(files).some(
      ([k, v]) =>
        !/^[a-zA-Z][a-zA-Z0-9_]{0,38}\.[a-z]+$/.test(k) ||
        k.split('.')[1] !== ext ||
        /^main\./i.test(k) ||
        typeof v !== 'string'
    )
  ) {
    throw Error('Invalid helper file')
  }
  return { language: p.language, source: p.source, input: p.input, files }
}

function packet(raw: string) {
  const data = JSON.parse(raw)
  return {
    sent: typeof data.sent === 'string' ? data.sent : undefined,
    code: validProgram(data.code),
    step: Number.isSafeInteger(data.step) && data.step > 0 ? data.step : 0
  }
}

function parseCases(text: string): Test[] {
  const rows = JSON.parse(text || '[]')
  if (!Array.isArray(rows) || rows.some(t => !t || typeof t.input !== 'string' || typeof t.output !== 'string')) {
    throw Error('Use a JSON array of { "input": "...", "output": "..." } objects (or [] for no automated checks).')
  }
  return rows.map(({ input, output }) => ({ input, output }))
}

export function ClassroomPage({
  classId,
  assignmentId,
  program,
  step
}: {
  classId?: string
  assignmentId?: string
  program: Program
  step: number
}) {
  const user = uid()
  if (!user) {
    return (
      <div className="cl-page cl-classroom-page">
        <header className="cl-page-header">
          <div className="cl-page-header-copy">
            <span className="cl-eyebrow">LEARNING COMMUNITIES</span>
            <h1 className="cl-page-heading">Classroom</h1>
            <p className="cl-subtitle">
              {configured
                ? 'Sign in to join a class with an invite code, create a class for your students, or submit assignments.'
                : 'Classrooms require Firebase Auth and Firestore configuration. Guest curriculum, Code Lab, and Practice remain fully available.'}
            </p>
          </div>
        </header>
        <EmptyState
          icon={<School size={24} />}
          title={configured ? 'Sign in to access Classroom' : 'Guest mode active'}
          description={
            configured
              ? 'Your classes, assignments, submissions, and feedback sync securely with your account.'
              : 'Configure Firebase environment variables in .env.local to enable Cloud Classroom features.'
          }
          action={
            configured ? (
              <Button variant="primary" onClick={() => navigateTo('/login')}>
                Sign in or create account <ArrowRight size={15} />
              </Button>
            ) : (
              <Button variant="primary" onClick={() => navigateTo('/learn')}>
                Explore Learn curriculum <ArrowRight size={15} />
              </Button>
            )
          }
        />
      </div>
    )
  }

  return <ClassroomDesk user={user} classId={classId} assignmentId={assignmentId} program={program} step={step} />
}

function ClassroomDesk({
  user,
  classId,
  assignmentId,
  program,
  step
}: {
  user: string
  classId?: string
  assignmentId?: string
  program: Program
  step: number
}) {
  const [joinDialog, setJoinDialog] = useState(false)
  const [createDialog, setCreateDialog] = useState(false)
  const [joinCode, setJoinCode] = useState('')
  const [alias, setAlias] = useState('')
  const [className, setClassName] = useState('')
  const [roomTitles, setRoomTitles] = useState<Record<string, string>>({})

  const [room, setRoom] = useState<Room>()
  const [tasks, setTasks] = useState<Task[]>([])
  const [news, setNews] = useState<{ text: string; link: string; date: number }[]>([])
  const [roster, setRoster] = useState<Record<string, string>>({})
  const [board, setBoard] = useState<Answer>()
  const [answers, setAnswers] = useState<Answer[]>([])
  const [grades, setGrades] = useState<Record<string, Grade>>({})
  const [selectedStudent, setSelectedStudent] = useState('')
  const [testResults, setTestResults] = useState<{ input: string; output: string; actual: string; ok: boolean; error: string; ms: number }[]>([])

  const [filter, setFilter] = useState('')
  const [studentQuery, setStudentQuery] = useState('')
  const [message, setMessage] = useState('')
  const [link, setLink] = useState('')
  const [taskTitle, setTaskTitle] = useState('')
  const [description, setDescription] = useState('')
  const [hint, setHint] = useState('')
  const [due, setDue] = useState('')
  const [cases, setCases] = useState('[]')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [copiedCode, setCopiedCode] = useState(false)
  const abortRef = useRef<AbortController | null>(null)

  const id = classId || ''
  const base = 'rooms/' + id
  const teacher = room?.owner === user
  const task = assignmentId ? tasks.find(t => t.id === assignmentId) : undefined
  const path = base + '/tasks/' + (assignmentId || '')
  const answer = answers.find(a => a.id === (teacher ? selectedStudent : user))
  const review = answer && grades[answer.id]
  const doneCount = answers.filter(a => grades[a.id]?.revision === a.version && grades[a.id]?.status !== 'revision')
  const own = () => ({ code: validProgram(program), step })

  useEffect(() => () => abortRef.current?.abort(), [])

  // Load room titles for the Classroom overview list
  useEffect(() => {
    if (classId) return
    let live = true
    Promise.all(
      learning.state.rooms.map(async k => {
        try {
          const r = await read('rooms/' + k)
          return [k, r?.title ? String(r.title) : k.slice(0, 8) + '…'] as const
        } catch {
          return [k, k.slice(0, 8) + '…'] as const
        }
      })
    ).then(pairs => {
      if (live) setRoomTitles(Object.fromEntries(pairs))
    })
    return () => {
      live = false
    }
  }, [classId, learning.state.rooms.length])

  // Load class details when classId is present
  useEffect(() => {
    if (!classId) {
      setRoom(undefined)
      setBoard(undefined)
      return
    }
    act(() => openRoom(classId))
  }, [classId])

  // Watch shared board
  useEffect(() => {
    if (!room || !id) return
    return watch(
      base + '/board/shared',
      (body, v) => {
        try {
          setBoard({ ...packet(body), version: v, id: 'shared' })
        } catch {
          setNotice('Unreadable shared revision')
        }
      },
      e => setNotice(e.message)
    )
  }, [base, room, id])

  // Load assignment submissions when assignmentId changes
  useEffect(() => {
    if (!room || !assignmentId || !tasks.some(t => t.id === assignmentId)) return
    act(() => loadTask(assignmentId))
  }, [room, assignmentId, tasks.length])

  async function act(fn: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setNotice('')
    try {
      await fn()
    } catch (e) {
      setNotice(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  async function fetchUpdates(root: string) {
    const notices = await list(root + '/notices')
    setNews(
      notices
        .flatMap(({ data }) => {
          try {
            const n = JSON.parse(data.body)
            return [{ text: String(n.text), link: safeURL(n.link), date: Number(n.date) }]
          } catch {
            return []
          }
        })
        .sort((a, b) => b.date - a.date)
    )
  }

  async function openRoom(key: string, join = false) {
    if (!/^[a-f0-9]{32}$/.test(key)) throw Error('Enter the full 32-character room code.')
    const root = 'rooms/' + key
    const data = await read(root)
    if (!data) throw Error('Class not found.')
    const owner = data.owner === user
    if (learning.read('role') === 'teacher' && !owner) { navigateTo('/teacher/classes', true); throw Error('This classroom is not owned by your teaching account.') }
    let member = owner ? undefined : await read(root + '/members/' + user)
    if (!owner && !member) {
      if (!join || !alias.trim()) throw Error('Enter a display name and join the class.')
      member = { alias: alias.trim() }
      await write(root + '/members/' + user, member, 0, true)
    }
    const entries = await list(root + '/tasks')
    const rows: Task[] = entries.map(({ key: taskKey, data: raw }) => {
      const t = JSON.parse(raw.body)
      return {
        id: taskKey,
        hint: String(t.hint || ''),
        due: typeof t.due === 'string' ? t.due : undefined,
        title: String(t.title),
        description: String(t.description),
        starter: validProgram(t.starter),
        cases: parseCases(JSON.stringify(t.cases))
      }
    })
    if (owner) {
      setRoster(Object.fromEntries((await list(root + '/members')).map(x => [x.key, String(x.data.alias)])))
    }
    if (!learning.state.rooms.includes(key) && learning.state.rooms.length < 500) {
      learning.state.rooms.push(key)
      learning.commit()
      document.dispatchEvent(new Event('lens-save'))
    }
    setNews([])
    setMessage('')
    setLink('')
    await fetchUpdates(root).catch(() => setNotice('Class updates unavailable. Check Firestore rules.'))
    setRoom({ title: String(data.title), owner: String(data.owner), alias: member?.alias || 'Teacher' })
    setFilter('')
    setStudentQuery('')
    setTasks(rows)
    setAnswers([])
    setGrades({})
    setTestResults([])
  }

  async function loadTask(k: string, who = '') {
    const ref = base + '/tasks/' + k
    const entries = async (group: string) => {
      if (teacher) return list(ref + '/' + group)
      const data = await read(ref + '/' + group + '/' + user)
      return data ? [{ key: user, data }] : []
    }
    const entriesA = (await entries('answers')).flatMap(({ key, data }) => {
      try {
        return [{ ...packet(data.body), id: key, version: data.version }]
      } catch {
        setNotice('Skipped an invalid submission.')
        return []
      }
    })
    setGrades(Object.fromEntries((await entries('reviews')).map(({ key, data }) => [key, { ...JSON.parse(data.body), version: data.version }])))
    setAnswers(entriesA)
    setSelectedStudent(who || entriesA[0]?.id || '')
    setTestResults([])
  }

  async function runChecks(p: Program) {
    if (!task || !allowSend(false)) return
    const controller = (abortRef.current = new AbortController())
    const lines: typeof testResults = []
    for (const [i, c] of task.cases.entries()) {
      if (controller.signal.aborted) break
      setNotice('Running case ' + (i + 1) + '…')
      const started = performance.now()
      const r = await submit({ ...p, input: c.input }, 'run', 'teacher', controller.signal, () => {})
      const ok = !r.error && r.output === c.output
      lines.push({ ...c, ok, actual: r.output, error: r.error, ms: Math.round(performance.now() - started) })
      setTestResults([...lines])
      if (r.error) break
    }
    setNotice('Practice checks finished. Teacher records official assessment.')
  }

  function openInLab(p: Program, reviewAtStep = 0) {
    if (task) {
      classTarget.back = {
        room: id,
        id: task.id,
        title: task.title,
        user,
        description: task.description,
        due: task.due,
        hint: task.hint,
        cases: task.cases
      }
    }
    window.lab.draft(p, reviewAtStep)
  }

  // 1. Overview: List of classes + Join / Create dialogs
  if (!classId) {
    return (
      <div className="cl-page cl-classroom-page">
        <header className="cl-work-header">
          <div>
            <span className="cl-eyebrow">LEARNING COMMUNITIES</span>
            <h1 className="cl-page-heading">Classroom</h1>
            <p className="cl-subtitle">
              Collaborate on live code boards, share assignments with automated checks, and review student submissions.
            </p>
          </div>
          <div className="cl-work-actions">
            <Button variant="secondary" onClick={() => setJoinDialog(true)}>
              <Users size={15} /> Join with code
            </Button>
            <Button variant="primary" onClick={() => setCreateDialog(true)}>
              <Plus size={15} /> Create class
            </Button>
          </div>
        </header>

        {notice && (
          <p className="cl-inline-banner" role="status">
            {notice}
          </p>
        )}

        {learning.state.rooms.length === 0 ? (
          <EmptyState
            icon={<School size={24} />}
            title="No classes joined yet"
            description="Join an existing class using its 32-character invite code, or create a new class to publish starter programs and assignments."
            action={
              <>
                <Button variant="primary" onClick={() => setJoinDialog(true)}>
                  Join class
                </Button>
                <Button variant="secondary" onClick={() => setCreateDialog(true)}>
                  Create class
                </Button>
              </>
            }
          />
        ) : (
          <section className="cl-panel">
            <div className="cl-panel-head">
              <h2>Your classes</h2>
              <span>{learning.state.rooms.length} saved</span>
            </div>
            <div className="cl-activity-list">
              {learning.state.rooms.map(k => (
                <button key={k} type="button" className="cl-activity-row" onClick={() => navigateTo(`/classroom/${k}`)}>
                  <School size={18} className="cl-icon-emerald" />
                  <div className="cl-activity-copy">
                    <strong>{roomTitles[k] || 'Class ' + k.slice(0, 8)}</strong>
                    <small className="cl-mono-inline">{k}</small>
                  </div>
                  <ArrowRight size={15} className="cl-row-arrow" />
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Small Dialog: Join Class */}
        <SmallDialog open={joinDialog} title="Join a class" onClose={() => setJoinDialog(false)}>
          <form
            className="cl-dialog-form"
            onSubmit={e => {
              e.preventDefault()
              act(async () => {
                await openRoom(joinCode.trim(), true)
                setJoinDialog(false)
                navigateTo(`/classroom/${joinCode.trim()}`)
              })
            }}
          >
            <label className="cl-field-label" htmlFor="join-room-code">Invite code</label>
            <input
              id="join-room-code"
              className="cl-input"
              placeholder="32-character room code"
              value={joinCode}
              onChange={e => setJoinCode(e.target.value.trim())}
            />
            <label className="cl-field-label" htmlFor="join-alias">Display name</label>
            <input
              id="join-alias"
              className="cl-input"
              maxLength={50}
              placeholder="Your name or nickname"
              value={alias}
              onChange={e => setAlias(e.target.value)}
            />
            {notice && <p className="cl-text-error">{notice}</p>}
            <div className="cl-dialog-actions">
              <Button type="button" variant="secondary" onClick={() => setJoinDialog(false)}>Cancel</Button>
              <Button type="submit" variant="primary" disabled={busy || !joinCode || !alias.trim()}>
                Join class
              </Button>
            </div>
          </form>
        </SmallDialog>

        {/* Small Dialog: Create Class */}
        <SmallDialog open={createDialog} title="Create a class" onClose={() => setCreateDialog(false)}>
          <form
            className="cl-dialog-form"
            onSubmit={e => {
              e.preventDefault()
              if (!className.trim()) return
              act(async () => {
                const key = crypto.randomUUID().replaceAll('-', '')
                await write('rooms/' + key, { title: className.trim(), owner: user }, 0, true)
                setCreateDialog(false)
                setClassName('')
                navigateTo(`/classroom/${key}`)
              })
            }}
          >
            <label className="cl-field-label" htmlFor="create-room-name">Class title</label>
            <input
              id="create-room-name"
              className="cl-input"
              placeholder="e.g. CS101 · Autumn"
              autoFocus
              value={className}
              onChange={e => setClassName(e.target.value)}
            />
            {notice && <p className="cl-text-error">{notice}</p>}
            <div className="cl-dialog-actions">
              <Button type="button" variant="secondary" onClick={() => setCreateDialog(false)}>Cancel</Button>
              <Button type="submit" variant="primary" disabled={busy || !className.trim()}>
                Create class
              </Button>
            </div>
          </form>
        </SmallDialog>
      </div>
    )
  }

  // 2. Assignment Detail Route (/classroom/:classId/assignments/:assignmentId)
  if (assignmentId && task) {
    return (
      <div className="cl-page cl-classroom-page">
        <div className="cl-classroom-topbar">
          <Button variant="ghost" size="sm" onClick={() => navigateTo(`/classroom/${id}`)}>
            <ArrowLeft size={15} /> Back to {room?.title || 'Class'}
          </Button>
          <div className="cl-classroom-topbar-actions">
            <Button variant="secondary" size="sm" onClick={() => act(() => loadTask(assignmentId))}>
              <RefreshCw size={14} /> Refresh submissions
            </Button>
          </div>
        </div>

        {notice && (
          <p className="cl-inline-banner" role="status">
            {notice}
          </p>
        )}

        <header className="cl-assignment-header">
          <div>
            <span className="cl-eyebrow">
              {room?.title} · {labels[task.starter.language]}
            </span>
            <h1 className="cl-page-heading">{task.title}</h1>
            {task.due && (
              <p className="cl-subtitle">
                Due {new Date(task.due).toLocaleString()}
                {Date.parse(task.due) < Date.now() ? ' · Deadline passed (late work accepted)' : ''}
              </p>
            )}
          </div>
          <div className="cl-work-actions">
            <Button variant="secondary" onClick={() => openInLab(task.starter)}>
              Open starter in Code Lab
            </Button>
            {!teacher && (
              <>
                {task.cases.length > 0 && (
                  <Button
                    variant="secondary"
                    disabled={busy || task.starter.language !== program.language}
                    onClick={() => act(() => runChecks(validProgram(program)))}
                  >
                    Test editor
                  </Button>
                )}
                <Button
                  variant="primary"
                  disabled={busy || !program.source || task.starter.language !== program.language}
                  onClick={() =>
                    act(async () => {
                      if (!confirm('Send your current Code Lab program to your teacher for review?')) return
                      await write(path + '/answers/' + user, { ...own(), sent: new Date().toISOString() }, answer?.version || 0)
                      await loadTask(assignmentId)
                      setNotice('Submission saved.')
                    })
                  }
                >
                  Submit editor
                </Button>
              </>
            )}
          </div>
        </header>

        <div className="cl-assignment-grid">
          <div className="cl-assignment-main">
            <section className="cl-panel">
              <h2>Instructions</h2>
              <p className="cl-prewrap">{task.description}</p>
              {task.hint && (
                <details className="cl-expected-disclosure">
                  <summary>Show hint</summary>
                  <p>{task.hint}</p>
                </details>
              )}
              <details className="cl-expected-disclosure">
                <summary>
                  {labels[task.starter.language]} starter &amp; {task.cases.length} test case(s)
                </summary>
                <pre className="cl-code-preview">{task.starter.source}</pre>
                <pre className="cl-code-preview">{JSON.stringify(task.cases, null, 2)}</pre>
              </details>
            </section>

            {testResults.length > 0 && (
              <section className="cl-panel">
                <h2>
                  Test results ({testResults.filter(r => r.ok).length} / {task.cases.length} passed)
                </h2>
                <div className="cl-test-results">
                  {testResults.map((r, idx) => (
                    <details key={idx} open={!r.ok} className={`cl-test-row-detail ${r.ok ? 'is-pass' : 'is-fail'}`}>
                      <summary>
                        <span>{r.ok ? '✓' : '×'}</span> Case {idx + 1} {r.ok ? 'passed' : 'failed'} · {r.ms} ms
                      </summary>
                      <pre>
                        Input:    {JSON.stringify(r.input)}
                        {'\n'}Expected: {JSON.stringify(r.output)}
                        {'\n'}Actual:   {JSON.stringify(r.actual)}
                        {r.error ? '\n' + r.error : ''}
                      </pre>
                    </details>
                  ))}
                </div>
              </section>
            )}

            {answer && (
              <section className="cl-panel">
                <div className="cl-panel-head">
                  <h2>
                    {teacher ? roster[answer.id] || 'Student' : 'Your submission'} · revision {answer.version}
                  </h2>
                  <div className="cl-work-actions">
                    <Button variant="secondary" size="sm" onClick={() => openInLab(answer.code, answer.step)}>
                      Open in Code Lab
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => act(() => runChecks(answer.code))}>
                      Test submission
                    </Button>
                  </div>
                </div>
                {answer.sent && (
                  <small className="cl-muted-note">
                    Submitted {new Date(answer.sent).toLocaleString()} · {labels[answer.code.language]}
                  </small>
                )}
                <pre className="cl-code-preview">{answer.code.source}</pre>

                {review && (
                  <div className="cl-callout-sage">
                    <strong>
                      Feedback on revision {review.revision} · {review.status === 'revision' ? 'Revision requested' : review.score + '/100'}
                    </strong>
                    <p>{review.comment}</p>
                    {review.inlineComments?.map((c,i)=><p key={i}><strong>Line {c.line}:</strong> {c.comment}</p>)}
                    {Array.isArray(review.rubric) && (
                      <div className="cl-rubric-summary">
                        {CRITERIA.map((name, i) => (
                          <span key={name}>
                            {name}: {Number(review.rubric?.[i])}/{WEIGHTS[i]}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {teacher && learning.read('role') === 'teacher' && <Button variant="primary" onClick={()=>navigateTo('/teacher/review/'+id+'/'+assignmentId+'/'+answer.id)}>Open teacher review</Button>}
                {teacher && learning.read('role') !== 'teacher' && (
                  <form
                    className="cl-review-form"
                    key={answer.id + ':' + answer.version + ':' + assignmentId}
                    onSubmit={e => {
                      e.preventDefault()
                      const data = new FormData(e.currentTarget)
                      act(async () => {
                        await write(
                          path + '/reviews/' + answer.id,
                          {
                            revision: answer.version,
                            score: Number(data.get('score')),
                            rubric: data.has('rubric') ? CRITERIA.map((_, i) => Number(data.get('criterion' + i))) : undefined,
                            comment: String(data.get('comment'))
                          },
                          review?.version || 0
                        )
                        await loadTask(assignmentId, answer.id)
                        setNotice('Review saved.')
                      })
                    }}
                  >
                    <h3>Assessment &amp; Feedback</h3>
                    <Scoring review={review} />
                    <label>
                      Feedback
                      <textarea className="cl-input" name="comment" required rows={3} defaultValue={review?.comment} />
                    </label>
                    <Button type="submit" variant="primary" disabled={busy}>
                      Save review
                    </Button>
                  </form>
                )}
              </section>
            )}
          </div>

          {teacher && (
            <aside className="cl-panel cl-roster-aside">
              <h2>Student roster</h2>
              <p className="cl-muted-note">
                {answers.length} submitted · {doneCount.length} reviewed ·{' '}
                {doneCount.length ? `Mean ${(doneCount.reduce((n, a) => n + grades[a.id].score, 0) / doneCount.length).toFixed(1)}/100` : 'No scores yet'}
              </p>
              <input
                className="cl-input"
                aria-label="Search students"
                placeholder="Filter students…"
                value={studentQuery}
                onChange={e => setStudentQuery(e.target.value)}
              />
              <div className="cl-roster-table-wrap">
                <table className="cl-roster-table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Rev</th>
                      <th>Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(roster)
                      .filter(([, name]) => name.toLowerCase().includes(studentQuery.toLowerCase()))
                      .map(([sid, name]) => {
                        const a = answers.find(x => x.id === sid)
                        const g = grades[sid]
                        return (
                          <tr key={sid}>
                            <td>
                              {a ? (
                                <button
                                  type="button"
                                  className="cl-text-link"
                                  aria-pressed={selectedStudent === sid}
                                  onClick={() => {
                                    setSelectedStudent(sid)
                                    setTestResults([])
                                  }}
                                >
                                  {name}
                                </button>
                              ) : (
                                name
                              )}
                            </td>
                            <td>{a ? 'v' + a.version : 'Pending'}</td>
                            <td>{a ? (g?.revision === a.version ? (g.status === 'revision' ? 'Revision requested' : g.score + '/100') : 'Review') : '—'}</td>
                          </tr>
                        )
                      })}
                  </tbody>
                </table>
              </div>
            </aside>
          )}
        </div>
      </div>
    )
  }

  // 3. Class Overview Route (/classroom/:classId)
  return (
    <div className="cl-page cl-classroom-page">
      <div className="cl-classroom-topbar">
        <Button variant="ghost" size="sm" onClick={() => navigateTo('/classroom')}>
          <ArrowLeft size={15} /> All classes
        </Button>
        <div className="cl-classroom-topbar-actions">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              navigator.clipboard?.writeText(id)
              setCopiedCode(true)
              setTimeout(() => setCopiedCode(false), 1800)
            }}
          >
            {copiedCode ? <Check size={14} /> : <Copy size={14} />}
            {copiedCode ? 'Copied code' : 'Copy invite code'}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => act(() => openRoom(id))}>
            <RefreshCw size={14} /> Refresh
          </Button>
        </div>
      </div>

      {notice && (
        <p className="cl-inline-banner" role="status">
          {notice}
        </p>
      )}

      <header className="cl-class-hero">
        <div>
          <span className="cl-eyebrow">{room?.alias || (teacher ? 'Teacher' : 'Student')}</span>
          <h1 className="cl-page-heading">{room?.title || 'Loading class…'}</h1>
          <p className="cl-subtitle">
            Room code: <code data-testid="invite">{id}</code>
          </p>
        </div>
      </header>

      <div className="cl-class-grid">
        <div className="cl-class-col">
          {/* Assignments */}
          <section className="cl-panel">
            <div className="cl-panel-head">
              <h2>Assignments</h2>
              <span>{tasks.length}</span>
            </div>
            {tasks.length > 0 && (
              <input
                type="search"
                className="cl-input"
                placeholder="Search assignments…"
                aria-label="Search assignments"
                value={filter}
                onChange={e => setFilter(e.target.value)}
              />
            )}
            {tasks.length === 0 ? (
              <p className="cl-muted-note">No assignments posted yet.</p>
            ) : (
              <div className="cl-activity-list">
                {tasks
                  .filter(t => t.title.toLowerCase().includes(filter.toLowerCase()))
                  .map(t => (
                    <button
                      key={t.id}
                      type="button"
                      className="cl-activity-row"
                      onClick={() => navigateTo(`/classroom/${id}/assignments/${t.id}`)}
                    >
                      <div className="cl-activity-copy">
                        <strong>{t.title}</strong>
                        <small>
                          {labels[t.starter.language]} · {t.due ? 'Due ' + new Date(t.due).toLocaleDateString() : 'Open'}
                        </small>
                      </div>
                      <ArrowRight size={15} className="cl-row-arrow" />
                    </button>
                  ))}
              </div>
            )}
          </section>

          {/* Teacher: Create Assignment */}
          {teacher && (
            <section className="cl-panel">
              <div className="cl-panel-head">
                <h2>New assignment</h2>
                <span>{Object.keys(roster).length} enrolled</span>
              </div>
              <p className="cl-muted-note">
                Your active Code Lab {labels[program.language]} program becomes the starter code.
              </p>
              <div className="cl-dialog-form">
                <label className="cl-field-label" htmlFor="assign-title">Assignment title</label>
                <input id="assign-title" className="cl-input" value={taskTitle} onChange={e => setTaskTitle(e.target.value)} />

                <label className="cl-field-label" htmlFor="assign-desc">Instructions</label>
                <textarea id="assign-desc" className="cl-input" rows={3} value={description} onChange={e => setDescription(e.target.value)} />

                <label className="cl-field-label" htmlFor="assign-hint">Hint (optional)</label>
                <input id="assign-hint" className="cl-input" value={hint} onChange={e => setHint(e.target.value)} />

                <label className="cl-field-label" htmlFor="assign-due">Deadline (optional)</label>
                <input id="assign-due" className="cl-input" type="datetime-local" value={due} onChange={e => setDue(e.target.value)} />

                <label className="cl-field-label" htmlFor="assign-cases">Test cases (JSON · optional array of input/output pairs)</label>
                <textarea id="assign-cases" className="cl-code-textarea" rows={4} value={cases} onChange={e => setCases(e.target.value)} />

                <div className="cl-work-actions">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setTaskTitle('Sum positive numbers')
                      setDescription('Read one line of 1 to 100 space-separated integers. Print the sum of the positive numbers followed by a newline. Print 0 when there are no positive values.')
                      setHint('Start the total at zero. Add a number only when it is greater than zero.')
                      setCases(JSON.stringify([{ input: '4 -1 7', output: '11\n' }, { input: '0', output: '0\n' }, { input: '-9 -2', output: '0\n' }], null, 2))
                    }}
                  >
                    Fill sample exercise
                  </Button>
                  <Button
                    variant="primary"
                    disabled={busy || !taskTitle.trim() || !description.trim() || !program.source}
                    onClick={() =>
                      act(async () => {
                        const key = crypto.randomUUID()
                        await write(base + '/tasks/' + key, {
                          title: taskTitle,
                          description,
                          hint,
                          due: due ? new Date(due).toISOString() : '',
                          starter: validProgram(program),
                          cases: parseCases(cases)
                        })
                        setTaskTitle('')
                        setDescription('')
                        setHint('')
                        setDue('')
                        setCases('[]')
                        await openRoom(id)
                        navigateTo(`/classroom/${id}/assignments/${key}`)
                      })
                    }
                  >
                    Assign to class
                  </Button>
                </div>
              </div>
            </section>
          )}
        </div>

        <div className="cl-class-col">
          {/* Announcements */}
          <section className="cl-panel">
            <h2>Class updates</h2>
            {teacher && (
              <details className="cl-expected-disclosure">
                <summary>Post an announcement</summary>
                <div className="cl-dialog-form">
                  <label className="cl-field-label" htmlFor="class-msg">Message</label>
                  <textarea id="class-msg" className="cl-input" rows={3} value={message} onChange={e => setMessage(e.target.value)} />
                  <label className="cl-field-label" htmlFor="class-link">Resource URL (HTTPS optional)</label>
                  <input id="class-link" className="cl-input" type="url" value={link} onChange={e => setLink(e.target.value)} />
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={busy || !message.trim()}
                    onClick={() =>
                      act(async () => {
                        if (link && !safeURL(link)) throw Error('Use an HTTPS link without embedded credentials.')
                        await write(base + '/notices/' + crypto.randomUUID(), { text: message.trim(), link, date: Date.now() })
                        setMessage('')
                        setLink('')
                        await fetchUpdates(base)
                        setNotice('Announcement published.')
                      })
                    }
                  >
                    Post to class
                  </Button>
                </div>
              </details>
            )}
            {news.length === 0 ? (
              <p className="cl-muted-note">No announcements yet.</p>
            ) : (
              <div className="cl-news-feed">
                {news.map((n, i) => (
                  <article key={i} className="cl-news-item">
                    <small>{new Date(n.date).toLocaleString()}</small>
                    <p>{n.text}</p>
                    {n.link && (
                      <a href={n.link} target="_blank" rel="noopener noreferrer">
                        Resource · {new URL(n.link).hostname}
                      </a>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Live Shared Board */}
          <section className="cl-panel">
            <h2>Live class board</h2>
            <p className="cl-muted-note">
              Share your active Code Lab snapshot with the class or load the latest shared revision.
            </p>
            {board && (
              <div className="cl-board-card">
                <small>
                  Revision {board.version} · {labels[board.code.language]} · step {board.step}
                </small>
                <pre className="cl-code-preview">{board.code.source}</pre>
                <Button variant="secondary" size="sm" onClick={() => window.lab.draft(board.code, board.step)}>
                  Open shared revision
                </Button>
              </div>
            )}
            <Button
              variant="secondary"
              disabled={busy || !program.source}
              onClick={() =>
                act(async () => {
                  if (!confirm('Share your current Code Lab editor with the entire class?')) return
                  await write(base + '/board/shared', own(), board?.version || 0)
                  setNotice('Published to class board.')
                })
              }
            >
              Publish active editor
            </Button>
          </section>
        </div>
      </div>
    </div>
  )
}
