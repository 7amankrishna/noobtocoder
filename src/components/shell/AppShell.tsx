import { useEffect, useState, type ReactNode } from 'react'
import {
  Bell,
  ChevronRight,
  Cloud,
  LogIn,
  LogOut,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Sun,
  UserRound
} from 'lucide-react'
import {
  DESKTOP_BOTTOM_NAV,
  DESKTOP_PRIMARY_NAV,
  LAB_TOOLS,
  MOBILE_PRIMARY_NAV,
  type PrimarySection
} from '../../config/navigation'
import { labels, learning, type Lang } from '../../model'
import { useSyncStatus } from '../../session'
import { topics } from '../../course'
import { navigateTo, type AppRoute } from '../../router'
import { BrandMark } from '../ui/Primitives'
import { SearchPalette } from '../ui/SearchPalette'

interface AppShellProps {
  route: AppRoute
  dark: boolean
  onToggleTheme: () => void
  focusMode?: boolean
  children: ReactNode
}

function buildBreadcrumbs(route: AppRoute): { label: string; path?: string }[] {
  const crumbs: { label: string; path?: string }[] = []
  switch (route.section) {
    case 'home':
      crumbs.push({ label: 'Home' })
      break
    case 'learn':
      crumbs.push({ label: 'Program Library', path: '/learn' })
      crumbs.push({ label: labels[route.language], path: `/learn/${route.language}` })
      if (route.lessonId !== undefined && topics[route.lessonId]) {
        crumbs.push({ label: topics[route.lessonId] })
      }
      break
    case 'code':
      crumbs.push({ label: 'Learn', path: '/code' })
      if (route.codeView === 'placement') crumbs.push({ label: 'Placement' })
      else if (route.codeView === 'practice') crumbs.push({ label: 'Practice' })
      else if (route.codeView === 'explore') crumbs.push({ label: 'Explore' })
      else if (route.codeTopic) crumbs.push({ label: 'Learn', path: '/code/learn/' + route.language })
      break
    case 'lab': {
      crumbs.push({ label: 'Code Lab', path: '/lab' })
      const tool = LAB_TOOLS.find(t => t.id === route.labTool)
      if (tool) crumbs.push({ label: tool.label })
      if (route.labTool === 'syntax' || route.labTool === 'loops') {
        crumbs.push({ label: labels[route.language] })
      }
      break
    }
    case 'practice':
      crumbs.push({ label: 'Practice', path: '/practice' })
      if (route.challengeId) crumbs.push({ label: 'Exercise' })
      break
    case 'work':
      crumbs.push({ label: 'My Work' })
      break
    case 'classroom':
      crumbs.push({ label: 'Classroom', path: '/classroom' })
      if (route.classId) crumbs.push({ label: 'Class ' + route.classId.slice(0, 6) + '…', path: `/classroom/${route.classId}` })
      if (route.assignmentId) crumbs.push({ label: 'Assignment' })
      break
    case 'settings':
      crumbs.push({ label: 'Settings' })
      break
    case 'more':
      crumbs.push({ label: 'More' })
      break
    default:
      crumbs.push({ label: 'CodeLens' })
  }
  return crumbs
}

export function AppShell({ route, dark, onToggleTheme, focusMode = false, children }: AppShellProps) {
  const [collapsed, setCollapsed] = useState(() => learning.read('sidebar-collapsed') === '1')
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const syncStatus = useSyncStatus()
  const crumbs = buildBreadcrumbs(route)

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen(v => !v)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  function toggleSidebar() {
    const next = !collapsed
    setCollapsed(next)
    learning.write('sidebar-collapsed', next ? '1' : '0')
  }

  const isNavActive = (id: PrimarySection) => {
    if (id === 'more' && (route.section === 'work' || route.section === 'classroom' || route.section === 'settings' || route.section === 'more')) {
      return true
    }
    return route.section === id
  }

  const userAddress = learning.address
  const roleLabel = learning.read('role') === 'teacher' ? 'Teacher' : 'Student'
  const syncLabel = userAddress ? (learning.dirty ? 'Unsynced' : syncStatus) : 'Guest · Local'

  if (focusMode) {
    return (
      <div className="cl-shell cl-shell-focus">
        <main className="cl-main cl-main-focus">{children}</main>
      </div>
    )
  }

  return (
    <div className={`cl-shell ${collapsed ? 'is-collapsed' : ''} ${route.section === 'lab' ? 'cl-shell-lab' : ''} ${route.section === 'practice' ? 'cl-shell-practice' : ''} ${route.section === 'practice' && route.challengeId ? 'cl-shell-practice-task' : ''} ${route.section === 'more' ? 'cl-shell-more' : ''}`}>
      {/* Desktop Deep Forest Sidebar */}
      <aside className="cl-sidebar" aria-label="Primary navigation">
        <div className="cl-sidebar-top">
          <a
            href="#/"
            className="cl-sidebar-brand"
            onClick={e => { e.preventDefault(); navigateTo('/') }}
            title="CodeLens Home"
          >
            <BrandMark size={24} onDark />
            <span className="cl-sidebar-wordmark">CodeLens</span>
          </a>
          <button
            type="button"
            className="cl-sidebar-collapse"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={toggleSidebar}
          >
            {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
          </button>
        </div>

        <nav className="cl-sidebar-nav" aria-label="Workspace sections">
          {DESKTOP_PRIMARY_NAV.map(item => {
            const Icon = item.icon
            const active = isNavActive(item.id)
            return (
              <button
                key={item.id}
                type="button"
                className={`cl-nav-item ${active ? 'is-active' : ''}`}
                aria-current={active ? 'page' : undefined}
                title={collapsed ? item.label : undefined}
                onClick={() => navigateTo(item.path)}
              >
                <Icon size={18} strokeWidth={1.85} />
                <span className="cl-nav-label">{item.label}</span>
              </button>
            )
          })}
        </nav>

        <div className="cl-sidebar-footer">
          {DESKTOP_BOTTOM_NAV.map(item => {
            const Icon = item.icon
            const active = isNavActive(item.id)
            return (
              <button
                key={item.id}
                type="button"
                className={`cl-nav-item ${active ? 'is-active' : ''}`}
                aria-current={active ? 'page' : undefined}
                title={collapsed ? item.label : undefined}
                onClick={() => navigateTo(item.path)}
              >
                <Icon size={18} strokeWidth={1.85} />
                <span className="cl-nav-label">{item.label}</span>
              </button>
            )
          })}

          <div className="cl-profile-anchor">
            <button
              type="button"
              className="cl-profile-btn"
              aria-expanded={profileMenuOpen}
              title={userAddress || 'Guest account'}
              onClick={() => setProfileMenuOpen(v => !v)}
            >
              <span className="cl-avatar" aria-hidden="true">
                {userAddress ? userAddress[0].toUpperCase() : <UserRound size={15} />}
              </span>
              <span className="cl-profile-meta">
                <strong>{userAddress ? userAddress.split('@')[0] : 'Guest learner'}</strong>
                <small>{roleLabel}</small>
              </span>
            </button>

            {profileMenuOpen && (
              <div className="cl-profile-popover" role="menu">
                <div className="cl-popover-head">
                  <small>{userAddress || 'Local browser session'}</small>
                  <span className="cl-sync-badge">{syncLabel}</span>
                </div>
                <button type="button" role="menuitem" onClick={() => { setProfileMenuOpen(false); navigateTo('/settings/account') }}>
                  <UserRound size={15} /> Profile &amp; Preferences
                </button>
                {userAddress ? (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={async () => {
                      setProfileMenuOpen(false)
                      if (confirm('Sign out? Unsaved editor drafts will stay in this browser.')) {
                        await window.accountSync?.logout()
                        navigateTo('/')
                      }
                    }}
                  >
                    <LogOut size={15} /> Sign out
                  </button>
                ) : (
                  <>
                    <button type="button" role="menuitem" onClick={() => { setProfileMenuOpen(false); navigateTo('/login') }}>
                      <LogIn size={15} /> Log in
                    </button>
                    <button type="button" role="menuitem" onClick={() => { setProfileMenuOpen(false); navigateTo('/signup') }}>
                      <UserRound size={15} /> Sign up
                    </button>
                    <button type="button" role="menuitem" onClick={() => { setProfileMenuOpen(false); navigateTo('/forgot-password') }}>
                      <UserRound size={15} /> Forgot password
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="cl-workspace-frame">
        {/* Compact Top Header */}
        <header className="cl-topbar">
          <div className="cl-topbar-left">
            <a
              href="#/"
              className="cl-mobile-brand"
              onClick={e => { e.preventDefault(); navigateTo('/') }}
              aria-label="CodeLens Home"
            >
              <BrandMark size={22} />
            </a>
            <nav className="cl-breadcrumbs" aria-label="Breadcrumb">
              {crumbs.map((c, idx) => (
                <span key={idx} className="cl-crumb-segment">
                  {idx > 0 && <ChevronRight size={14} className="cl-crumb-sep" aria-hidden="true" />}
                  {c.path && idx < crumbs.length - 1 ? (
                    <a href={'#' + c.path} onClick={e => { e.preventDefault(); navigateTo(c.path!) }}>
                      {c.label}
                    </a>
                  ) : (
                    <span className={idx === crumbs.length - 1 ? 'cl-crumb-current' : ''}>{c.label}</span>
                  )}
                </span>
              ))}
            </nav>
            {route.section === 'lab' && <span className="cl-lab-mobile-title">Code Lab</span>}
          </div>

          <div className="cl-topbar-right">
            <button
              type="button"
              className="cl-search-trigger"
              aria-label="Search workspace"
              onClick={() => setPaletteOpen(true)}
            >
              <Search size={15} />
              <span className="cl-search-placeholder">Search…</span>
              <kbd>Ctrl K</kbd>
            </button>

            {route.section === 'lab' && (
              <button type="button" className="cl-icon-btn cl-lab-mobile-account" aria-label="Account and settings" onClick={() => navigateTo('/more')}>
                <UserRound size={20} />
              </button>
            )}
            {userAddress ? (
              <button
                type="button"
                className={`cl-sync-pill ${learning.dirty ? 'is-dirty' : ''}`}
                title={`Cloud sync: ${syncLabel}`}
                onClick={() => navigateTo('/settings/account')}
              >
                <Cloud size={14} />
                <span className="syncLink">{syncStatus}</span>
              </button>
            ) : (
              <div className="cl-topbar-auth">
                <a
                  href="#/login"
                  className="cl-auth-login-link"
                  onClick={e => {
                    e.preventDefault()
                    navigateTo('/login')
                  }}
                >
                  Log in
                </a>
                <a
                  href="#/signup"
                  className="cl-auth-signup-link"
                  onClick={e => {
                    e.preventDefault()
                    navigateTo('/signup')
                  }}
                >
                  Sign up
                </a>
              </div>
            )}

            <div className="cl-notif-wrap">
              <button
                type="button"
                className="cl-icon-btn"
                aria-label="Notifications"
                aria-expanded={notifOpen}
                onClick={() => setNotifOpen(v => !v)}
              >
                <Bell size={17} />
              </button>
              {notifOpen && (
                <div className="cl-notif-popover" role="region" aria-label="Notifications">
                  <strong>Workspace status</strong>
                  <p>{learning.warning || (userAddress ? `Signed in as ${userAddress}. Sync status: ${syncLabel}.` : 'Progress and drafts are saved locally in this browser.')}</p>
                  {learning.state.rooms.length > 0 && (
                    <button type="button" className="cl-text-link" onClick={() => { setNotifOpen(false); navigateTo('/classroom') }}>
                      View {learning.state.rooms.length} enrolled {learning.state.rooms.length === 1 ? 'class' : 'classes'}
                    </button>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              className="cl-icon-btn"
              aria-label="Toggle theme"
              title={dark ? 'Switch to Warm Ivory light theme' : 'Switch to Evergreen dark theme'}
              onClick={onToggleTheme}
            >
              {dark ? <Sun size={17} /> : <Moon size={17} />}
            </button>
          </div>
        </header>

        <main className="cl-main">{children}</main>
      </div>

      {/* Mobile Bottom Navigation (5 destinations) */}
      <nav className="cl-mobile-nav" aria-label="Mobile navigation">
        {MOBILE_PRIMARY_NAV.map(item => {
          const Icon = item.icon
          const active = isNavActive(item.id) || (item.id === 'code' && route.section === 'learn')
          return (
            <button
              key={item.id}
              type="button"
              className={`cl-mobile-nav-item ${active ? 'is-active' : ''}`}
              aria-current={active ? 'page' : undefined}
              onClick={() => navigateTo(item.path)}
            >
              <Icon size={20} strokeWidth={1.85} />
              <span>{item.label}</span>
            </button>
          )
        })}
      </nav>

      <SearchPalette open={paletteOpen} lang={route.language} onClose={() => setPaletteOpen(false)} />
    </div>
  )
}
