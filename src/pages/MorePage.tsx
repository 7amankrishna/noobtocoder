import { ArrowLeft, ChevronRight, ExternalLink, UserRound } from 'lucide-react'
import { MOBILE_MORE_DESTINATIONS } from '../config/navigation'
import { learning } from '../model'
import { navigateTo } from '../router'
import './more.css'

export function MorePage({ panel }: { panel?: 'help' | 'about' }) {
  const address = learning.address
  if (panel) return (
    <div className="cl-page more-page">
      <button className="more-back" onClick={() => navigateTo('/more')}><ArrowLeft size={18}/> More</button>
      <h1>{panel === 'help' ? 'Help & Feedback' : 'About CodeLook'}</h1>
      {panel === 'help' ? <div className="more-list">
        <button className="more-row" onClick={() => navigateTo('/settings/session')}>Keyboard shortcuts & execution help <ChevronRight size={17}/></button>
        <a className="more-row" href="https://github.com/7amankrishna/noobtocoder/issues" target="_blank" rel="noreferrer">Report an issue or share feedback <ExternalLink size={17}/></a>
      </div> : <div className="more-about">
        <p>CodeLook is an interactive programming learning platform for Python, Java, C and C++. Learn through guided lessons, practice challenges and step-by-step code visualization.</p>
        <a className="more-row" href="https://github.com/7amankrishna/noobtocoder" target="_blank" rel="noreferrer">View source code <ExternalLink size={17}/></a>
      </div>}
    </div>
  )

  return (
    <div className="cl-page cl-more-page more-page">
      <button className="more-profile" onClick={() => navigateTo('/settings/account')} aria-label="Profile and account">
        <span className="more-avatar">{address ? address[0].toUpperCase() : <UserRound size={25}/>}</span>
        <span className="more-profile-copy">
          <strong>{address ? address.split('@')[0] : 'Guest learner'}</strong>
          <small>Profile &amp; account</small>
        </span>
        <ChevronRight size={19} aria-hidden="true"/>
      </button>
      <nav className="more-list" aria-label="More destinations">
        {MOBILE_MORE_DESTINATIONS.map(item => {
          const Icon = item.icon
          return <button key={item.path} type="button" className="more-row" onClick={() => navigateTo(item.path)}>
            <Icon size={20} aria-hidden="true"/><span>{item.label}</span><ChevronRight size={17} aria-hidden="true"/>
          </button>
        })}
      </nav>
    </div>
  )
}
