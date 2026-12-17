import { ArrowRight } from 'lucide-react'
import { LAB_TOOLS, MOBILE_MORE_DESTINATIONS } from '../config/navigation'
import { navigateTo } from '../router'

export function MorePage() {
  return (
    <div className="cl-page cl-more-page">
      <header className="cl-page-header">
        <div className="cl-page-header-copy">
          <span className="cl-eyebrow">WORKSPACE</span>
          <h1 className="cl-page-heading">More</h1>
          <p className="cl-subtitle">Manage saved programs, classes, settings, and specialized Code Lab tools.</p>
        </div>
      </header>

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
