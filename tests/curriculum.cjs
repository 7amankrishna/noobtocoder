// Offline curriculum conformance: every case runs in the browser engine (public/engine.js) with no
// server, in Run and Teacher (trace) modes. Outputs must match the real toolchain expectations,
// both modes must agree, and repeated runs in one engine context must not leak state.
const fs = require('fs'), path = require('path'), vm = require('vm')
const root = path.join(__dirname, '..')
const app = fs.readFileSync(path.join(root, 'public/engine.js'), 'utf8')
const ctx = vm.createContext({})
vm.runInContext(app + '\n;globalThis.__execute = execute', ctx)
const cases = JSON.parse(fs.readFileSync(path.join(__dirname, 'curriculum/expected.json'), 'utf8'))
const failures = []
let passed = 0
function exec(c, mode) {
  return vm.runInContext(`__execute(${JSON.stringify({ language: c.language, source: c.source, input: c.input, mode })})`, ctx)
}
function check(c, mode, r) {
  if (c.expectError) return !!r.error && !r.output ? null : `expected an error, got output ${JSON.stringify(r.output)}`
  if (r.error) return `error: ${r.error}`
  if (r.output !== c.expected) return `output ${JSON.stringify(r.output)} != ${JSON.stringify(c.expected)}`
  return null
}
for (const c of cases) {
  const run = exec(c, 'run'), trace = exec(c, 'trace')
  const problems = []
  const a = check(c, 'run', run), b = check(c, 'trace', trace)
  if (a) problems.push('run ' + a)
  if (b) problems.push('trace ' + b)
  if (!c.expectError && !a && !b && run.output !== trace.output) problems.push('run and trace disagree')
  const again = exec(c, 'run')
  if (!c.expectError && again.output !== run.output) problems.push('state leaked between runs')
  if (problems.length) failures.push(`${c.id} [${c.topic}]: ${problems.join('; ')}`)
  else passed++
}
console.log(`${passed}/${cases.length} curriculum cases passed (Run + Teacher trace, repeat isolation)`)
for (const f of failures) console.log('FAIL ' + f)
process.exitCode = failures.length ? 1 : 0
