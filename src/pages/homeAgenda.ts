/** Read-only classroom summary for Home. Neither submission nor grading data is mutated. */
export type AgendaItem = {
  room: string
  className: string
  id: string
  title: string
  due?: number
  status: 'pending' | 'review' | 'feedback'
  reviewCount?: number
  revisionRequested?: boolean
  score?: number
  comment?: string
}

type Row = Record<string, unknown>
type ClassroomReader = {
  read(path: string): Promise<Row | undefined>
  list(path: string): Promise<{ key: string; data: Row }[]>
}

function body(row: Row) {
  return JSON.parse(String(row.body))
}

export function sortAgenda(items: AgendaItem[]) {
  return items.slice().sort((a, b) =>
    (a.due ?? Infinity) - (b.due ?? Infinity) ||
    a.title.localeCompare(b.title) || a.room.localeCompare(b.room) || a.id.localeCompare(b.id)
  )
}

export function deadlineLabel(due: number | undefined, now = new Date()) {
  if (due === undefined) return { label: 'No deadline', tone: 'neutral' }
  const date = new Date(due)
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  const dayAfter = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2)
  const time = date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
  const formatted = date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', ...(date.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}) })
  if (due < now.getTime()) return { label: 'Overdue · ' + formatted, tone: 'overdue' }
  if (date >= today && date < tomorrow) return { label: 'Due today · ' + time, tone: 'urgent' }
  if (date >= tomorrow && date < dayAfter) return { label: 'Due tomorrow · ' + time, tone: 'urgent' }
  return { label: 'Due ' + formatted, tone: 'neutral' }
}

export async function loadClassAgenda(reader: ClassroomReader, user: string, rooms: string[], cancelled = () => false) {
  const items: AgendaItem[] = []
  let incomplete = false
  // Fetch in small groups to bound Firestore concurrency across large classrooms.
  for (const room of [...new Set(rooms)]) {
    if (cancelled()) break
    const base = 'rooms/' + room
    try {
      const info = await reader.read(base)
      if (!info) { incomplete = true; continue }
      const tasks = await reader.list(base + '/tasks')
      for (let i = 0; i < tasks.length && !cancelled(); i += 6) {
        const results = await Promise.allSettled(tasks.slice(i, i + 6).map(async ({ key: id, data }): Promise<AgendaItem | null> => {
          const task = body(data)
          const parsed = typeof task.due === 'string' ? Date.parse(task.due) : NaN
          const common = {
            room, id, className: String(info.title || 'Classroom'), title: String(task.title || 'Assignment'),
            due: Number.isFinite(parsed) ? parsed : undefined
          }
          const ref = base + '/tasks/' + id
          if (info.owner === user) {
            const [answers, reviews] = await Promise.all([reader.list(ref + '/answers'), reader.list(ref + '/reviews')])
            const graded = new Map(reviews.map(r => [r.key, body(r.data).revision]))
            const reviewCount = answers.filter(a => graded.get(a.key) !== a.data.version).length
            return reviewCount ? { ...common, status: 'review', reviewCount } : null
          }
          const [answer, review] = await Promise.all([reader.read(ref + '/answers/' + user), reader.read(ref + '/reviews/' + user)])
          if (!answer) return { ...common, status: 'pending' }
          const grade = review && body(review)
          if (grade && grade.revision === answer.version) {
            return { ...common, status: 'feedback', revisionRequested: grade.status === 'revision', score: grade.status !== 'revision' && Number.isFinite(grade.score) ? grade.score : undefined, comment: typeof grade.comment === 'string' ? grade.comment : undefined }
          }
          // Already submitted; nothing is required until the teacher responds.
          return null
        }))
        for (const result of results) {
          if (result.status === 'rejected') incomplete = true
          else if (result.value) items.push(result.value)
        }
      }
    } catch { incomplete = true }
  }
  return { items: sortAgenda(items), incomplete }
}
