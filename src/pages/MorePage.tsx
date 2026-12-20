import { ArrowRight, KeyRound, LogIn, UserPlus } from 'lucide-react'
import { LAB_TOOLS, MOBILE_MORE_DESTINATIONS } from '../config/navigation'
import { learning } from '../model'
import { navigateTo } from '../router'
import { Button } from '../components/ui/Primitives'

export function MorePage() {
  return (
    <div className="cl-page cl-more-page">
      <header className="cl-page-header">
        <div className="cl-page-header-copy">
          <span className="cl-eyebrow">WORKSPACE</span>
          <h1 className="cl-page-heading">More</h1>
          <p className="cl-subtitle">Manage your account, saved programs, classes, settings, and Code Lab tools.</p>
        </div>
      </header>

      <section className="cl-panel">
        <h2>Account &amp; cloud sync</h2>
        {learning.address ? (
          <div className="cl-activity-list">
            <button type="button" className="cl-activity-row" onClick={() => navigateTo('/settings/account')}>
              <div className="cl-activity-copy">
                <strong>{learning.address}</strong>
                <small>Signed in · {learning.state.projects.length} / 20 programs synced</small>
              </div>
              <ArrowRight size={15} className="cl-row-arrow" />
            </button>
          </div>
        ) : (
          <div className="cl-more-auth">
            <p className="cl-muted-note">Sign in to sync up to 20 programs and join Classroom.</p>
            <div className="cl-work-actions">
              <Button variant="primary" size="sm" onClick={() => navigateTo('/login')}>
                <LogIn size={14} /> Log in
              </Button>
              <Button variant="secondary" size="sm" onClick={() => navigateTo('/signup')}>
                <UserPlus size={14} /> Sign up
              </Button>
              <Button variant="ghost" size="sm" onClick={() => navigateTo('/forgot-password')}>
                <KeyRound size={14} /> Reset password
              </Button>
            </div>
          </div>
        )}
      </section>

      <section className="cl-panel">
        <h2>Workspace destinations</h2>
        <div className="cl-activity-list">
          {MOBILE_MORE_DESTINATIONS.map(item => {
            const Icon = item.icon
            return (
              <button key={item.id} type="button" className="cl-activity-row" onClick={() => navigateTo(item.path)}>
                <Icon size={18} className="cl-icon-emerald" />
                <div className="cl-activity-copy">
                  <strong>{item.label}</strong>
                  <small>{item.description}</small>
                </div>
                <ArrowRight size={15} className="cl-row-arrow" />
              </button>
            )
          })}
        </div>
      </section>

      <section className="cl-panel">
        <h2>Code Lab tools</h2>
        <div className="cl-activity-list">
          {LAB_TOOLS.map(tool => {
            const Icon = tool.icon
            return (
              <button key={tool.id} type="button" className="cl-activity-row" onClick={() => navigateTo(tool.path)}>
                <Icon size={18} className="cl-icon-emerald" />
                <div className="cl-activity-copy">
                  <strong>{tool.label}</strong>
                  <small>{tool.description}</small>
                </div>
                <ArrowRight size={15} className="cl-row-arrow" />
              </button>
            )
          })}
        </div>
      </section>
    </div>
  )
}
