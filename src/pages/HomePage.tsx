import { useEffect, useState } from 'react'
import { ArrowRight, BookOpen, CheckCircle2, ClipboardList, Code2, FolderOpen, MessageSquareText, School } from 'lucide-react'
import { labels, languages, learning, type Lang } from '../model'
import { topics } from '../course'
import { defaultLang, navigateTo } from '../router'
import { Button, LanguageBadge, ProgressBar } from '../components/ui/Primitives'
import { useCodeLookState } from '../features/learning/useCodeLook'
import { loadManifest } from '../features/learning/curriculum'
import type { Manifest } from '../features/learning/types'
import { deadlineLabel, loadClassAgenda, type AgendaItem } from './homeAgenda'
import './home.css'

type Track = { lang: Lang; kind: 'guided' | 'adaptive'; title: string; done: number; total: number; path: string; review: boolean }

function guidedTracks(): Track[] {
  const preferred = defaultLang()
  return [preferred, ...languages.filter(l => l !== preferred)].flatMap(lang => {
    const raw = learning.read('resume:' + lang)
    const last = raw !== null && raw.trim() !== '' ? Number(raw) : -1
    const hasResume = Number.isInteger(last) && last >= 0 && last < topics.length
    const completed = topics.map((_, i) => learning.read('master:' + lang + ':' + i) === 'yes')
    const done = completed.filter(Boolean).length
    if (!hasResume && done === 0) return []
    const review = done === topics.length
    const next = hasResume && !completed[last] ? last :
      completed.findIndex((yes, i) => !yes && (!hasResume || i > last))
    const index = next >= 0 ? next : Math.max(0, completed.indexOf(false))
    return [{ lang, kind: 'guided', title: review ? 'Guided course complete' : topics[index], done, total: topics.length,
      path: review ? '/learn/' + lang : '/learn/' + lang + '/' + index, review }]
  })
}

function openAssignment(item: AgendaItem) {
  navigateTo('/classroom/' + item.room + '/assignments/' + item.id)
}

export function AssignmentSection({ items, reviews = false }: { items: AgendaItem[]; reviews?: boolean }) {
  const [expanded, setExpanded] = useState(false)
  const heading = reviews ? 'Submissions to review' : 'Your assignments'
  const count = reviews ? items.reduce((n, item) => n + (item.reviewCount || 0), 0) : items.length
  return <section className="home-agenda" aria-label={heading}>
    <header className="home-agenda-head">
      <div><span className="home-agenda-kicker"><ClipboardList size={16} /> Classroom</span>
        <h2>{heading}</h2><span className="home-agenda-summary">{count} {reviews ? 'awaiting review' : 'to complete'}</span></div>
      <button className="home-agenda-link" type="button" onClick={() => navigateTo('/classroom')}>View classroom <ArrowRight size={15} /></button>
    </header>
    <div className="home-agenda-list">
      {(expanded ? items : items.slice(0, 3)).map((item, index) => {
        const status = deadlineLabel(item.due)
        return <button key={item.room + '/' + item.id} className={'home-assignment-row' + (index === 0 ? ' is-first' : '')}
          type="button" onClick={() => openAssignment(item)}>
          <span className="home-row-icon"><ClipboardList size={19} /></span>
          <span className="home-assignment-copy"><strong>{item.title}</strong><small>{item.className}</small></span>
          <span className="home-assignment-meta"><span className={'home-due ' + (reviews ? 'neutral' : status.tone)}>{reviews ? item.reviewCount + ' to review' : status.label}</span>
            <span className="home-assignment-action">{reviews ? 'Review' : 'Open assignment'} <ArrowRight size={16} /></span></span>
        </button>
      })}
      {items.length > 3 && <button type="button" className="home-show-more cl-text-link" onClick={() => setExpanded(v => !v)}>
        {expanded ? 'Show fewer' : 'Show all ' + items.length}
      </button>}
    </div>
  </section>
}

export function HomePage() {
  // Account sync and local saves notify the Home page without polling Firebase.
  const [, refreshProfile] = useState(0)
  useEffect(() => {
    const refresh = () => refreshProfile(n => n + 1)
    document.addEventListener('lens-save', refresh)
    return () => document.removeEventListener('lens-save', refresh)
  }, [])
  const teacher = learning.read('role') === 'teacher'
  const address = learning.address
  const roomKey = JSON.stringify(learning.state.rooms)
  const scope = JSON.stringify([address, roomKey])
  const [retry, setRetry] = useState(0)
  const [agenda, setAgenda] = useState<{ scope: string; items: AgendaItem[]; incomplete: boolean }>()
  const hasClasses = !!address && learning.state.rooms.length > 0
  const activeAgenda = agenda?.scope === scope ? agenda : undefined
  const [manifests, setManifests] = useState<Partial<Record<Lang, Manifest>>>({})
  const adaptive = useCodeLookState()
  const adaptiveLangs = languages.filter(l => Object.values(adaptive.mastery[l] || {}).some(m => m.lastSeen || m.completed))
  const adaptiveKey = adaptiveLangs.join(',')

  useEffect(() => {
    if (!hasClasses) return
    let live = true
    async function refresh() {
      try {
        const f = await import('../firebase')
        const user = f.uid()
        if (!user) throw Error('Not signed in')
        const result = await loadClassAgenda(f, user, JSON.parse(roomKey), () => !live)
        if (live) setAgenda({ scope, ...result })
      } catch {
        if (live) setAgenda({ scope, items: [], incomplete: true })
      }
    }
    void refresh()
    return () => { live = false }
  }, [hasClasses, roomKey, scope, retry])

  useEffect(() => {
    let live = true
    for (const lang of adaptiveKey.split(',').filter(Boolean) as Lang[]) {
      void loadManifest(lang).then(m => { if (live) setManifests(old => ({ ...old, [lang]: m })) }).catch(() => {})
    }
    return () => { live = false }
  }, [adaptiveKey])

  const adaptiveTracks: Track[] = adaptiveLangs.map(lang => {
    const manifest = manifests[lang]
    const mastery = adaptive.mastery[lang] || {}
    const valid = manifest?.topics || []
    const unfinished = valid.filter(t => !mastery[t.id]?.completed)
    const last = unfinished.slice().sort((a, b) => (mastery[b.id]?.lastSeen || 0) - (mastery[a.id]?.lastSeen || 0))[0]
    const review = !!manifest && !unfinished.length
    const seen = Object.values(mastery).filter(m => m.completed).length
    return { lang, kind: 'adaptive', title: last?.title || (review ? 'Learning path complete' : 'Interactive lessons'),
      done: manifest ? valid.filter(t => mastery[t.id]?.completed).length : seen, total: valid.length,
      path: last ? '/code/learn/' + lang + '/' + last.id : '/code/learn/' + lang, review }
  })
  const tracks = [...adaptiveTracks, ...guidedTracks()]
  const pending = activeAgenda?.items.filter(a => a.status === 'pending') || []
  const reviews = activeAgenda?.items.filter(a => a.status === 'review') || []
  const feedback = activeAgenda?.items.filter(a => a.status === 'feedback') || []
  const projects = learning.state.projects.slice().sort((a, b) => (b.time || 0) - (a.time || 0)).slice(0, 3)
  const now = new Date()
  const hour = now.getHours()
  const greeting = teacher ? 'Teaching desk.' : hour < 12 ? 'Good morning.' : hour < 18 ? 'Good afternoon.' : 'Good evening.'
  const preferred = defaultLang()

  return <div className="cl-page cl-home home-workspace">
    <header className="cl-greeting home-greeting">
      <div><span className="cl-eyebrow">{now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</span>
        <h1 className="cl-hero-heading">{greeting}</h1></div>
    </header>

    <div id="agenda" className="home-agenda-region">
      {hasClasses && !activeAgenda && <div className="home-class-status" role="status"><School size={17} /> Checking your classroom assignments…</div>}
      {pending.length > 0 && <AssignmentSection items={pending} />}
      {reviews.length > 0 && <AssignmentSection items={reviews} reviews />}
      {hasClasses && activeAgenda?.incomplete && <div className="home-class-status" role="status"><School size={17} /><span>Some class updates couldn’t be loaded.</span>
        <button className="cl-text-link" onClick={() => { setAgenda(undefined); setRetry(n => n + 1) }}>Retry</button></div>}
    </div>

    <div className={'home-content' + (projects.length || feedback.length ? ' has-aside' : '')}>
      <div className="home-learning">
        {tracks.length > 0 ? <section className="home-learning-panel" aria-label="Your learning">
          <div className="home-section-head"><h2>Continue learning</h2></div>
          {tracks.map(track => <div key={track.kind + track.lang} className="home-track">
            <div className="home-track-heading"><LanguageBadge lang={track.lang} showLabel /><span className="home-track-type">{track.kind === 'adaptive' ? 'CodeLook' : 'Guided lessons'}</span></div>
            <h3>{track.title}</h3>
            <div className="home-track-bottom">
              {track.total > 0 && <div className="home-track-progress"><small>{track.done} / {track.total} completed</small>
                <ProgressBar value={track.done} max={track.total} label={labels[track.lang] + ' ' + track.kind + ' progress'} /></div>}
              <Button variant="primary" onClick={() => navigateTo(track.path)}>{track.review ? 'Review course' : 'Continue lesson'} <ArrowRight size={16} /></Button>
            </div>
          </div>)}
        </section> : !teacher && <section className="home-welcome" aria-label="Start learning">
          <div className="home-welcome-icon"><BookOpen size={26} /></div>
          <div className="home-welcome-copy"><h2>Start learning {labels[preferred]}.</h2>
            <p>Build confidence with interactive exercises or guided code walkthroughs.</p>
            <div className="home-welcome-actions">
              <Button variant="gold" onClick={() => navigateTo('/code/learn/' + preferred)}>Explore CodeLook <ArrowRight size={16} /></Button>
              <button type="button" className="home-agenda-link" onClick={() => navigateTo('/learn/' + preferred + '/0')}>Start guided lesson <ArrowRight size={15} /></button>
            </div></div>
        </section>}
        {teacher && <section className="home-learning-panel home-teacher-tools">
          <div className="home-section-head"><h2>Teaching tools</h2></div>
          <button className="home-simple-row" onClick={() => navigateTo('/classroom')}><School size={19}/><span><strong>Manage classrooms</strong><small>Create assignments and review work</small></span><ArrowRight size={16}/></button>
          <button className="home-simple-row" onClick={() => navigateTo('/lab')}><Code2 size={19}/><span><strong>Prepare starter code</strong><small>Open Code Lab</small></span><ArrowRight size={16}/></button>
        </section>}
      </div>
      {(feedback.length > 0 || projects.length > 0) && <aside className="home-aside">
        {feedback.length > 0 && <section className="home-learning-panel" aria-label="Teacher feedback">
          <div className="home-section-head"><h2>Teacher feedback</h2><button className="cl-text-link" onClick={() => navigateTo('/classroom')}>View all</button></div>
          {feedback.slice(0, 3).map(item => <button key={item.room + '/' + item.id} className="home-simple-row" onClick={() => openAssignment(item)}>
            <MessageSquareText size={19}/><span><strong>{item.title}</strong><small>{item.className}{item.comment ? ' · ' + item.comment : ''}</small></span>
            {item.revisionRequested && <span className="home-score">Revision requested</span>}{item.score !== undefined && <span className="home-score">{item.score}/100</span>}<ArrowRight size={16}/>
          </button>)}
        </section>}
        {projects.length > 0 && <section className="home-learning-panel" aria-label="Recent work">
          <div className="home-section-head"><h2>Recent work</h2><button className="cl-text-link" onClick={() => navigateTo('/work')}>View all</button></div>
          {projects.map((p, i) => <button key={i} className="home-simple-row" onClick={() => window.lab.open(p)}>
            <FolderOpen size={19}/><span><strong>{p.name}</strong><small>{labels[p.language]}{p.time ? ' · ' + new Date(p.time).toLocaleDateString(undefined, {day: 'numeric', month: 'short'}) : ''}</small></span><ArrowRight size={16}/>
          </button>)}
        </section>}
      </aside>}
    </div>

    {!hasClasses && !teacher ? <div className="home-class-status"><School size={17}/><span>{address ? 'Have a class invite?' : 'Learning with a teacher?'}</span>
      <button className="cl-text-link" onClick={() => navigateTo(address ? '/classroom' : '/login')}>{address ? 'Join a class' : 'Log in to join a class'} <ArrowRight size={14}/></button></div> :
      hasClasses && activeAgenda && !activeAgenda.incomplete && !pending.length && !reviews.length &&
      <div className="home-class-status"><CheckCircle2 size={17}/><span>No pending classroom work.</span><button className="cl-text-link" onClick={() => navigateTo('/classroom')}>View classroom</button></div>}
  </div>
}
