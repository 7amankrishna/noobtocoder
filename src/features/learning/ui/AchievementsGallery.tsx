import { useEffect, useRef, useState, type CSSProperties } from 'react'
import {
  ArrowLeft, Award, Boxes, Bug, CalendarDays, Check, ChevronRight,
  Construction, Download, GitFork, Globe2, Hammer, Pin, Repeat2, Sprout,
  Target, Terminal, type LucideIcon,
} from 'lucide-react'
import { badgeCollection, filterBadges, validFeatured, type BadgeFilter, type CollectionBadge } from '../achievementGallery'
import { type AchievementStats } from '../rewards'
import { achievementStats, toggleFeaturedAchievement, useCodeLookState } from '../useCodeLook'
import { navigateTo } from '../../../router'
import './achievements.css'

const symbols: Record<string, LucideIcon> = {
  'hello-world': Terminal, 'first-steps': Sprout, 'loop-master': Repeat2,
  'logic-architect': GitFork, 'bug-hunter': Bug, 'memory-wizard': Boxes,
  'problem-solver': Hammer, sharpshooter: Target, 'consistent-coder': CalendarDays,
  'project-builder': Construction, polyglot: Globe2,
}
const filters: { id: BadgeFilter; label: string }[] = [
  { id: 'all', label: 'All' }, { id: 'earned', label: 'Earned' }, { id: 'progress', label: 'In progress' },
]

export function BadgeArt({ badge, large = false }: { badge: CollectionBadge; large?: boolean }) {
  const Icon = symbols[badge.id] || Award
  const state = badge.unlocked ? 'earned' : badge.tier ? badge.tier.toLowerCase() : 'locked'
  const recent = badge.unlocked && Date.now() - badge.date < 12000
  return (
    <span className={`medal medal--${state}${large ? ' medal--large' : ''}${recent ? ' medal--recent' : ''}`} aria-hidden="true"
      style={{ '--medal-progress': `${badge.fraction * 360}deg` } as CSSProperties}>
      {!badge.unlocked && badge.value > 0 && <span className="medal-progress" />}
      <span className="medal-outline" />
      <span className="medal-face">
        <span className="medal-inner" />
        <Icon className="medal-symbol" strokeWidth={1.8} />
        <span className="medal-notch medal-notch--left" />
        <span className="medal-notch medal-notch--right" />
      </span>
      {badge.unlocked && <span className="medal-check"><Check strokeWidth={3} /></span>}
    </span>
  )
}

function Status({ badge }: { badge: CollectionBadge }) {
  if (badge.unlocked) return <span className="medal-status medal-status--earned"><Check size={12} strokeWidth={2.5} /> {badge.tier || 'Earned'}</span>
  return <span className="medal-status">{badge.tier && <strong>{badge.tier} · </strong>}{badge.value}/{badge.goal}</span>
}

/** Export an original, theme-aware badge image; native sharing if supported, download otherwise. */
async function shareBadge(badge: CollectionBadge, source: HTMLElement) {
  const theme = getComputedStyle(source)
  const token = (name: string) => theme.getPropertyValue(name).trim()
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1080
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Image export is unavailable.')
  ctx.fillStyle = token('--surface-canvas')
  ctx.fillRect(0, 0, 1080, 1080)
  ctx.fillStyle = token('--text-secondary')
  ctx.textAlign = 'center'
  ctx.font = '600 38px system-ui'
  ctx.fillText('CodeLook · Achievement earned', 540, 110)
  const polygon = (radius: number) => {
    ctx.beginPath()
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4 - Math.PI / 2
      const x = 540 + Math.cos(angle) * radius, y = 440 + Math.sin(angle) * radius
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.closePath()
  }
  ctx.fillStyle = token('--accent-gold')
  polygon(245); ctx.fill()
  ctx.fillStyle = token('--accent-primary')
  polygon(222); ctx.fill()
  ctx.strokeStyle = token('--text-on-emerald')
  ctx.lineWidth = 4
  ctx.beginPath(); ctx.arc(540, 440, 174, 0, Math.PI * 2); ctx.stroke()
  const icon = source.querySelector('svg.medal-symbol')?.cloneNode(true) as SVGElement | undefined
  if (!icon) throw new Error('Badge artwork is unavailable.')
  icon.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  icon.setAttribute('stroke', token('--text-on-emerald'))
  icon.setAttribute('width', '230')
  icon.setAttribute('height', '230')
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(icon)], { type: 'image/svg+xml;charset=utf-8' }))
  try {
    const img = new Image()
    await new Promise<void>((resolve, reject) => { img.onload = () => resolve(); img.onerror = () => reject(new Error('Could not render badge.')); img.src = url })
    ctx.drawImage(img, 425, 325, 230, 230)
  } finally { URL.revokeObjectURL(url) }
  ctx.fillStyle = token('--text-primary')
  ctx.font = '700 64px system-ui'
  ctx.fillText(badge.title, 540, 780, 960)
  ctx.fillStyle = token('--text-secondary')
  ctx.font = '400 33px system-ui'
  ctx.fillText(badge.desc, 540, 850, 950)
  ctx.font = '600 30px system-ui'
  ctx.fillText(badge.tier ? `${badge.tier} badge` : 'Achievement unlocked', 540, 950)
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('Image export failed.')), 'image/png'))
  const file = new File([blob], `codelook-${badge.id}.png`, { type: 'image/png' })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: `${badge.title} · CodeLook` })
      return
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return
    }
  }
  const download = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = download; link.download = file.name
  document.body.append(link); link.click(); link.remove()
  window.setTimeout(() => URL.revokeObjectURL(download), 1000)
}

export function AchievementsGallery({ stats, earned, featured }: {
  stats: AchievementStats; earned: Record<string, number>; featured?: string[]
}) {
  const [filter, setFilter] = useState<BadgeFilter>('all')
  const [selected, setSelected] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)
  const [message, setMessage] = useState('')
  const detailRef = useRef<HTMLElement>(null)
  const galleryRef = useRef<HTMLElement>(null)
  const returnFocus = useRef<string | null>(null)
  const badges = badgeCollection(stats, earned)
  const unlocked = badges.filter(b => b.unlocked).length
  const pinned = validFeatured(featured, earned)
  const badge = badges.find(b => b.id === selected)

  useEffect(() => {
    if (badge) {
      detailRef.current?.focus({ preventScroll: true })
      detailRef.current?.scrollIntoView({ block: 'nearest' })
    } else if (returnFocus.current) {
      galleryRef.current?.querySelector<HTMLButtonElement>(`[data-achievement="${returnFocus.current}"]`)?.focus()
      returnFocus.current = null
    }
  }, [selected]) // focus only when navigating between the detail and gallery

  function back() {
    returnFocus.current = selected
    setSelected(null)
    setMessage('')
  }

  async function exportImage() {
    if (!badge || !detailRef.current || exporting) return
    setExporting(true); setMessage('')
    try { await shareBadge(badge, detailRef.current) }
    catch { setMessage('Could not export the badge. Please try again.') }
    finally { setExporting(false) }
  }

  return (
    <section className="achievement-gallery" aria-label="Achievements" ref={galleryRef}>
      <div className="achievement-heading">
        <h2>Achievements</h2>
        <span className="achievement-total">{`${unlocked} of ${badges.length} earned`}</span>
      </div>
      <progress className="achievement-meter" value={unlocked} max={badges.length} aria-label="Achievements earned" />
      {badge ? (
        <section className="achievement-detail" ref={detailRef} tabIndex={-1} aria-label={badge.title}>
          <button type="button" className="achievement-back" onClick={back}><ArrowLeft size={17} /> Back to badges</button>
          <div className="achievement-detail-main">
            <BadgeArt badge={badge} large />
            <h3>{badge.title}</h3>
            <p>{badge.desc}</p>
            <Status badge={badge} />
            {badge.unlocked && Number.isFinite(badge.date) && <small>Unlocked {new Date(badge.date).toLocaleDateString(undefined, { dateStyle: 'medium' })}</small>}
          </div>
          {!badge.unlocked && <progress className="achievement-meter" aria-label={`${badge.title} progress`} value={badge.value} max={badge.goal} />}
          {badge.goals.length > 0 && <ol className="achievement-tiers" aria-label="Achievement tiers">
            {(['Bronze', 'Silver', 'Gold'] as const).map((tier, i) => {
              const complete = i === 2 ? badge.unlocked : badge.value >= badge.goals[i]
              return <li key={tier} className={complete ? 'is-complete' : ''}>
                <span>{complete ? <Check size={16} /> : <Award size={16} />}</span>
                <strong>{tier}</strong><small>{badge.goals[i]}</small>
              </li>
            })}
          </ol>}
          {badge.unlocked && <div className="achievement-actions">
            <button type="button" className="achievement-action" aria-pressed={pinned.includes(badge.id)} disabled={!pinned.includes(badge.id) && pinned.length >= 3}
              onClick={() => toggleFeaturedAchievement(badge.id)}>
              <Pin size={16} /> {pinned.includes(badge.id) ? 'Remove from showcase' : pinned.length >= 3 ? 'Showcase full (3/3)' : 'Feature on profile'}
            </button>
            <button type="button" className="achievement-action" disabled={exporting} onClick={exportImage}><Download size={16} /> {exporting ? 'Preparing…' : 'Share badge'}</button>
          </div>}
          {message && <p role="status" className="achievement-message">{message}</p>}
        </section>
      ) : <>
        <div className="achievement-filters" role="group" aria-label="Filter achievements">
          {filters.map(f => <button type="button" key={f.id} aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>{f.label}</button>)}
        </div>
        {filterBadges(badges, filter).length > 0 ? <div className="achievement-grid">
          {filterBadges(badges, filter).map(b => <button type="button" className="achievement-tile" data-achievement={b.id}
            aria-label={`${b.title}, ${b.unlocked ? 'earned' : `${b.value} of ${b.goal}`}${b.tier ? `, ${b.tier}` : ''}`}
            key={b.id} onClick={() => setSelected(b.id)}>
            <BadgeArt badge={b} /><strong>{b.title}</strong><Status badge={b} />
            {pinned.includes(b.id) && <Pin className="achievement-pinned" size={13} aria-label="Featured on profile" />}
          </button>)}
        </div> : <p className="achievement-empty">{filter === 'earned' ? 'Your earned badges will appear here.' : 'Start a lesson or challenge to make progress.'}</p>}
      </>}
    </section>
  )
}

export function BadgeShowcase({ language }: { language: string }) {
  const state = useCodeLookState()
  const pinned = validFeatured(state.profile.featuredAchievements, state.profile.achievements)
  const badges = badgeCollection(achievementStats(state), state.profile.achievements)
  return (
    <div className="achievement-showcase">
      {pinned.length > 0 ? <div className="achievement-showcase-grid">
        {pinned.map(id => {
          const badge = badges.find(b => b.id === id)!
          return <div key={id}><BadgeArt badge={badge} /><strong>{badge.title}</strong></div>
        })}
      </div> : <p>Feature up to three earned badges on your learning profile.</p>}
      <button type="button" className="achievement-showcase-link" onClick={() => navigateTo(`/code/progress/${language}`)}>Manage achievement showcase <ChevronRight size={16} /></button>
    </div>
  )
}
