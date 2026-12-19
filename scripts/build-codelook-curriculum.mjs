/**
 * CodeLook static curriculum builder.
 *
 * Turns the authored content in ./codelook-content/*.mjs into the static
 * JSON tree under public/curriculum/ (manifest.json, <topicId>/lesson.json,
 * <topicId>/exercises.json, placement.json per language).
 *
 *   node scripts/build-codelook-curriculum.mjs
 *
 * The JSON is the runtime artifact fetched by the Lesson Engine; this script
 * is the authoring tool so exercises stay reviewable in code review and can
 * be validated by tests/codelook.cjs before shipping.
 */
import { mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { python } from './codelook-content/python.mjs'
import { c } from './codelook-content/c.mjs'
import { cpp } from './codelook-content/cpp.mjs'
import { java } from './codelook-content/java.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outRoot = join(root, 'public', 'curriculum')

export const STAGES = [
  { id: 'foundation', title: 'Foundation', blurb: 'Variables, input, output and basic syntax' },
  { id: 'logical', title: 'Logical thinking', blurb: 'Conditions, operators and decision-making' },
  { id: 'solving', title: 'Problem solving', blurb: 'Loops, patterns, functions and algorithms' },
  { id: 'core', title: 'Core programming', blurb: 'Data structures, memory and language features' },
  { id: 'advanced', title: 'Advanced programming', blurb: 'Complex problems and real-world applications' },
  { id: 'independent', title: 'Independent developer', blurb: 'Projects, debugging and open-ended challenges' }
]

export const LEVEL_DEFAULTS = {
  quiz: 1,
  predict: 2,
  arrange: 2,
  debug: 3,
  trace: 3,
  code: 3,
  fill: 2,
  match: 2,
  pseudocode: 3,
  recursion: 3,
  compare: 4,
  explain: 4
}

/**
 * Topic builder: `topic(...)` returns an `ex` factory whose methods assign
 * sequential ids, keeping authored content compact and ids stable.
 */
export function topic(lang, stage, id, title, minutes, lesson) {
  const exercises = []
  let n = 0
  const mk = (format, o) => {
    n += 1
    const ex = {
      id: `${lang}.${id}.${format}-${n}`,
      format,
      level: o.level ?? LEVEL_DEFAULTS[format],
      prompt: o.prompt,
      hint: o.hint,
      explanation: o.explanation
    }
    if (o.hint2) ex.hint2 = o.hint2
    if (o.xp !== undefined) ex.xp = o.xp
    if (o.tags) ex.tags = o.tags
    for (const [k, v] of Object.entries(o)) {
      if (!['level', 'prompt', 'hint', 'hint2', 'explanation', 'xp', 'tags'].includes(k) && v !== undefined) ex[k] = v
    }
    exercises.push(ex)
    return ex
  }
  return {
    id,
    stage,
    title,
    minutes,
    lesson,
    ex: {
      quiz: o => mk('quiz', o),
      predict: o => mk('predict', o),
      arrange: o => mk('arrange', o),
      debug: o => mk('debug', o),
      trace: o => mk('trace', o),
      code: o => mk('code', o),
      fill: o => mk('fill', o),
      match: o => mk('match', o),
      pseudocode: o => mk('pseudocode', o),
      recursion: o => mk('recursion', o),
      compare: o => mk('compare', o),
      explain: o => mk('explain', o)
    },
    exercises,
    build() {
      return { id, stage, title, minutes, lesson, exercises }
    }
  }
}

/** Placement question wrapper: copies an authored exercise and tags its stage. */
export function placementOf(ex, stage, id) {
  return { ...ex, id, stage }
}

function writeJson(path, data) {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, JSON.stringify(data, null, 1) + '\n')
}

function buildLanguage(def) {
  const { lang, title, tagline, topics, placement } = def
  const dir = join(outRoot, lang)
  rmSync(dir, { recursive: true, force: true })

  const built = topics.map(t => t.build())
  const stageTopics = new Map(STAGES.map(s => [s.id, []]))
  for (const t of built) stageTopics.get(t.stage)?.push(t.id)

  const manifest = {
    language: lang,
    title,
    tagline,
    stages: STAGES.map(s => ({ ...s, topics: stageTopics.get(s.id) || [] })),
    topics: built.map(t => ({
      id: t.id,
      title: t.title,
      stage: t.stage,
      minutes: t.minutes,
      exerciseCount: t.exercises.length,
      levels: [...new Set(t.exercises.map(e => e.level))].sort()
    }))
  }
  writeJson(join(dir, 'manifest.json'), manifest)
  for (const t of built) {
    writeJson(join(dir, t.id, 'lesson.json'), {
      id: t.id,
      language: lang,
      title: t.title,
      stage: t.stage,
      lesson: t.lesson
    })
    writeJson(join(dir, t.id, 'exercises.json'), { id: t.id, exercises: t.exercises })
  }
  writeJson(join(dir, 'placement.json'), { language: lang, title: `${title} placement assessment`, questions: placement })
  return { lang, topics: built.length, exercises: built.reduce((a, t) => a + t.exercises.length, 0), placement: placement.length }
}

const defs = [python(), c(), cpp(), java()]
const summary = defs.map(buildLanguage)
console.log('CodeLook curriculum written to public/curriculum/')
for (const s of summary) {
  console.log(`  ${s.lang.padEnd(6)} ${s.topics} topics · ${s.exercises} exercises · ${s.placement} placement questions`)
}
