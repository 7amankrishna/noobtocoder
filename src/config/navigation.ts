import {
  House,
  BookOpen,
  Braces,
  GraduationCap,
  Target,
  FolderOpen,
  School,
  Settings,
  Menu,
  ChartNoAxesColumn,
  CircleHelp,
  Info,
  Code2,
  FunctionSquare,
  Repeat,
  Network,
  Route,
  GitCompare,
  type LucideIcon
} from 'lucide-react'

export type PrimarySection = 'home' | 'learn' | 'code' | 'lab' | 'practice' | 'work' | 'classroom' | 'settings' | 'more' | 'welcome' | 'teacher'
export type LabTool = 'syntax' | 'functions' | 'loops' | 'data-structures' | 'algorithms' | 'compare'

export interface NavItem {
  id: PrimarySection
  label: string
  shortLabel?: string
  path: string
  icon: LucideIcon
  description: string
}

export interface LabToolItem {
  id: LabTool
  label: string
  path: string
  icon: LucideIcon
  description: string
}

/**
 * Primary desktop sidebar destinations (strictly 6 core items).
 * Edit this list to customize labels, order, icons, or routes.
 */
export const DESKTOP_PRIMARY_NAV: NavItem[] = [
  { id: 'home', label: 'Home', path: '/', icon: House, description: 'Continue learning, progress & recent activity' },
  { id: 'code', label: 'Learn', path: '/code', icon: GraduationCap, description: 'Adaptive lessons, XP, mastery & the Voice Tutor' },
  { id: 'learn', label: 'Program Library', path: '/learn', icon: BookOpen, description: 'Structured curriculum across Python, Java, C & C++' },
  { id: 'lab', label: 'Code Lab', path: '/lab', icon: Braces, description: 'Interactive IDE, execution trace & visualizations' },
  { id: 'practice', label: 'Practice', path: '/practice', icon: Target, description: 'Coding exercises, checkpoints & challenges' },
  { id: 'work', label: 'My Work', path: '/work', icon: FolderOpen, description: 'Saved programs, helper files & cloud backups' },
  { id: 'classroom', label: 'Classroom', path: '/classroom', icon: School, description: 'Classes, assignments, submissions & feedback' }
]

/**
 * Bottom sidebar utility items.
 */
export const DESKTOP_BOTTOM_NAV: NavItem[] = [
  { id: 'settings', label: 'Settings', path: '/settings', icon: Settings, description: 'Appearance, editor, session and account preferences' }
]

/**
 * Mobile bottom navigation (strictly 5 destinations).
 */
export const MOBILE_PRIMARY_NAV: NavItem[] = [
  { id: 'home', label: 'Home', path: '/', icon: House, description: 'Dashboard' },
  { id: 'code', label: 'Learn', path: '/code', icon: GraduationCap, description: 'Adaptive lessons & XP' },
  { id: 'lab', label: 'Lab', path: '/lab', icon: Braces, description: 'Code Lab' },
  { id: 'practice', label: 'Practice', path: '/practice', icon: Target, description: 'Challenges' },
  { id: 'more', label: 'More', path: '/more', icon: Menu, description: 'My Work, Classroom & Settings' }
]

/**
 * Contextual Code Lab tools (revealed inside Code Lab, never crowding the global sidebar).
 */
export const LAB_TOOLS: LabToolItem[] = [
  { id: 'syntax', label: 'Syntax in Action', path: '/lab/syntax', icon: Code2, description: 'Write, step through & visualize code' },
  { id: 'loops', label: 'Loop Walkthrough', path: '/lab/loops', icon: Repeat, description: 'Step through iteration state and accumulators' },
  { id: 'functions', label: 'Function Explorer', path: '/lab/functions', icon: FunctionSquare, description: 'Compare standard library calls across 4 languages' },
  { id: 'data-structures', label: 'Data Structures', path: '/lab/data-structures', icon: Network, description: 'Linked lists, stacks, queues, trees, hash tables & graphs' },
  { id: 'algorithms', label: 'Algorithm Lab', path: '/lab/algorithms', icon: Route, description: 'Dijkstra shortest path & graph execution' },
  { id: 'compare', label: 'Compare Languages', path: '/lab/compare', icon: GitCompare, description: 'Side-by-side execution and code diffing' }
]

/**
 * Secondary destinations displayed inside the mobile "More" view.
 */
export const LAB_TOOL_GROUPS = [
  { label: 'Code Visualizer', tools: ['syntax', 'loops'] },
  { label: 'Function Explorer', tools: ['functions'] },
  { label: 'DSA Lab', tools: ['data-structures', 'algorithms'] },
  { label: 'Compare Languages', tools: ['compare'] }
] as const satisfies readonly { label: string; tools: readonly LabTool[] }[]

export const MOBILE_MORE_DESTINATIONS: NavItem[] = [
  { id: 'classroom', label: 'Classroom', path: '/classroom', icon: School, description: 'Classes and assignments' },
  { id: 'work', label: 'My Work', path: '/work', icon: FolderOpen, description: 'Saved programs' },
  { id: 'learn', label: 'Program Library', path: '/learn', icon: BookOpen, description: 'Structured program curriculum' },
  { id: 'code', label: 'Learning Progress', path: '/code/progress', icon: ChartNoAxesColumn, description: 'Mastery and achievements' },
  { id: 'settings', label: 'Settings', path: '/settings', icon: Settings, description: 'Device preferences' },
  { id: 'more', label: 'Help & Feedback', path: '/more/help', icon: CircleHelp, description: 'Support and feedback' },
  { id: 'more', label: 'About CodeLook', path: '/more/about', icon: Info, description: 'About the platform' }
]
