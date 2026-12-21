export const TEACHER_VIEWS = ['overview','classes','assignments','review','gradebook','analytics','planner','resources','announcements','more'] as const
export type TeacherView = typeof TEACHER_VIEWS[number]
export function teacherView(value?: string): TeacherView {
  return TEACHER_VIEWS.includes(value as TeacherView) ? value as TeacherView : 'overview'
}
export function homeForRole(role: string | null | undefined) {
  return role === 'teacher' ? '/teacher' : '/home'
}
// This is a workspace presentation preference, not an authorization claim.
// Firestore ownership and membership rules remain the access boundary.
export function roleRedirect(role: string | null | undefined, section: string, classId?: string): string | undefined {
  if (role === 'teacher') {
    if (section === 'classroom' && !classId) return '/teacher/classes'
    if (['home','welcome','learn','code','practice','more'].includes(section)) return '/teacher'
  } else if (section === 'teacher') return '/home'
}
