import { type ReactNode } from 'react'
import { LayoutDashboard, UsersRound, ClipboardList, ClipboardCheck, GraduationCap, ChartColumnIncreasing, CalendarDays, LibraryBig, Megaphone, Ellipsis, Braces, FolderOpen, Settings, Moon, Sun, UserRound } from 'lucide-react'
import { learning } from '../../model'
import { navigateTo, type AppRoute } from '../../router'
import { BrandMark } from '../../components/ui/Primitives'
import { useSyncStatus } from '../../session'
import './teacher.css'

const nav = [
  ['overview','Overview',LayoutDashboard,'/teacher'],
  ['classes','Classes',UsersRound,'/teacher/classes'],
  ['assignments','Assignments',ClipboardList,'/teacher/assignments'],
  ['review','Review queue',ClipboardCheck,'/teacher/review'],
  ['gradebook','Gradebook',GraduationCap,'/teacher/gradebook'],
  ['analytics','Analytics',ChartColumnIncreasing,'/teacher/analytics'],
  ['planner','Planner',CalendarDays,'/teacher/planner'],
  ['resources','Resources',LibraryBig,'/teacher/resources'],
  ['announcements','Announcements',Megaphone,'/teacher/announcements'],
  ['lab','Code Lab',Braces,'/lab'],
  ['work','My Work',FolderOpen,'/work'],
  ['settings','Settings',Settings,'/settings']
] as const
const mobile = [nav[0],nav[1],nav[3],nav[6],['more','More',Ellipsis,'/teacher/more'] as const]
export function TeacherShell({route,dark,onToggleTheme,children,focusMode}: {route:AppRoute;dark:boolean;onToggleTheme:()=>void;children:ReactNode;focusMode?:boolean}) {
  const status=useSyncStatus()
  const current=route.section==='teacher'?route.teacherView||'overview':route.section==='classroom'?'classes':route.section
  const title=nav.find(n=>n[0]===current)?.[1]||'Teacher workspace'
  const navigation=(items:readonly (typeof nav[number]|typeof mobile[number])[],mobileNav=false)=>items.map(([id,label,Icon,path])=>{
    const active=current===id || (id==='more'&&!mobile.some(n=>n[0]===current))
    return <button key={id} type="button" className={active?'is-active':''} aria-current={active?'page':undefined} onClick={()=>navigateTo(path)}><Icon size={19} strokeWidth={1.8}/><span>{mobileNav&&id==='review'?'Review':label}</span></button>
  })
  if(focusMode) return <main>{children}</main>
  return <div className="teacher-shell">
    <aside className="teacher-sidebar">
      <button className="teacher-brand" onClick={()=>navigateTo('/teacher')}><BrandMark size={27}/><span><b>CodeLook</b><small>Teacher workspace</small></span></button>
      <nav aria-label="Teacher navigation">{navigation(nav)}</nav>
      <button className="teacher-account" onClick={()=>navigateTo(learning.address?'/settings/account':'/signup')}><UserRound size={20}/><span><strong>{learning.address?.split('@')[0]||'Guest teacher'}</strong><small>{learning.address?status:'Create an account'}</small></span></button>
    </aside>
    <div className="teacher-frame">
      <header className="teacher-topbar"><div className="teacher-topbar-title"><span className="teacher-mobile-brand"><BrandMark size={23}/></span><strong>{title}</strong></div><div className="teacher-topbar-actions"><button aria-label="Toggle theme" onClick={onToggleTheme}>{dark?<Sun size={19}/>:<Moon size={19}/>}</button><button aria-label="Account settings" onClick={()=>navigateTo('/settings/account')}><UserRound size={20}/></button></div></header>
      <main className="teacher-main">{children}</main>
    </div>
    <nav className="teacher-mobile-nav" aria-label="Teacher mobile navigation">{navigation(mobile,true)}</nav>
  </div>
}
export function TeacherMore() {
  return <div className="tw-page"><h1>Teaching tools</h1><div className="tw-more-list">{nav.filter(([id])=>!['overview','classes','review','planner'].includes(id)).map(([id,label,Icon,path])=><button key={id} onClick={()=>navigateTo(path)}><Icon size={20}/>{label}<span>›</span></button>)}</div></div>
}
