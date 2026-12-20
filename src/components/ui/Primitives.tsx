import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { labels, type Lang } from '../../model'
import { X } from 'lucide-react'

export function BrandMark({ size = 24, onDark = false }: { size?: number; onDark?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="cl-brand-mark">
      <path
        d="M8 4 2 12l6 8m8-16 6 8-6 8"
        stroke={onDark ? 'var(--text-on-dark)' : 'var(--accent-primary)'}
        fill="none"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="9.5" y="9.5" width="5" height="5" rx="1.2" fill="var(--accent-gold)" />
    </svg>
  )
}

const LANG_CODE: Record<Lang, string> = {
  python: 'PY',
  java: 'JV',
  c: 'C',
  cpp: 'C++'
}

export function LanguageBadge({ lang, showLabel = false }: { lang: Lang; showLabel?: boolean }) {
  return (
    <span className="cl-lang-badge" data-lang={lang}>
      <span className="cl-lang-mono" aria-hidden="true">{LANG_CODE[lang]}</span>
      {showLabel && <span>{labels[lang]}</span>}
    </span>
  )
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'gold' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
}

export function Button({ variant = 'secondary', size = 'md', className = '', ...rest }: ButtonProps) {
  return <button {...rest} className={`cl-btn cl-btn-${variant} cl-btn-${size} ${className}`.trim()} />
}

export function ProgressBar({ value, max, label, gold = false }: { value: number; max: number; label?: string; gold?: boolean }) {
  const safeMax = Math.max(1, max)
  const pct = Math.min(100, Math.max(0, Math.round((value / safeMax) * 100)))
  return (
    <div className={`cl-progress ${gold ? 'cl-progress-gold' : ''}`} role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={safeMax}>
      <div className="cl-progress-fill" style={{ width: `${pct}%` }} />
    </div>
  )
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
  serif = true
}: {
  eyebrow?: string
  title: string
  subtitle?: string
  actions?: ReactNode
  serif?: boolean
}) {
  return (
    <header className="cl-page-header">
      <div className="cl-page-header-copy">
        {eyebrow && <span className="cl-eyebrow">{eyebrow}</span>}
        <h1 className={serif ? 'cl-serif-heading' : 'cl-sans-heading'}>{title}</h1>
        {subtitle && <p className="cl-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="cl-page-header-actions">{actions}</div>}
    </header>
  )
}

export function EmptyState({
  icon,
  title,
  description,
  action
}: {
  icon?: ReactNode
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="cl-empty-state">
      {icon && <div className="cl-empty-icon">{icon}</div>}
      <h3>{title}</h3>
      <p>{description}</p>
      {action && <div className="cl-empty-actions">{action}</div>}
    </div>
  )
}

export function SmallDialog({
  open,
  title,
  onClose,
  children
}: {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
}) {
  if (!open) return null
  return (
    <div className="cl-dialog-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="cl-small-dialog" role="dialog" aria-modal="true" aria-label={title}>
        <div className="cl-small-dialog-head">
          <h2>{title}</h2>
          <button type="button" className="cl-icon-btn" aria-label="Close dialog" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="cl-small-dialog-body">{children}</div>
      </div>
    </div>
  )
}
