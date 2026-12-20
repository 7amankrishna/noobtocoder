/**
 * CodeLook engine + curriculum conformance tests.
 *
 * 1. Validates every curriculum JSON file against the authoring schema.
 * 2. Runs every `code` exercise's reference solution through the real teaching
 *    engine (public/engine.js) and requires every test case to pass — the same
 *    runtime learners get in the browser.
 * 3. Cross-checks `predict` / `recursion` expected answers against the engine
 *    (mismatches are warnings: real toolchain semantics win over engine quirks).
 * 4. Unit-tests the pure engines: grading, adaptive mastery, rewards and review.
 */
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const ts = require('typescript')

const root = path.join(__dirname, '..')
let passed = 0
const failures = []
const warnings = []
function ok(cond, msg) {
  if (cond) passed++
  else failures.push(msg)
}

/* ---------------- 1. curriculum schema validation ---------------- */

const LANGS = ['c', 'cpp', 'java', 'python']
const LEVELS = new Set([1, 2, 3, 4, 5])
const FORMATS = new Set([
  'quiz', 'predict', 'arrange', 'debug', 'trace', 'code',
  'fill', 'match', 'pseudocode', 'recursion', 'compare', 'explain',
  'multiselect', 'truefalse', 'step', 'complexity', 'fix', 'arraylab', 'memlab'
])
const STAGE_IDS = new Set(['foundation', 'logical', 'solving', 'core', 'advanced', 'independent'])

const byExerciseId = new Map()
const arrayLabs = []
const memLabs = []
const topicIdsByLang = new Map()

function checkExerciseShape(ex, where) {
  ok(typeof ex.id === 'string' && ex.id.length > 3, `${where}: missing id`)
  ok(FORMATS.has(ex.format), `${where}: bad format ${ex.format}`)
  ok(LEVELS.has(ex.level), `${where}: bad level ${ex.level}`)
  ok(typeof ex.prompt === 'string' && ex.prompt.length > 5, `${where}: thin prompt`)
  ok(typeof ex.hint === 'string' && ex.hint.length > 5, `${where}: thin hint`)
  ok(typeof ex.explanation === 'string' && ex.explanation.length > 5, `${where}: thin explanation`)
  if (ex.hint3 !== undefined) ok(typeof ex.hint3 === 'string' && ex.hint3.length > 10, `${where}: thin hint3`)
  if (byExerciseId.has(ex.id)) failures.push(`${where}: duplicate id ${ex.id}`)
  byExerciseId.set(ex.id, ex)
  switch (ex.format) {
    case 'quiz':
    case 'compare':
      ok(Array.isArray(ex.options) && ex.options.length >= 2, `${where}: options`)
      ok(Number.isInteger(ex.answer) && ex.answer >= 0 && ex.answer < ex.options.length, `${where}: answer index`)
      break
    case 'predict':
    case 'recursion':
      ok(typeof ex.code === 'string' && ex.code.length > 3, `${where}: code`)
      ok(typeof ex.answer === 'string' && ex.answer.length > 0, `${where}: answer`)
      if (ex.choices) {
        ok(ex.choices.some(c => c.trim() === ex.answer.trim()), `${where}: answer must appear in choices`)
        ok(new Set(ex.choices).size === ex.choices.length, `${where}: duplicate choices`)
      }
      break
    case 'arrange':
    case 'pseudocode':
      ok(Array.isArray(ex.lines) && ex.lines.length >= 3, `${where}: lines`)
      break
    case 'debug':
      ok(typeof ex.code === 'string', `${where}: code`)
      ok(Number.isInteger(ex.bugLine) && ex.bugLine >= 1, `${where}: bugLine`)
      ok(Array.isArray(ex.reasons) && ex.reasons.length >= 2, `${where}: reasons`)
      ok(ex.reasonAnswer >= 0 && ex.reasonAnswer < ex.reasons.length, `${where}: reasonAnswer`)
      ok(Array.isArray(ex.lineChoices) && ex.lineChoices.includes(ex.bugLine), `${where}: bugLine not in lineChoices`)
      break
    case 'trace':
      ok(Array.isArray(ex.table) && ex.table.length >= 1, `${where}: table`)
      ok(Array.isArray(ex.asks) && ex.asks.length >= 1, `${where}: asks`)
      for (const a of ex.asks) ok(typeof a.answer === 'string' && a.answer.length > 0, `${where}: ask answer`)
      break
    case 'code':
      ok(Array.isArray(ex.cases) && ex.cases.length >= 1, `${where}: cases`)
      ok(typeof ex.solution === 'string' && ex.solution.length > 3, `${where}: solution`)
      for (const c of ex.cases) {
        ok(typeof c.output === 'string', `${where}: case output`)
        ok(typeof c.input === 'string', `${where}: case input`)
      }
      break
    case 'fill':
      ok(typeof ex.code === 'string' && ex.code.includes('{{'), `${where}: fill template`)
      ok(Array.isArray(ex.blanks) && ex.blanks.length >= 1, `${where}: blanks`)
      for (const b of ex.blanks) {
        ok(Array.isArray(b.choices) && b.choices.length >= 2, `${where}: blank choices`)
        ok(b.choices.some(c => c === b.answer), `${where}: blank answer not among choices`)
      }
      break
    case 'match':
      ok(Array.isArray(ex.pairs) && ex.pairs.length >= 2, `${where}: pairs`)
      for (const p of ex.pairs) ok(p.left && p.right, `${where}: pair fields`)
      ok(new Set(ex.pairs.map(p => p.right)).size === ex.pairs.length, `${where}: duplicate match rights`)
      break
    case 'explain':
      ok(typeof ex.modelAnswer === 'string' && ex.modelAnswer.length > 20, `${where}: modelAnswer`)
      break
    case 'multiselect':
      ok(Array.isArray(ex.options) && ex.options.length >= 2, `${where}: options`)
      ok(Array.isArray(ex.answers) && ex.answers.length >= 2, `${where}: multiselect needs >= 2 correct answers`)
      ok(new Set(ex.answers).size === ex.answers.length, `${where}: duplicate correct answers`)
      ok(ex.answers.every(i => Number.isInteger(i) && i >= 0 && i < ex.options.length), `${where}: answer indices`)
      break
    case 'truefalse':
      ok(typeof ex.answer === 'boolean', `${where}: truefalse answer must be boolean`)
      if (ex.code !== undefined) ok(typeof ex.code === 'string' && ex.code.length > 3, `${where}: code`)
      break
    case 'step':
      ok(typeof ex.code === 'string' && ex.code.length > 3, `${where}: code`)
      ok(Array.isArray(ex.options) && ex.options.length >= 2, `${where}: options`)
      ok(Number.isInteger(ex.answer) && ex.answer >= 0 && ex.answer < ex.options.length, `${where}: answer index`)
      if (ex.state !== undefined) ok(typeof ex.state === 'string' && ex.state.length > 3, `${where}: state`)
      break
    case 'complexity':
      ok(typeof ex.code === 'string' && ex.code.length > 3, `${where}: code`)
      ok(Array.isArray(ex.options) && ex.options.length >= 2, `${where}: options`)
      ok(Number.isInteger(ex.answer) && ex.answer >= 0 && ex.answer < ex.options.length, `${where}: answer index`)
      ok(ex.measure === undefined || ex.measure === 'time' || ex.measure === 'space', `${where}: measure`)
      break
    case 'fix':
      ok(typeof ex.broken === 'string' && ex.broken.length > 3, `${where}: broken source`)
      ok(typeof ex.solution === 'string' && ex.solution.length > 3, `${where}: solution`)
      ok(ex.broken !== ex.solution, `${where}: broken equals solution`)
      ok(Array.isArray(ex.cases) && ex.cases.length >= 1, `${where}: cases`)
      for (const c of ex.cases) {
        ok(typeof c.output === 'string', `${where}: case output`)
        ok(typeof c.input === 'string', `${where}: case input`)
      }
      break
    case 'arraylab':
      ok(Array.isArray(ex.start) && ex.start.length >= 1, `${where}: start array`)
      ok(Array.isArray(ex.ops) && ex.ops.length >= 1, `${where}: ops`)
      for (const o of ex.ops) {
        ok(['insert', 'update', 'remove'].includes(o.op), `${where}: op kind`)
        ok(Number.isInteger(o.index) && o.index >= 0, `${where}: op index`)
        if (o.op !== 'remove') ok(typeof o.value === 'string' && o.value.length > 0, `${where}: op value`)
      }
      arrayLabs.push(ex)
      break
    case 'memlab':
      ok(Array.isArray(ex.ops) && ex.ops.length >= 1, `${where}: ops`)
      ok(Array.isArray(ex.asks) && ex.asks.length >= 1, `${where}: asks`)
      for (const a of ex.asks) ok(typeof a.answer === 'string' && a.answer.length > 0, `${where}: ask answer`)
      memLabs.push(ex)
      break
    default:
      failures.push(`${where}: unhandled format ${ex.format}`)
  }
}

for (const lang of LANGS) {
  const dir = path.join(root, 'public', 'curriculum', lang)
  ok(fs.existsSync(path.join(dir, 'manifest.json')), `${lang}: manifest missing`)
  const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'))
  ok(manifest.language === lang, `${lang}: manifest language`)
  ok(Array.isArray(manifest.stages) && manifest.stages.length === 6, `${lang}: 6 stages`)
  const topicIds = new Set(manifest.topics.map(t => t.id))
  topicIdsByLang.set(lang, topicIds)
  for (const s of manifest.stages) ok(STAGE_IDS.has(s.id), `${lang}: bad stage ${s.id}`)
  ok(Array.isArray(manifest.topics) && manifest.topics.length === manifest.stages.flatMap(s => s.topics).length, `${lang}: topic counts agree`)
  let exerciseTotal = 0
  for (const t of manifest.topics) {
    const lessonPath = path.join(dir, t.id, 'lesson.json')
    const exPath = path.join(dir, t.id, 'exercises.json')
    ok(fs.existsSync(lessonPath), `${lang}/${t.id}: lesson.json missing`)
    ok(fs.existsSync(exPath), `${lang}/${t.id}: exercises.json missing`)
    const lesson = JSON.parse(fs.readFileSync(lessonPath, 'utf8'))
    const body = JSON.parse(fs.readFileSync(exPath, 'utf8'))
    ok(lesson.lesson && lesson.lesson.title && lesson.lesson.summary, `${lang}/${t.id}: lesson fields`)
    ok(Array.isArray(lesson.lesson.paragraphs) && lesson.lesson.paragraphs.length >= 2, `${lang}/${t.id}: lesson paragraphs`)
    const meta = lesson.meta
    ok(
      meta && Array.isArray(meta.prereqs) && Array.isArray(meta.objectives) &&
      Array.isArray(meta.concepts) && Number.isInteger(meta.version) && meta.version >= 1,
      `${lang}/${t.id}: lesson meta (prereqs/objectives/concepts/version)`
    )
    if (meta) {
      ok(
        meta.prereqs.every(p => topicIds.has(p) && p !== t.id),
        `${lang}/${t.id}: prereqs must reference other topics of the same language`
      )
      ok(meta.prereqs.length <= 3, `${lang}/${t.id}: at most three prerequisites`)
      ok(
        meta.objectives.length >= 1 && meta.objectives.every(o => typeof o === 'string' && o.length > 5),
        `${lang}/${t.id}: objectives must be measurable statements`
      )
      ok(meta.concepts.every(c => typeof c === 'string' && c.length > 1), `${lang}/${t.id}: concept ids`)
    }
    ok(Array.isArray(body.exercises) && body.exercises.length === t.exerciseCount, `${lang}/${t.id}: exercise count`)
    exerciseTotal += body.exercises.length
    for (const ex of body.exercises) checkExerciseShape(ex, `${lang}/${t.id}/${ex.id}`)
  }
  ok(exerciseTotal >= 20, `${lang}: curriculum too thin (${exerciseTotal} exercises)`)
  const placement = JSON.parse(fs.readFileSync(path.join(dir, 'placement.json'), 'utf8'))
  ok(Array.isArray(placement.questions) && placement.questions.length >= 8, `${lang}: placement questions`)
  for (const q of placement.questions) {
    checkExerciseShape(q, `${lang}/placement/${q.id}`)
    ok(STAGE_IDS.has(q.stage), `${lang}/placement/${q.id}: bad stage`)
  }
}

/* ---------------- 2 + 3. engine conformance ---------------- */

const engineCtx = vm.createContext({})
vm.runInContext(fs.readFileSync(path.join(root, 'public', 'engine.js'), 'utf8') + '\n;globalThis.__execute = execute', engineCtx)
function exec(language, source, input) {
  return vm.runInContext(`__execute(${JSON.stringify({ language, source, input: input || '', mode: 'run' })})`, engineCtx)
}

for (const ex of byExerciseId.values()) {
  const lang = ex.id.split('.')[0]
  const engineLang = lang === 'python' ? 'python' : lang
  if (ex.format === 'code' || ex.format === 'fix') {
    const trim = x => String(x || '').replace(/\n+$/, '')
    for (const c of ex.cases) {
      const r = exec(engineLang, ex.solution, c.input)
      ok(
        !r.error && trim(r.output) === trim(c.output),
        `${ex.id}: solution case [${JSON.stringify(c.input)}] expected ${JSON.stringify(c.output)} got ${r.error ? 'error ' + r.error : JSON.stringify(r.output)}`
      )
    }
    // Also verify the starter compiles conceptually (non-empty) and differs from solution
    if (ex.starter !== undefined) ok(ex.starter !== ex.solution, `${ex.id}: starter equals solution`)
    if (ex.format === 'fix') {
      // The broken program must actually misbehave on at least one case,
      // otherwise there is nothing to repair.
      const behaves = ex.cases.every(c => {
        const r = exec(engineLang, ex.broken, c.input)
        return !r.error && String(r.output || '').replace(/\n+$/, '') === String(c.output).replace(/\n+$/, '')
      })
      ok(!behaves, `${ex.id}: broken program passes every case — nothing to fix`)
    }
  }
  if ((ex.format === 'predict' || ex.format === 'recursion') && ex.code && !/input\s*\(/.test(ex.code) && !/scanf|Scanner|cin/.test(ex.code)) {
    const r = exec(engineLang, ex.code, '')
    if (r.error) warnings.push(`${ex.id}: engine error on predict code: ${r.error}`)
    else if ((r.output || '').trim() !== ex.answer.trim()) {
      warnings.push(`${ex.id}: engine says ${JSON.stringify((r.output || '').trim())}, content says ${JSON.stringify(ex.answer.trim())}`)
    }
  }
}

/* ---------------- 4. pure engine unit tests ---------------- */

const tsCache = new Map()
function loadTS(rel) {
  if (tsCache.has(rel)) return tsCache.get(rel)
  const abs = path.join(root, rel)
  const src = fs.readFileSync(abs, 'utf8')
  const js = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    fileName: abs
  }).outputText
  const mod = { exports: {} }
  tsCache.set(rel, mod)
  const req = spec => {
    if (spec.startsWith('./')) return loadTS(path.join(path.dirname(rel), spec.replace(/^\.\//, '') + (spec.endsWith('.ts') ? '' : '.ts')))
    throw new Error('codelook modules must stay dependency-free: ' + spec)
  }
  new Function('require', 'module', 'exports', js)(req, mod, mod.exports)
  return mod
}

const grading = loadTS('src/features/learning/grading.ts').exports
const mastery = loadTS('src/features/learning/mastery.ts').exports
const rewards = loadTS('src/features/learning/rewards.ts').exports
const review = loadTS('src/features/learning/review.ts').exports

// --- grading ---
ok(grading.normalize('  a   b \n c ') === 'a b\nc', 'normalize collapses whitespace')
ok(grading.outputMatches('7\n', '7'), 'outputMatches ignores trailing newline')
ok(!grading.outputMatches('7', '8'), 'outputMatches rejects wrong answer')

const quizEx = { id: 't.q', format: 'quiz', level: 1, prompt: 'p', hint: 'h', explanation: 'e', options: ['a', 'b'], answer: 1 }
ok(grading.checkExercise(quizEx, { kind: 'choice', index: 1 }).ok, 'quiz correct')
ok(!grading.checkExercise(quizEx, { kind: 'choice', index: 0 }).ok, 'quiz wrong')

const predictEx = { id: 't.p', format: 'predict', level: 2, prompt: 'p', hint: 'h', explanation: 'e', code: 'x', answer: '10', choices: ['6', '10'] }
ok(grading.checkExercise(predictEx, { kind: 'text', text: ' 10\n' }).ok, 'predict typed tolerant')
ok(grading.checkExercise(predictEx, { kind: 'choice', index: 1 }).ok, 'predict choice')
ok(!grading.checkExercise(predictEx, { kind: 'choice', index: 0 }).ok, 'predict wrong choice')

const arrangeEx = { id: 't.a', format: 'arrange', level: 2, prompt: 'p', hint: 'h', explanation: 'e', lines: ['a', 'b', 'c'] }
ok(grading.checkExercise(arrangeEx, { kind: 'order', order: [0, 1, 2] }).ok, 'arrange correct order')
ok(!grading.checkExercise(arrangeEx, { kind: 'order', order: [1, 0, 2] }).ok, 'arrange wrong order')
ok(!grading.checkExercise(arrangeEx, { kind: 'order', order: [0, 0, 1] }).ok, 'arrange duplicate lines')

const debugEx = {
  id: 't.d', format: 'debug', level: 3, prompt: 'p', hint: 'h', explanation: 'e', code: 'x', bugLine: 2,
  lineChoices: [1, 2, 3], reasons: ['r1', 'r2'], reasonAnswer: 0
}
ok(grading.checkExercise(debugEx, { kind: 'debug', line: 2, reason: 0 }).ok, 'debug correct')
ok(!grading.checkExercise(debugEx, { kind: 'debug', line: 1, reason: 0 }).ok, 'debug wrong line')
ok(!grading.checkExercise(debugEx, { kind: 'debug', line: 2, reason: 1 }).ok, 'debug wrong reason')

const fillEx = {
  id: 't.f', format: 'fill', level: 2, prompt: 'p', hint: 'h', explanation: 'e',
  code: 'x {{0}}', blanks: [{ choices: ['+', '-'], answer: '+' }]
}
ok(grading.checkExercise(fillEx, { kind: 'fill', tokens: ['+'] }).ok, 'fill correct')
ok(!grading.checkExercise(fillEx, { kind: 'fill', tokens: ['-'] }).ok, 'fill wrong')

const matchEx = {
  id: 't.m', format: 'match', level: 2, prompt: 'p', hint: 'h', explanation: 'e',
  pairs: [{ left: 'L1', right: 'R1' }, { left: 'L2', right: 'R2' }]
}
ok(grading.checkExercise(matchEx, { kind: 'match', pairs: [0, 1] }).ok, 'match correct')
ok(!grading.checkExercise(matchEx, { kind: 'match', pairs: [1, 0] }).ok, 'match swapped')

const traceEx = {
  id: 't.t', format: 'trace', level: 3, prompt: 'p', hint: 'h', explanation: 'e', code: 'x',
  table: [{ line: 1, vars: { a: '1' } }],
  asks: [{ question: 'q1', answer: '6' }, { question: 'q2', answer: '3' }]
}
ok(grading.checkExercise(traceEx, { kind: 'trace', answers: ['6', '3'] }).ok, 'trace correct')
ok(!grading.checkExercise(traceEx, { kind: 'trace', answers: ['6', '4'] }).ok, 'trace partial wrong')

const caseRes = grading.checkCodeCases(
  [{ input: '2', output: '4' }, { input: '3', output: '9' }],
  inp => ({ output: String(Number(inp) * Number(inp)) })
)
ok(caseRes.ok, 'code cases pass')
ok(!grading.checkCodeCases([{ input: '2', output: '5' }], () => ({ output: '4' })).ok, 'code cases fail')

// deterministic shuffle
const s1 = grading.shuffleWithSeed([1, 2, 3, 4, 5], 42)
const s2 = grading.shuffleWithSeed([1, 2, 3, 4, 5], 42)
ok(JSON.stringify(s1) === JSON.stringify(s2), 'shuffle is deterministic per seed')
ok(new Set(s1).size === 5, 'shuffle keeps all items')

// --- mastery (adaptive difficulty) ---
{
  let m = mastery.freshTopicMastery()
  const exL2 = { id: 'x', format: 'quiz', level: 2, prompt: '', hint: '', explanation: '' }
  // three confident answers at tier-2 exercises from tier 1 → promote to tier 2
  let promotedCount = 0
  for (let i = 0; i < 3; i++) {
    const r = mastery.applyAttempt(m, { exercise: exL2, firstTryCorrect: true, hintsUsed: 0, attempts: 1 })
    m = r.next
    if (r.promoted) promotedCount++
  }
  ok(promotedCount === 1, `three confident answers promote once (got ${promotedCount})`)
  ok(m.level === 2, `tier rises 1 → 2 (got ${m.level})`)
  ok(m.mastery > 20, `mastery grew (got ${m.mastery})`)
  ok(m.firstTry === 3, 'firstTry counted')

  // three more confident answers promote again
  promotedCount = 0
  for (let i = 0; i < 3; i++) {
    const r = mastery.applyAttempt(m, { exercise: exL2, firstTryCorrect: true, hintsUsed: 0, attempts: 1 })
    m = r.next
    if (r.promoted) promotedCount++
  }
  ok(promotedCount === 1 && m.level === 3, `the ladder keeps climbing (got ${m.level})`)

  // two wrong in a row demote one tier
  let demotedCount = 0
  for (let i = 0; i < 2; i++) {
    const r = mastery.applyAttempt(m, { exercise: exL2, firstTryCorrect: false, hintsUsed: 1, attempts: 2 })
    m = r.next
    if (r.demoted) demotedCount++
  }
  ok(demotedCount === 1, 'two wrong answers demote once')
  ok(m.level === 2, `demotion lowers tier 3 → 2 (got ${m.level})`)
  ok(m.dry === 0, 'dry reset after demotion')

  // hints dilute mastery gain
  let a = mastery.freshTopicMastery()
  let b = mastery.freshTopicMastery()
  a = mastery.applyAttempt(a, { exercise: exL2, firstTryCorrect: true, hintsUsed: 0, attempts: 1 }).next
  b = mastery.applyAttempt(b, { exercise: exL2, firstTryCorrect: true, hintsUsed: 2, attempts: 1 }).next
  ok(a.mastery > b.mastery, 'hints dilute mastery gain')
  ok(b.hintsUsed === 2, 'hints recorded')

  // time is not punished: outcome has no duration input at all
  const slow = mastery.applyAttempt(mastery.freshTopicMastery(), { exercise: exL2, firstTryCorrect: true, hintsUsed: 0, attempts: 1 }, Date.now() + 3600_000)
  ok(slow.next.mastery > 0, 'slow answers are not punished')
}

// pickExercises prefers the current tier
{
  const pool = [
    { id: 'a', format: 'quiz', level: 1, prompt: '', hint: '', explanation: '' },
    { id: 'b', format: 'quiz', level: 3, prompt: '', hint: '', explanation: '' },
    { id: 'c', format: 'quiz', level: 3, prompt: '', hint: '', explanation: '' },
    { id: 'd', format: 'quiz', level: 5, prompt: '', hint: '', explanation: '' }
  ]
  const picked = mastery.pickExercises(pool, 3, 3)
  ok(picked[0].level === 3 && picked[1].level === 3, 'pickExercises prefers current tier')
  ok(picked.length === 3, 'pickExercises respects count')
}

// --- rewards (XP + anti-farm + achievements + streaks) ---
{
  const quiz = { id: 'q', format: 'quiz', level: 2, prompt: '', hint: '', explanation: '' }
  const coding = { id: 'c', format: 'code', level: 2, prompt: '', hint: '', explanation: '' }
  const advanced = { id: 'a', format: 'explain', level: 5, prompt: '', hint: '', explanation: '' }

  ok(rewards.baseXp(quiz) === 10, 'basic XP is 10')
  ok(rewards.baseXp(coding) === 25, 'coding XP is 25')
  ok(rewards.baseXp(advanced) === 50, 'advanced XP is 50')

  const first = rewards.awardForExercise(quiz, true, true)
  ok(first.xp === 15 && first.paid, 'first-try basic = 15 XP')
  const again = rewards.awardForExercise(quiz, false, true)
  ok(again.xp === 10, 'retry basic = 10 XP')
  const farmed = rewards.awardForExercise(quiz, true, false)
  ok(farmed.xp === 0 && !farmed.paid, 'anti-farm pays 0')

  ok(mastery.awardsXp(mastery.freshTopicMastery(), quiz, 0) === true, 'first sighting pays')
  ok(mastery.awardsXp({ ...mastery.freshTopicMastery(), mastery: 95, level: 5 }, quiz, 5) === false, 'mastered repeats do not pay')
  ok(mastery.awardsXp(mastery.freshTopicMastery(), quiz, 5) === false, 'grind repeats stop paying')
  ok(mastery.awardsXp(mastery.freshTopicMastery(), quiz, 1) === true, 'one repeat still pays')

  // streaks / daily goals
  const p0 = rewards.freshProfile()
  ok(p0.xp === 0 && p0.streak === 0, 'fresh profile')
  const day1 = new Date('2026-02-01T10:00:00Z')
  const p1 = rewards.addXp(p0, 25, day1)
  ok(p1.xp === 25 && p1.dailyXp === 25, 'xp accumulates')
  ok(p1.streak === 1 && p1.activeDays === 1, 'first active day starts streak')
  const p1b = rewards.addXp(p1, 10, new Date('2026-02-01T18:00:00Z'))
  ok(p1b.streak === 1 && p1b.activeDays === 1 && p1b.dailyXp === 35, 'same day is idempotent for streak')
  const p2 = rewards.addXp(p1b, 5, new Date('2026-02-02T09:00:00Z'))
  ok(p2.streak === 2, `consecutive days grow streak (got ${p2.streak})`)
  ok(p2.dailyXp === 5, 'daily total resets on a new day')
  const p5 = rewards.addXp(p2, 5, new Date('2026-02-05T09:00:00Z'))
  ok(p5.streak === 1, `gap resets streak (got ${p5.streak})`)

  ok(rewards.XP.assessment === 200 && rewards.XP.project === 100 && rewards.XP.topic === 75, 'milestone XP table')
  ok(rewards.ACHIEVEMENTS.some(a => a.id === 'hello-world') && rewards.ACHIEVEMENTS.some(a => a.id === 'polyglot'), 'achievement catalogue')
  const earned = rewards.newlyEarned({ ...rewards.freshProfile(), achievements: {} }, {
    programsRun: 1, topicsCompleted: 0, bugsFixed: 0, conditionsMastered: 0, memoryTopicsCompleted: 0,
    codingChallenges: 0, activeDays: 0, projects: 0, languagesMastered: 0, firstTryCount: 0, lessonsCompleted: 0
  })
  ok(earned.some(a => a.id === 'hello-world'), 'achievement unlocks on stats')
}

// --- review (mistake notebook + spaced repetition) ---
{
  const e = { lang: 'python', topicId: 't', exerciseId: 'ex1' }
  let ms = review.recordMistake([], e, 1000)
  ok(ms.length === 1 && ms[0].wrong === 1 && !ms[0].fixed, 'mistake recorded')
  ms = review.recordMistake(ms, e, 2000)
  ok(ms.length === 1 && ms[0].wrong === 2, 'repeat mistake increments, no duplicate')
  ok(review.dueCount(ms, 3000) === 0, 'not due before the interval')
  ok(review.dueCount(ms, 1000 + 2 * 86400000) === 1, 'due after one day')
  ms = review.reviseMistake(ms, 'ex1', true, 1000 + 2 * 86400000)
  ok(ms[0].interval === 3 && ms[0].due === 1000 + 2 * 86400000 + 3 * 86400000, 'correct revision doubles interval')
  ms = review.reviseMistake(ms, 'ex1', true, 1000 + 2 * 86400000 + 3 * 86400000)
  ok(ms[0].interval === 7 && ms[0].fixed, 'two correct revisions fix the mistake')
  ok(review.openMistakes(ms).length === 0, 'fixed mistakes leave the notebook')

  let ms2 = review.recordMistake([], e, 0)
  ms2 = review.reviseMistake(ms2, 'ex1', false, 2 * 86400000)
  ok(ms2[0].interval === 1 && !ms2[0].fixed, 'wrong revision resets the interval')
}

// --- new formats (multiselect, truefalse, step, complexity, arraylab, memlab) ---
{
  const multi = { id: 't.ms', format: 'multiselect', level: 2, prompt: 'p', hint: 'h', explanation: 'e', options: ['a', 'b', 'c'], answers: [0, 2] }
  ok(grading.checkExercise(multi, { kind: 'multi', indices: [0, 2] }).ok, 'multiselect exact set correct')
  ok(!grading.checkExercise(multi, { kind: 'multi', indices: [0] }).ok, 'multiselect missing option rejected')
  ok(!grading.checkExercise(multi, { kind: 'multi', indices: [0, 1, 2] }).ok, 'multiselect extra option rejected')
  ok(!grading.checkExercise(multi, { kind: 'multi', indices: [] }).ok, 'multiselect empty rejected')

  const tf = { id: 't.tf', format: 'truefalse', level: 1, prompt: 'p', hint: 'h', explanation: 'e', answer: true }
  ok(grading.checkExercise(tf, { kind: 'tf', value: true }).ok, 'truefalse correct')
  ok(!grading.checkExercise(tf, { kind: 'tf', value: false }).ok, 'truefalse wrong')

  const stepEx = { id: 't.st', format: 'step', level: 3, prompt: 'p', hint: 'h', explanation: 'e', code: 'x', options: ['a', 'b'], answer: 1 }
  ok(grading.checkExercise(stepEx, { kind: 'choice', index: 1 }).ok, 'step correct')
  ok(!grading.checkExercise(stepEx, { kind: 'choice', index: 0 }).ok, 'step wrong')
  ok(!grading.checkExercise(stepEx, { kind: 'choice', index: 9 }).ok, 'step out-of-range rejected')

  const cplx = { id: 't.cx', format: 'complexity', level: 4, prompt: 'p', hint: 'h', explanation: 'e', code: 'x', options: ['O(1)', 'O(n)'], answer: 1 }
  ok(grading.checkExercise(cplx, { kind: 'choice', index: 1 }).ok, 'complexity correct')
  ok(!grading.checkExercise(cplx, { kind: 'choice', index: 0 }).ok, 'complexity wrong')

  const lab = {
    id: 't.al', format: 'arraylab', level: 3, prompt: 'p', hint: 'h', explanation: 'e',
    start: ['1', '2'],
    ops: [{ op: 'insert', index: 1, value: '9' }, { op: 'remove', index: 0 }]
  }
  const target = grading.simulateArray(lab.start, lab.ops)
  ok(JSON.stringify(target) === '["9","2"]', `simulateArray order (got ${JSON.stringify(target)})`)
  ok(grading.checkExercise(lab, { kind: 'array', values: target }).ok, 'arraylab target state correct')
  ok(!grading.checkExercise(lab, { kind: 'array', values: ['1', '2'] }).ok, 'arraylab untouched rejected')
  ok(!grading.checkExercise(lab, { kind: 'array', values: ['9'] }).ok, 'arraylab wrong length rejected')
  ok(grading.describeArrayOp(lab.ops[0]) === 'Insert 9 at index 1', 'describeArrayOp renders the checklist')

  const frames = grading.simulateMemory([
    { op: 'stack', name: 'n', value: '4' },
    { op: 'alloc', ptr: 'p', bytes: 4 },
    { op: 'store', ptr: 'p', value: '7' },
    { op: 'copy', from: 'p', to: 'q' },
    { op: 'free', ptr: 'p' }
  ])
  ok(frames.length === 5, 'simulateMemory emits one frame per op')
  ok(frames[0].stack.n === '4', 'stack local recorded')
  ok(frames[1].heap.length === 1 && frames[1].pointers.p === frames[1].heap[0].addr, 'alloc creates block + pointer')
  ok(frames[2].heap[0].value === '7', 'store writes through the pointer')
  ok(frames[3].pointers.q === frames[3].pointers.p, 'copy aliases the same address')
  ok(frames[4].heap[0].freed && frames[4].pointers.q === frames[3].pointers.p, 'free marks block, alias dangles')
  const dup = grading.simulateMemory([{ op: 'alloc', ptr: 'p', bytes: 4 }, { op: 'alloc', ptr: 'q', bytes: 4 }])
  ok(dup[1].heap[0].addr !== dup[1].heap[1].addr, 'each alloc gets its own address')

  // Authored array labs: every op index must be valid against the evolving array.
  for (const ex of arrayLabs) {
    const arr = ex.start.slice()
    let valid = true
    for (const o of ex.ops) {
      if (o.op === 'insert') {
        if (o.index > arr.length) valid = false
        else arr.splice(o.index, 0, o.value)
      } else if (o.op === 'update') {
        if (o.index >= arr.length) valid = false
        else arr[o.index] = o.value
      } else {
        if (o.index >= arr.length) valid = false
        else arr.splice(o.index, 1)
      }
    }
    ok(valid, `${ex.id}: arraylab op index out of range for the evolving array`)
    ok(grading.simulateArray(ex.start, ex.ops).length >= 0, `${ex.id}: arraylab simulation runs`)
  }

  // Authored memory labs: pointer ops must be well-ordered (use after alloc)
  // and quoted addresses must exist in the simulated heap.
  for (const ex of memLabs) {
    const frames2 = grading.simulateMemory(ex.ops)
    ok(frames2.length === ex.ops.length, `${ex.id}: one frame per op`)
    const live = new Set()
    let ordered = true
    for (const o of ex.ops) {
      if (o.op === 'alloc') live.add(o.ptr)
      else if (o.op === 'copy') {
        if (!live.has(o.from)) ordered = false
        live.add(o.to)
      } else if (o.op === 'store' || o.op === 'free') {
        if (!live.has(o.ptr)) ordered = false
      }
    }
    ok(ordered, `${ex.id}: pointer used before it was created`)
    const addrs = new Set(frames2.flatMap(f => f.heap.map(b => b.addr)))
    const quoted = ex.asks.flatMap(a => (a.answer.match(/0x[0-9a-f]+/g) || []))
    ok(quoted.every(q => addrs.has(q)), `${ex.id}: ask answers quote addresses the simulation never produces`)
  }
}

/* ---------------- report ---------------- */

console.log(`codelook: ${passed} assertions passed, ${failures.length} failed, ${warnings.length} engine warnings`)
for (const f of failures) console.log('FAIL ' + f)
for (const w of warnings) console.log('warn ' + w)
process.exitCode = failures.length ? 1 : 0
