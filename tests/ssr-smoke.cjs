/**
 * SSR smoke test for the CodeLook pages.
 * Loads the real module graph through Vite's SSR pipeline and renders each
 * main view with react-dom/server — catching render crashes without a browser.
 *
 *   node tests/ssr-smoke.cjs
 */
const path = require('node:path')
const fs = require('node:fs')

const root = path.join(__dirname, '..')

/* ---- minimal browser shims for module-load safety ---- */
globalThis.window = globalThis
globalThis.addEventListener = () => {}
globalThis.removeEventListener = () => {}
globalThis.location = { hash: '#/code', pathname: '/', hostname: 'localhost', search: '' }
globalThis.history = { pushState() {}, replaceState() {} }
globalThis.document = {
  title: '',
  documentElement: { dataset: {} },
  querySelector: () => null,
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent() {},
  createElement: () => ({ setAttribute() {}, style: {} })
}
globalThis.matchMedia = undefined
globalThis.scrollTo = () => {}
globalThis.navigator = { userAgent: 'node' }

// window.catalog stub (normally injected by public/learning.js)
const storage = new Map()
const learningStub = {
  state: { rooms: [], mastery: [], completed: [], solved: [], attempts: {}, projects: [], goal: '' },
  enter() {}, leave() {}, saved() {}, commit() {},
  read: k => (storage.has(k) ? storage.get(k) : null),
  write: (k, v) => storage.set(k, String(v)),
  dirty: false, address: '', warning: ''
}
globalThis.window.catalog = {
  fresh: () => structuredClone(learningStub.state),
  validateState: x => x,
  lesson: () => '',
  lessons: [[], [], [], [], [], [], [], [], [], [], []],
  patterns: [],
  tasks: [],
  routes: {},
  recommend: () => ['lesson', 0],
  badges: () => [],
  harness: () => '',
  grade: () => [],
  diffLines: () => [],
  review: () => [],
  learning: learningStub
}

// fetch shim: serve public/curriculum from disk
globalThis.fetch = async url => {
  const u = String(url).replace(/^https?:\/\/[^/]+/, '')
  const file = path.join(root, 'public', u.replace(/^\//, ''))
  if (!fs.existsSync(file)) return { ok: false, status: 404, json: async () => ({}) }
  return { ok: true, status: 200, json: async () => JSON.parse(fs.readFileSync(file, 'utf8')) }
}

async function main() {
  const { createServer } = await import('vite')
  const React = (await import('react')).default
  const { renderToString } = await import('react-dom/server')

  const server = await createServer({
    root,
    configFile: path.join(root, 'vite.config.mjs'),
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    logLevel: 'error'
  })

  const failures = []
  function check(name, html, mustInclude) {
    const missing = mustInclude.filter(t => !html.includes(t))
    if (missing.length) failures.push(`${name}: missing ${JSON.stringify(missing)}`)
    else console.log(`ok ${name} (${html.length} chars)`)
  }

  try {
    const { CodeLookPage } = await server.ssrLoadModule('/src/features/learning/CodeLookPage.tsx')
    const { LessonPlayer } = await server.ssrLoadModule('/src/features/learning/ui/LessonPlayer.tsx')
    const { PlacementTest } = await server.ssrLoadModule('/src/features/learning/ui/PlacementTest.tsx')
    const { ExerciseCard } = await server.ssrLoadModule('/src/features/learning/ui/ExerciseCard.tsx')

    // Home uses real resume state instead of manufacturing progress for empty tracks.
    const { HomePage, AssignmentSection } = await server.ssrLoadModule('/src/pages/HomePage.tsx')
    const renderHome = () => renderToString(React.createElement(HomePage)).replace(/<!-- -->/g, '')
    const freshHome = renderHome()
    check('home/new', freshHome, ['Start learning Python', 'Start guided lesson', 'Log in to join a class'])
    if (freshHome.includes('role="progressbar"') || freshHome.includes('Continue learning')) failures.push('home/new: empty progress displayed')
    storage.set('resume:c', '17')
    storage.set('resume:cpp', '999')
    storage.set('master:c:0', 'yes')
    const returningHome = renderHome()
    check('home/returning', returningHome, ['String length &amp; indexing', 'Continue lesson', 'C guided progress'])
    if ((returningHome.match(/role="progressbar"/g) || []).length !== 1) failures.push('home/returning: untouched language displayed')
    storage.clear()
    storage.set('role', 'teacher')
    check('home/teacher', renderHome(), ['Teaching desk.', 'Manage classrooms', 'Prepare starter code'])
    storage.clear()
    const sampleAssignments = Array.from({length: 4}, (_, i) => ({ room:'classroom', className:'Programming 101', id:String(i), title:'Task ' + i, due: Date.now() + i * 86400000 - 100000, status:'pending' }))
    const assignmentHtml = renderToString(React.createElement(AssignmentSection, {items:sampleAssignments}))
    check('home/assignments', assignmentHtml, ['Your assignments', 'Overdue', 'Task 0', 'Show all'])
    if (assignmentHtml.includes('Task 3')) failures.push('home/assignments: compact list did not collapse')

    // Settings: device-only preferences migrate the old theme/font keys and
    // invalid values never poison the editor or playback configuration.
    const { DEFAULT_PREFERENCES, parseDevicePreferences, readDevicePreferences, writeDevicePreferences } = await server.ssrLoadModule('/src/preferences.ts')
    const assert = require('node:assert/strict')
    const device = new Map([['lens:theme','night'],['lens:font','21'],['lens:tabs','2'],['lens:motion','true'],['lens:trace-speed','999'],['lens:trace-explanation','5']])
    const read = () => parseDevicePreferences(k => device.get(k) ?? null)
    assert.deepEqual(read(), {...DEFAULT_PREFERENCES,theme:'night',font:21,tabSize:2,reducedMotion:true})
    device.set('lens:theme','unknown');device.set('lens:font','NaN')
    assert.equal(read().theme,'day')
    assert.equal(read().font,15)
    const savedStorage = { getItem:k=>device.get(k)??null,setItem:(k,v)=>device.set(k,v) }
    globalThis.localStorage = savedStorage
    const personalized = {...DEFAULT_PREFERENCES, theme:'graphite', font:22, tabSize:2, wordWrap:true, suggestions:false, playbackSpeed:2, autoplay:false, explanationLevel:2}
    assert.equal(writeDevicePreferences(personalized),true)
    assert.deepEqual(readDevicePreferences(),personalized)
    device.set('lens:learning-v2','saved work')
    assert.equal(writeDevicePreferences({...DEFAULT_PREFERENCES}),true)
    assert.equal(device.get('lens:learning-v2'),'saved work')
    globalThis.localStorage = { getItem:()=>{throw Error('blocked')},setItem:()=>{throw Error('blocked')} }
    assert.deepEqual(readDevicePreferences(),DEFAULT_PREFERENCES)
    assert.equal(writeDevicePreferences(personalized),false)
    globalThis.localStorage = savedStorage
    const { SettingsPage } = await server.ssrLoadModule('/src/pages/SettingsPage.tsx')
    for (const [panel, labels] of Object.entries({
      appearance:['Warm Ivory','Evergreen','Graphite','Reduce motion','Reset preferences'],
      editor:['Font size','Indent width','Wrap long lines','Autocomplete suggestions'],
      session:['Signed-in devices','Sign in to see devices','Default playback speed','Auto-play visualizations','Explanation level','Keyboard shortcuts'],
      account:['Guest learner','Log in','Workspace role','Default language','Saved programs']
    })) {
      const html = renderToString(React.createElement(SettingsPage, {panel,preferences:personalized,onChangePreferences:()=>{},saveFailed:false,language:'python',onSelectLanguage:()=>{}}))
      check('settings/' + panel, html, labels)
      if (html.includes('/classic.html')) failures.push('settings: legacy link exposed')
    }
    for (const filename of ['classic.html','app.js','studio.js','style.css']) assert.equal(fs.existsSync(path.join(root,'public',filename)),false)
    console.log('ok device preferences: migration, persistence, reset isolation, unavailable storage and Classic removal')

    // 1. hub — learn view
    const hub = renderToString(React.createElement(CodeLookPage, { language: 'python', view: 'learn' }))
    check('hub/learn', hub, ['My learning', 'Learning sections', 'Lessons', 'Revision', 'Resources', 'Progress'])
    check('hub/progress', renderToString(React.createElement(CodeLookPage, {language:'python',view:'progress'})), ['Total XP','Achievements','Daily goal','0 of 11 earned','In progress','Hello, World!','First Steps'])

    // Collection milestones must not affect the original achievement IDs or unlock state.
    const { badgeCollection, filterBadges, validFeatured } = await server.ssrLoadModule('/src/features/learning/achievementGallery.ts')
    const stats = { programsRun:0, topicsCompleted:0, bugsFixed:25, conditionsMastered:0, memoryTopicsCompleted:0,
      codingChallenges:0, activeDays:1, projects:0, languagesMastered:0, firstTryCount:0, lessonsCompleted:1 }
    const earned = {'first-steps': 1735689600000}
    const badges = badgeCollection(stats, earned)
    const bug = badges.find(b => b.id === 'bug-hunter')
    const showcase = validFeatured(['first-steps','first-steps','bug-hunter','unknown'], earned)
    if (badges.length !== 11 || badges[0].id !== 'first-steps' || bug.tier !== 'Silver' || bug.unlocked ||
        filterBadges(badges,'earned').length !== 1 || filterBadges(badges,'progress').length !== 2 ||
        showcase.join(',') !== 'first-steps') failures.push('achievement gallery: ordering, tiers, filters or featured validation')
    else console.log('ok achievement gallery: ordering, tiers, filters, featured validation')

    // 1b. full LearnView with a real manifest from disk
    const { LearnView } = await server.ssrLoadModule('/src/features/learning/CodeLookPage.tsx')
    const manifest = JSON.parse(fs.readFileSync(path.join(root, 'public/curriculum/python/manifest.json'), 'utf8'))
    const learnState = { profile: { xp: 0, dailyGoal: 50, dailyXp: 0, dailyDay: '', streak: 0, activeDays: 0, lastActiveDay: '', achievements: {}, counters: { bugsFixed: 0, codingSolved: 0, programsRun: 0, projects: 0, exercisesDone: 0 }, voice: { enabled: true, rate: 1, lang: 'en' }, placement: {}, version: 1 }, mastery: {}, mistakes: [], seen: {} }
    const learnFull = renderToString(React.createElement(LearnView, {
      lang: 'python', manifest, state: learnState, onOpenTopic: () => {}, onPlacement: () => {}
    }))
    check('learn-view', learnFull, ['placement test', 'Learning path', 'Start lesson', 'Foundation', 'Independent developer', 'Values, variables and output'])

    // 2. hub — practice + explore views
    const practice = renderToString(React.createElement(CodeLookPage, { language: 'python', view: 'practice' }))
    check('hub/practice', practice, ['Training sessions', 'Daily Practice', 'Daily revision', 'Mistake notebook', 'Mastery assessment'])
    if ((practice.match(/ck-session-card/g) || []).length !== 12) failures.push('hub/practice: expected 12 training session cards')
    const explore = renderToString(React.createElement(CodeLookPage, { language: 'c', view: 'explore' }))
    check('hub/explore', explore, ['Learning resources', 'Code Lab', 'Program library', 'Challenge library', 'My Work'])

    // 3. lesson player loading state
    const player = renderToString(React.createElement(LessonPlayer, {
      lang: 'python', topicId: 'variables-and-output', onExit: () => {}, onOpenTopic: () => {}, topicIds: []
    }))
    check('lesson-player', player, ['ck-player'])

    // 4. placement test loading state
    const placement = renderToString(React.createElement(PlacementTest, {
      lang: 'python', mode: 'placement', onFinish: () => {}, onExit: () => {}
    }))
    check('placement', placement, ['ck-player'])

    // 5. exercise card — every format renders
    const base = { level: 2, prompt: 'Prompt?', hint: 'hint', explanation: 'because' }
    const samples = [
      { ...base, id: 's.q', format: 'quiz', options: ['a', 'b'], answer: 0 },
      { ...base, id: 's.p', format: 'predict', code: 'x = 1', answer: '1' },
      { ...base, id: 's.pc', format: 'predict', code: 'x = 1', answer: '1', choices: ['1', '2'] },
      { ...base, id: 's.a', format: 'arrange', lines: ['a', 'b', 'c'] },
      { ...base, id: 's.d', format: 'debug', code: 'l1\nl2\nl3', bugLine: 2, lineChoices: [1, 2, 3], reasons: ['r1', 'r2'], reasonAnswer: 0 },
      { ...base, id: 's.t', format: 'trace', code: 'x = 1', table: [{ line: 1, vars: { x: '1' } }], asks: [{ question: 'q', answer: '1' }] },
      { ...base, id: 's.f', format: 'fill', code: 'a {{0}} b', blanks: [{ choices: ['+', '-'], answer: '+' }] },
      { ...base, id: 's.m', format: 'match', pairs: [{ left: 'L1', right: 'R1' }, { left: 'L2', right: 'R2' }] },
      { ...base, id: 's.pp', format: 'pseudocode', pseudo: ['DO'], lines: ['a', 'b', 'c'] },
      { ...base, id: 's.r', format: 'recursion', code: 'f()', answer: '2', choices: ['1', '2'] },
      { ...base, id: 's.c', format: 'compare', a: { label: 'A', code: 'x' }, b: { label: 'B', code: 'y' }, options: ['o1', 'o2'], answer: 1 },
      { ...base, id: 's.e', format: 'explain', modelAnswer: 'model answer here' },
      { ...base, id: 's.code', format: 'code', cases: [{ input: '1', output: '2' }], solution: 'print(2)' },
      { ...base, id: 's.ms', format: 'multiselect', options: ['a', 'b', 'c'], answers: [0, 2] },
      { ...base, id: 's.tf', format: 'truefalse', answer: true },
      { ...base, id: 's.st', format: 'step', code: 'x = 1', options: ['go', 'stop'], answer: 0 },
      { ...base, id: 's.cx', format: 'complexity', code: 'x = 1', options: ['O(1)', 'O(n)'], answer: 1 },
      { ...base, id: 's.fix', format: 'fix', broken: 'x = 1', cases: [{ input: '', output: '1' }], solution: 'print(1)' },
      { ...base, id: 's.al', format: 'arraylab', start: ['1', '2'], ops: [{ op: 'insert', index: 0, value: '9' }] },
      {
        ...base, id: 's.ml', format: 'memlab',
        ops: [{ op: 'alloc', ptr: 'p', bytes: 4 }, { op: 'store', ptr: 'p', value: '7' }],
        asks: [{ question: 'Where does p point?', answer: '0x1000' }]
      }
    ]
    for (const ex of samples) {
      const html = renderToString(React.createElement(ExerciseCard, {
        exercise: ex, lang: 'python', answer: null, checked: false, result: null, onAnswer: () => {}
      }))
      const marker = ex.format === 'code' || ex.format === 'fix' ? 'ck-editor' : 'ck-exercise'
      if (!html.includes(marker)) failures.push(`exercise/${ex.format}: render broken`)
    }
    console.log(`ok exercise formats (${samples.length} rendered)`)

    // 5b. session engine — build real sessions from the on-disk curriculum
    const sessions = await server.ssrLoadModule('/src/features/learning/sessions.ts')
    const bank = await sessions.loadSessionBank('python', Date.now())
    if (!Array.isArray(bank) || bank.length < 40) failures.push(`sessions: bank too small (${bank && bank.length})`)
    const daily = sessions.buildSession('daily', bank, 'test-seed')
    if (!daily || daily.items.length !== 8) failures.push('sessions: daily session did not build 8 items')
    const debug = sessions.buildSession('debug', bank, 'test-seed')
    if (!debug || !debug.items.every(i => i.exercise.format === 'debug' || i.exercise.format === 'fix')) {
      failures.push('sessions: debug lab contains non-debugging formats')
    }
    const output = sessions.buildSession('output', bank, 'test-seed')
    if (!output || !output.items.every(i => ['predict', 'trace', 'step', 'recursion'].includes(i.exercise.format))) {
      failures.push('sessions: output lab contains non-prediction formats')
    }
    const kinds = sessions.availableKinds(bank, 'test-seed')
    if (kinds.size < 6) failures.push(`sessions: only ${kinds.size} kinds available for python`)
    const repeat = sessions.buildSession('daily', bank, 'test-seed')
    if (JSON.stringify(daily.items.map(i => i.exercise.id)) !== JSON.stringify(repeat.items.map(i => i.exercise.id))) {
      failures.push('sessions: same seed must produce a stable set')
    }
    if (!failures.some(f => f.startsWith('sessions'))) console.log(`ok session engine (${kinds.size} kinds, bank ${bank.length})`)

    // 6. checked states render without crashing
    for (const ex of samples) {
      renderToString(React.createElement(ExerciseCard, {
        exercise: ex, lang: 'python',
        answer: { kind: 'text', text: 'x' },
        checked: true,
        result: { ok: false, parts: [false], why: 'no' },
        onAnswer: () => {}
      }))
    }
    console.log(`ok checked states (${samples.length} rendered)`)
  } catch (e) {
    failures.push('render crashed: ' + (e && e.stack ? e.stack.split('\n').slice(0, 4).join(' | ') : e))
  } finally {
    await server.close()
  }

  console.log(failures.length ? `ssr-smoke: ${failures.length} failures` : 'ssr-smoke: all views rendered')
  for (const f of failures) console.log('FAIL ' + f)
  process.exitCode = failures.length ? 1 : 0
}

main().catch(e => {
  console.error(e)
  process.exit(1)
})
