import { useEffect, useMemo, useRef, useState } from 'react'
import { BookOpen, Search, CornerDownLeft } from 'lucide-react'
import { DESKTOP_BOTTOM_NAV, DESKTOP_PRIMARY_NAV, LAB_TOOLS } from '../../config/navigation'
import { labels, languages, type Lang } from '../../model'
import { topics } from '../../course'
import { navigateTo } from '../../router'

export interface PaletteItem {
  id: string
  label: string
  group: string
  icon: typeof BookOpen
  action: () => void
}

export function SearchPalette({
  open,
  lang,
  onClose
}: {
  open: boolean
  lang: Lang
  onClose: () => void
}) {
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      setQuery('')
      setActiveIndex(0)
      requestAnimationFrame(() => inputRef.current?.focus())
    }
  }, [open])

  const items = useMemo<PaletteItem[]>(() => {
    const nav = [...DESKTOP_PRIMARY_NAV, ...DESKTOP_BOTTOM_NAV].map(item => ({
      id: 'nav-' + item.id,
      label: item.label,
      group: 'Workspace',
      icon: item.icon,
      action: () => navigateTo(item.path)
    }))

    const tools = LAB_TOOLS.map(tool => ({
      id: 'tool-' + tool.id,
      label: tool.label,
      group: 'Code Lab',
      icon: tool.icon,
      action: () => navigateTo(tool.path)
    }))

    const langs = languages.map(l => ({
      id: 'lang-' + l,
      label: `${labels[l]} curriculum`,
      group: 'Languages',
      icon: BookOpen,
      action: () => navigateTo(`/learn/${l}`)
    }))

    const lessonsList = topics.map((title, idx) => ({
      id: `lesson-${lang}-${idx}`,
      label: `${labels[lang]} · ${String(idx + 1).padStart(2, '0')} ${title}`,
      group: 'Lessons',
      icon: BookOpen,
      action: () => navigateTo(`/learn/${lang}/${idx}`)
    }))

    return [...nav, ...tools, ...langs, ...lessonsList]
  }, [lang])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items.slice(0, 14)
    return items.filter(item =>
      item.label.toLowerCase().includes(q) || item.group.toLowerCase().includes(q)
    ).slice(0, 16)
  }, [items, query])

  if (!open) return null

  function choose(item: PaletteItem) {
    onClose()
    item.action()
  }

  return (
    <div
      className="cl-dialog-backdrop"
      role="presentation"
      onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="cl-command-palette" role="dialog" aria-modal="true" aria-label="Search workspace">
        <div className="cl-command-input-row">
          <Search size={17} />
          <input
            ref={inputRef}
            placeholder="Search pages, tools, languages and lessons…"
            value={query}
            onChange={e => { setQuery(e.target.value); setActiveIndex(0) }}
            onKeyDown={e => {
              if (e.key === 'Escape') { e.preventDefault(); onClose(); return }
              if (e.key === 'ArrowDown') { e.preventDefault(); setActiveIndex(i => Math.min(filtered.length - 1, i + 1)); return }
              if (e.key === 'ArrowUp') { e.preventDefault(); setActiveIndex(i => Math.max(0, i - 1)); return }
              if (e.key === 'Enter' && filtered[activeIndex]) {
                e.preventDefault()
                choose(filtered[activeIndex])
              }
            }}
          />
          <kbd>Esc</kbd>
        </div>
        <div className="cl-command-results">
          {filtered.length === 0 ? (
            <p className="cl-command-empty">No matching tool or lesson found.</p>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon
              return (
                <button
                  key={item.id}
                  type="button"
                  className={idx === activeIndex ? 'is-active' : ''}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => choose(item)}
                >
                  <Icon size={16} />
                  <span className="cl-command-label">{item.label}</span>
                  <span className="cl-command-group">{item.group}</span>
                  {idx === activeIndex && <CornerDownLeft size={14} className="cl-command-enter" />}
                </button>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
