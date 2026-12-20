/**
 * CodeLook static curriculum loader.
 *
 * All lessons, exercises, hints and explanations are static JSON under
 * `public/curriculum/<lang>/…` following the authoring layout:
 *
 *   <lang>/manifest.json            modules, topics, counts
 *   <lang>/<topicId>/lesson.json    explanations + worked example + narration
 *   <lang>/<topicId>/exercises.json interactive exercises
 *   <lang>/placement.json           placement assessment questions
 *
 * The engine fetches only the manifest and the topic currently being studied —
 * no database reads for content.
 */
import type { Exercise, Lang, Lesson, Manifest, PlacementContent, TopicContent } from './types'

const BASE = `${import.meta.env.BASE_URL || '/'}curriculum`

const cache = new Map<string, Promise<unknown>>()

function load<T>(path: string): Promise<T> {
  if (!cache.has(path)) {
    cache.set(
      path,
      fetch(BASE + path)
        .then(r => {
          if (!r.ok) throw new Error(`Curriculum ${path}: HTTP ${r.status}`)
          return r.json()
        })
        .catch(e => {
          cache.delete(path)
          throw e
        })
    )
  }
  return cache.get(path) as Promise<T>
}

export function loadManifest(lang: Lang): Promise<Manifest> {
  return load<Manifest>(`/${lang}/manifest.json`)
}

interface TopicLessonFile {
  id: string
  language: Lang
  title: string
  stage: string
  lesson: Lesson
  meta?: TopicContent['meta']
}

interface TopicExercisesFile {
  id: string
  exercises: Exercise[]
}

export async function loadTopic(lang: Lang, topicId: string): Promise<TopicContent> {
  const [head, body] = await Promise.all([
    load<TopicLessonFile>(`/${lang}/${topicId}/lesson.json`),
    load<TopicExercisesFile>(`/${lang}/${topicId}/exercises.json`)
  ])
  return {
    id: head.id,
    language: head.language,
    title: head.title,
    stage: head.stage,
    lesson: head.lesson,
    meta: head.meta,
    exercises: body.exercises
  }
}

export function loadPlacement(lang: Lang): Promise<PlacementContent> {
  return load<PlacementContent>(`/${lang}/placement.json`)
}

/** Warm the manifest + first topic of a language (used by the hub). */
export async function preloadLanguage(lang: Lang): Promise<Manifest> {
  const m = await loadManifest(lang)
  const first = m.topics[0]
  if (first) void loadTopic(lang, first.id).catch(() => {})
  return m
}

export function clearCurriculumCache(): void {
  cache.clear()
}
