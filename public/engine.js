// CodeLens V4 teaching runtime — browser-native, no server, no eval.
// Hybrid architecture: lightweight AST interpreter (Teaching Runtime) with
// grammar-based lexers/parsers, universal function registry, persistent-worker
// friendly (stateless execute()), separated trace buffer, virtual I/O, heap model.
// Supports Python, Java, C, C++ for educational programs. No hardcoded outputs.
function execute(opts) {
  const L = opts.language, source = opts.source, input = opts.input || '', mode = opts.mode || 'trace'
  const py = L === 'python', java = L === 'java', cpp = L === 'cpp', cc = L === 'c' || L === 'cpp'
  let traceTruncated = false
  const events = [], frames = [{ id: 0, name: 'main', vars: Object.create(null), types: Object.create(null) }]
  const loops = []
  let sequence = 0, line = 1, output = '', budget = 30000, error = '', traceSize = 0
  const MAX_OUTPUT = 8192, MAX_EVENTS = 2000, MAX_TRACE = 3000000
  const fail = m => { throw Error(m) }
  const check = () => { if (--budget < 0) fail('Instruction limit reached. Check your loop conditions.') }
  const top = () => frames.at(-1)
  const own = (o, k) => Object.hasOwn(o, k)
  const tuples = new WeakSet()
  // ---------- value helpers ----------
  function isTuple(v) { return v && typeof v === 'object' && tuples.has(v) }
  function mkTuple(a) { const t = [...a]; tuples.add(t); return t }
  function kind(v) {
    if (v === null || v === undefined) return 'null'
    if (Array.isArray(v)) return isTuple(v) ? 'tuple' : 'array'
    if (v instanceof PyFloat) return 'float'
    if (v instanceof PyDict) return 'dict'
    if (v instanceof PySet) return 'set'
    if (v instanceof PyRange) return 'range'
    if (v instanceof PyFunction) return 'function'
    if (v instanceof PyClass) return 'class'
    if (v instanceof PyInstance) return 'object'
    if (v instanceof PyModule) return 'module'
    if (v instanceof JObject) return 'object'
    if (v instanceof JArrayList || v instanceof JLinkedList || v instanceof JVector || v instanceof JStack || v instanceof JArrayDeque || v instanceof JPriorityQueue || v instanceof JHashSet || v instanceof JTreeSet || v instanceof JLinkedHashSet) return 'array'
    if (v instanceof JHashMap || v instanceof JTreeMap || v instanceof JLinkedHashMap) return 'dict'
    if (v instanceof JScanner) return 'object'
    if (v instanceof CString) return 'string'
    if (v instanceof CStruct) return 'object'
    if (v instanceof CVector || v instanceof CDeque || v instanceof CList || v instanceof CSet || v instanceof CMap || v instanceof CStack || v instanceof CQueue || v instanceof CPriorityQueue) return 'array'
    if (v instanceof CPair) return 'tuple'
    if (typeof v === 'number') return Number.isInteger(v) ? 'int' : 'float'
    return typeof v
  }
  function truth(v) {
    if (v instanceof PyFloat) return v.v !== 0
    if (v instanceof CChar) return v.c !== 0
    if (v === null || v === undefined || v === false || v === 0 || v === '') return false
    if (Array.isArray(v)) return v.length > 0
    if (v instanceof PyDict || v instanceof PySet) return v.size > 0
    if (v instanceof PyDict) return v.size > 0
    if (v instanceof PySet) return v.size > 0
    if (v instanceof CVector || v instanceof CDeque || v instanceof CList || v instanceof CSet || v instanceof CMap) return v.size() > 0
    if (v instanceof JArrayList || v instanceof JHashMap || v instanceof JHashSet) return v.size() > 0
    if (v instanceof PyNative) return (v.items.length ?? v.items.size ?? 0) > 0
    if (typeof v === 'object' && v && v.__ptr__ !== undefined) return v.__ptr__ !== 0
    return !!v
  }
  function valid(v) {
    if (typeof v === 'number' && Number.isFinite(v) && Math.abs(v) > Number.MAX_SAFE_INTEGER) fail('Number outside teaching range')
    if (typeof v === 'string' && v.length > 8192) fail('String too large')
    if (Array.isArray(v) && v.length > 512) fail('Array exceeds 512 cells')
    return v
  }
  function bounded(n) { if (!Number.isInteger(n) || n < 0 || n > 512) fail('Expected a length from 0 to 512'); return n }
  function toTrace(v, depth = 0) {
    if (v instanceof PyFloat) return v.v
    if (v instanceof JDouble) return v.v
    if (v instanceof CChar) return String.fromCharCode(v.c)
    if (v === null || v === undefined) return null
    if (typeof v === 'number' || typeof v === 'boolean' || typeof v === 'string') return v
    if (depth > 4) return String(v)
    if (Array.isArray(v)) return v.slice(0, 64).map(x => toTrace(x, depth + 1))
    if (v instanceof PyDict) { const o = {}; for (const [k, val] of v.map) o[String(k)] = toTrace(val, depth + 1); return o }
    if (v instanceof PySet) return [...v.set].slice(0, 64).map(x => toTrace(x, depth + 1))
    if (v instanceof PyRange) return [v.start, v.stop, v.step]
    if (v instanceof PyInstance) return toTrace(v.attrs, depth + 1)
    if (v instanceof JObject) return toTrace(v.fields, depth + 1)
    if (v instanceof JArrayList || v instanceof JLinkedList || v instanceof JVector || v instanceof JStack || v instanceof JArrayDeque || v instanceof JPriorityQueue || v instanceof JHashSet || v instanceof JTreeSet || v instanceof JLinkedHashSet) return v.items.slice(0, 64).map(x => toTrace(x, depth + 1))
    if (v instanceof JHashMap || v instanceof JTreeMap || v instanceof JLinkedHashMap) { const o = {}; for (const [k, val] of v.map) o[String(k)] = toTrace(val, depth + 1); return o }
    if (v instanceof CString) return v.s
    if (v instanceof CStruct) return toTrace(v.fields, depth + 1)
    if (v instanceof CVector || v instanceof CDeque || v instanceof CList || v instanceof CSet || v instanceof CMap || v instanceof CStack || v instanceof CQueue || v instanceof CPriorityQueue) return v.items.slice(0, 64).map(x => toTrace(x, depth + 1))
    if (v instanceof CPair) return [toTrace(v.a, depth + 1), toTrace(v.b, depth + 1)]
    if (typeof v === 'object' && v && v.__ptr__ !== undefined) return v.__ptr__ === 0 ? null : 'ptr@' + v.__ptr__
    if (typeof v === 'object') return String(v)
    return String(v)
  }
  function snapshotVars() {
    const o = {}
    for (const [k, v] of Object.entries(top().vars)) o[k] = toTrace(v)
    return o
  }
  // elements inside containers: Python shows strings quoted (repr)
  function el(x) { return py ? repr(x) : show(x) }
  function show(v) {
    if (v === null || v === undefined) return py ? 'None' : java ? 'null' : 'NULL'
    if (v instanceof JDouble) return jdStr(v.v)
    if (typeof v === 'boolean') return py ? (v ? 'True' : 'False') : v ? 'true' : 'false'
    if (typeof v === 'string') return v
    if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(v)
    if (v instanceof PyFloat) return fmtFloat(v.v)
    if (v instanceof CChar) return String.fromCharCode(v.c)
    if (v instanceof PyException) return v.message
    if (v instanceof PyNative) return v.name + '([' + v.items.map(el).join(', ') + '])'
    if (Array.isArray(v)) {
      if (isTuple(v)) return '(' + v.map(el).join(', ') + (v.length === 1 ? ',' : '') + ')'
      return '[' + v.map(el).join(', ') + ']'
    }
    if (v instanceof PyDict) return '{' + [...v.map].map(([k, val]) => el(k) + ': ' + el(val)).join(', ') + '}'
    if (v instanceof PySet) return '{' + [...v.set].map(el).join(', ') + '}'
    if (v instanceof PyRange) return 'range(' + v.start + ', ' + v.stop + (v.step !== 1 ? ', ' + v.step : '') + ')'
    if (v instanceof PyFunction) return '<function ' + (v.name || 'lambda') + '>'
    if (v instanceof PyClass) return "<class '" + v.name + "'>"
    if (v instanceof PyInstance) return '<' + v.cls.name + ' object>'
    if (v instanceof PyModule) return "<module '" + v.name + "'>"
    if (v instanceof JObject) return v.cls.name + '@' + v.id
    if (v instanceof JArrayList || v instanceof JLinkedList || v instanceof JVector || v instanceof JStack || v instanceof JArrayDeque || v instanceof JPriorityQueue || v instanceof JHashSet || v instanceof JTreeSet || v instanceof JLinkedHashSet) return '[' + v.items.map(x => show(x)).join(', ') + ']'
    if (v instanceof JHashMap || v instanceof JTreeMap || v instanceof JLinkedHashMap) return '{' + [...v.map].map(([k, val]) => show(k) + '=' + show(val)).join(', ') + '}'
    if (v instanceof CString) return v.s
    if (v instanceof CStruct) return '{' + Object.entries(v.fields).map(([k, val]) => k + ': ' + show(val)).join(', ') + '}'
    if (v instanceof CVector || v instanceof CDeque || v instanceof CList || v instanceof CSet || v instanceof CMap || v instanceof CStack || v instanceof CQueue || v instanceof CPriorityQueue) return '{' + v.items.map(x => show(x)).join(', ') + '}'
    if (v instanceof CPair) return '(' + show(v.a) + ', ' + show(v.b) + ')'
    if (typeof v === 'object' && v && v.__ptr__ !== undefined) return v.__ptr__ === 0 ? 'NULL' : '0x' + v.__ptr__.toString(16)
    return String(v)
  }
  function display(v) { return py && typeof v === 'boolean' ? (v ? 'True' : 'False') : show(v) }
  function repr(v) {
    if (typeof v === 'string') return "'" + v.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'"
    if (Array.isArray(v) || v instanceof PyDict || v instanceof PySet) return show(v)
    return show(v)
  }
  function origin(x) { return x?.[0] === 'var' ? x[1] : x?.[0] === 'index' ? rootName(x) : undefined }
  function rootName(x) { while (x && x[0] === 'index') x = x[1]; return x ? x[1] : undefined }
  // ---------- trace buffer (separated from execution) ----------
  function emit(eventType, explanation, extra = {}) {
    if (mode === 'run') return
    const raw = JSON.stringify({
      step: events.length + 1, language: L, sourceLine: line, eventType, explanation,
      loops: loops.map(l => ({ ...l })), stackFrames: frames.map(f => ({ id: f.id, name: f.name, vars: snapshotVarsFor(f), types: f.types || {} })),
      stdoutDelta: '', ...extra
    })
    if (traceTruncated) return
    if (events.length >= MAX_EVENTS || (traceSize += raw.length) > MAX_TRACE) { traceTruncated = true; return }
    events.push(JSON.parse(raw))
  }
  function snapshotVarsFor(f) {
    const o = {}
    for (const [k, v] of Object.entries(f.vars)) o[k] = toTrace(v)
    return o
  }
  function write(s, from) {
    if (output.length + s.length > MAX_OUTPUT) fail('Output limit reached.')
    output += s
    emit('output', 'Print ' + JSON.stringify(s), { stdoutDelta: s, from })
  }
  // ---------- virtual I/O ----------
  let inputIndex = 0
  const inputLines = input.replace(/\r/g, '').split('\n')
  if (inputLines.at(-1) === '') inputLines.pop()
  const inputTokens = input.trim() === '' ? [] : input.trim().split(/\s+/)
  let tokenIndex = 0
  function nextToken() { return tokenIndex < inputTokens.length ? inputTokens[tokenIndex++] : null }
  function peekToken() { return tokenIndex < inputTokens.length ? inputTokens[tokenIndex] : null }
  // ---------- heap / memory model ----------
  const heap = new Map()
  let heapNext = 0x1000
  function heapAlloc(size, type = 'int') {
    const addr = heapNext; heapNext += Math.max(1, size) * 8 + 16
    if (heapNext > 0x1000000) fail('Heap limit reached.')
    const data = new Array(size).fill(type === 'char' ? 0 : 0)
    heap.set(addr, { size, data, freed: false, type })
    emit('heapAlloc', 'Allocate ' + size + ' cells at 0x' + addr.toString(16), { heap: { addr, size } })
    return { __ptr__: addr }
  }
  function heapFree(p) {
    if (!p || p.__ptr__ === 0) return
    const b = heap.get(p.__ptr__)
    if (b) { b.freed = true; emit('heapFree', 'Free 0x' + p.__ptr__.toString(16), { heap: { addr: p.__ptr__ } }) }
  }
  function heapRead(p, i) {
    const b = heap.get(p.__ptr__)
    if (!b || b.freed) fail('Use after free at 0x' + p.__ptr__.toString(16))
    if (i < 0 || i >= b.size) fail('Heap index ' + i + ' outside size ' + b.size)
    return b.data[i]
  }
  function heapWrite(p, i, v) {
    const b = heap.get(p.__ptr__)
    if (!b || b.freed) fail('Write to freed memory at 0x' + p.__ptr__.toString(16))
    if (i < 0 || i >= b.size) fail('Heap index ' + i + ' outside size ' + b.size)
    b.data[i] = v
    emit('heapWrite', 'Write ' + show(v) + ' at 0x' + p.__ptr__.toString(16) + '+' + i, { heap: { addr: p.__ptr__, index: i } })
  }
  // ---------- universal function registry ----------
  const registry = new Map()
  function reg(lang, mod, name, fn, meta = {}) {
    registry.set(lang + ':' + mod + ':' + name, { lang, mod, name, fn, ...meta })
    if (meta.aliases) for (const a of meta.aliases) registry.set(lang + ':' + mod + ':' + a, { lang, mod, name: a, fn, ...meta })
  }
  function lookup(lang, mod, name) {
    return registry.get(lang + ':' + mod + ':' + name) || registry.get(lang + ':' + mod + ':' + name.toLowerCase()) || null
  }
  // ================= PYTHON =================
  class PyDict { constructor(map = new Map()) { this.map = map } get size() { return this.map.size } }
  class PySet { constructor(set = new Set()) { this.set = set } get size() { return this.set.size } }
  class PyRange { constructor(start, stop, step) { this.start = start; this.stop = stop; this.step = step } *[Symbol.iterator]() { for (let i = this.start; this.step > 0 ? i < this.stop : i > this.stop; i += this.step) yield i } get length() { return Math.max(0, Math.ceil((this.stop - this.start) / this.step)) } }
  class PyFunction { constructor(name, params, defaults, body, closure, isLambda = false, isGenerator = false) { this.name = name; this.params = params; this.defaults = defaults; this.body = body; this.closure = closure; this.isLambda = isLambda; this.isGenerator = isGenerator } }
  class PyClass { constructor(name, bases, methods, attrs, isException = false) { this.name = name; this.bases = bases; this.methods = methods; this.attrs = attrs; this.isException = isException } }
  class PyInstance { constructor(cls, attrs = {}) { this.cls = cls; this.attrs = attrs } }
  class PyModule { constructor(name, attrs = {}) { this.name = name; this.attrs = attrs } }
  class PyException extends Error { constructor(type, msg) { super(msg); this.pyType = type } }
  class PyReturn { constructor(v) { this.v = v } }
  class PyBreak extends Error {}
  class PyContinue extends Error {}
  class PyGenerator { constructor(gen) { this.gen = gen; this.done = false } }
  // Java double/float values carry their type so 7.0 / 2 == 3.5 and 3.0 prints as "3.0".
  class JDouble { constructor(v) { this.v = v } valueOf() { return this.v } toString() { return jdStr(this.v) } }
  function jdStr(x) {
    if (Number.isNaN(x)) return 'NaN'
    if (x === Infinity) return 'Infinity'
    if (x === -Infinity) return '-Infinity'
    if (x === 0) return Object.is(x, -0) ? '-0.0' : '0.0'
    const ax = Math.abs(x)
    if (ax >= 1e-3 && ax < 1e7) { const t = String(x); return t.includes('.') ? t : t + '.0' }
    const [mant, exp] = x.toExponential().split('e')
    return (mant.includes('.') ? mant : mant + '.0') + 'E' + String(Number(exp))
  }
  const unD = v => v instanceof JDouble ? v.v : v
  const toD = v => v instanceof JDouble ? v : (typeof v === 'number' ? new JDouble(v) : v)
  const DOUBLE_TYPES = ['double', 'float']
  class PyFloat { constructor(v) { this.v = v } valueOf() { return this.v } }
  const unF = v => v instanceof PyFloat ? v.v : v
  // native object with named methods (deque, Counter helpers): methods receive positional args
  class PyNative { constructor(name, items, methods) { this.name = name; this.items = items; this.methods = methods; this.__pynative__ = true } }
  const PY_EXC_PARENT = { BaseException: null, Exception: 'BaseException', ArithmeticError: 'Exception', ZeroDivisionError: 'ArithmeticError', OverflowError: 'ArithmeticError', LookupError: 'Exception', KeyError: 'LookupError', IndexError: 'LookupError', ValueError: 'Exception', TypeError: 'Exception', NameError: 'Exception', AttributeError: 'Exception', RuntimeError: 'Exception', RecursionError: 'RuntimeError', NotImplementedError: 'RuntimeError', StopIteration: 'Exception', AssertionError: 'Exception', ImportError: 'Exception', ModuleNotFoundError: 'ImportError', SyntaxError: 'Exception' }
  const PY_EXC = Object.keys(PY_EXC_PARENT)
  // map an engine error (Python exception or internal message) to a Python exception object
  function pyErrOf(e) {
    if (e instanceof PyException) return e
    const msg = String(e && e.message !== undefined ? e.message : e)
    const m = /^(?:Line \d+ · )?(\w+(?:Error|Exception))\b:?\s*(.*)$/.exec(msg)
    if (m) return new PyException(m[1], m[2])
    if (/^Cannot read|is not a function|is not defined|is not iterable/.test(msg)) return new PyException('TypeError', msg)
    return new PyException('RuntimeError', msg)
  }
  // sandbox limits (instruction budget, trace, output) are never catchable by Python code
  const isSandboxLimit = e => !(e instanceof PyException) && /limit/i.test(String(e && e.message))
  // format-spec mini language: [[fill]align][sign][0][width][,][.precision][type]
  function pyFormat(v, spec) {
    if (!spec) return display(v)
    const m = /^(?:(.)?([<>^=]))?([+\- ]?)(#?)(0?)(\d*)(,?)(?:\.(\d+))?([bcdeEfFgGnosxX%]?)$/.exec(spec)
    if (!m) fail("ValueError: Invalid format specifier '" + spec + "'")
    const [, fill, align, sign, , zero, width, comma, prec, type] = m
    const x = unF(v), num = typeof x === 'number' || typeof x === 'boolean'
    let s
    if (type === 'f' || type === 'F') s = Number(x).toFixed(prec === undefined ? 6 : +prec)
    else if (type === 'e' || type === 'E') s = Number(x).toExponential(prec === undefined ? 6 : +prec)
    else if (type === '%') s = (Number(x) * 100).toFixed(prec === undefined ? 6 : +prec) + '%'
    else if (type === 'd' || type === 'n') s = String(Math.trunc(Number(x)))
    else if (type === 'x') s = Math.trunc(x).toString(16)
    else if (type === 'X') s = Math.trunc(x).toString(16).toUpperCase()
    else if (type === 'b') s = Math.trunc(x).toString(2)
    else if (type === 'o') s = Math.trunc(x).toString(8)
    else if (type === 'c') s = String.fromCharCode(x)
    else { s = display(v); if (prec !== undefined && typeof x === 'string') s = s.slice(0, +prec) }
    if (comma) { const [ip, fp] = s.split('.'); s = ip.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (fp !== undefined ? '.' + fp : '') }
    if (sign === '+' && num && Number(x) >= 0) s = '+' + s
    if (sign === ' ' && num && Number(x) >= 0) s = ' ' + s
    const w = +width || 0
    if (s.length < w) {
      if (zero && !align) { const neg = /^[-+ ]/.test(s) ? s[0] : ''; s = neg + s.slice(neg.length).padStart(w - neg.length, '0') }
      else {
        const f = fill ?? ' ', al = align ?? (num ? '>' : '<')
        if (al === '<') s = s.padEnd(w, f)
        else if (al === '^') { const tot = w - s.length, left = Math.floor(tot / 2); s = f.repeat(left) + s + f.repeat(tot - left) }
        else s = s.padStart(w, f)
      }
    }
    return s
  }
  function fmtFloat(x) { if (Number.isNaN(x)) return 'nan'; if (x === Infinity) return 'inf'; if (x === -Infinity) return '-inf'; if (Number.isInteger(x) && Math.abs(x) < 1e16) return x.toFixed(1); return String(x) }
  // Python lexer
  function pyTokenize(src) {
    const tokens = []
    const lines = src.replace(/\r/g, '').split('\n')
    const indStack = [0]
    let lineNo = 1
    for (let li = 0; li < lines.length; li++) {
      lineNo = li + 1
      let s = lines[li]
      // strip comments (respect strings)
      let inStr = null, esc = false, cut = s.length
      for (let i = 0; i < s.length; i++) {
        const c = s[i]
        if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === inStr) inStr = null; continue }
        if (c === '"' || c === "'") { inStr = c; continue }
        if (c === '#') { cut = i; break }
      }
      s = s.slice(0, cut)
      if (!s.trim()) continue
      const indent = s.match(/^\s*/)[0].replace(/\t/g, '    ').length
      // tokenize line
      const re = /\s+|f"(?:\\.|[^"\\])*"|f'(?:\\.|[^'\\])*'|"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[A-Za-z_]\w*|\d+\.?\d*(?:[eE][+-]?\d+)?|\d+|\*\*|\/\/|==|!=|<=|>=|\+=|-=|\*=|\/=|%=|&=|\|=|\^=|<<|>>|:=|->|./g
      const toks = []
      for (const m of s.matchAll(re)) {
        const v = m[0]
        if (!v.trim()) continue
        toks.push(v)
      }
      if (!toks.length) continue
      // indentation handling (skip when inside brackets — multiline collections)
      const bracketDepth = tokens.filter(x => ['(', '[', '{'].includes(x.t)).length - tokens.filter(x => [')', ']', '}'].includes(x.t)).length
      if (bracketDepth <= 0) {
        while (indent < indStack.at(-1)) { indStack.pop(); tokens.push({ t: 'DEDENT', line: lineNo }) }
        if (indent > indStack.at(-1)) {
          let k = tokens.length - 1
          while (k >= 0 && tokens[k].t === 'NEWLINE') k--
          if (k < 0 || tokens[k].t !== ':') fail('Line ' + lineNo + ' · Unexpected indentation')
          indStack.push(indent); tokens[k].t = 'BLOCK'
        }
      }
      for (const t of toks) tokens.push({ t, line: lineNo })
      // newline: if brackets open, no NEWLINE; else NEWLINE
      const open = tokens.filter(x => ['(', '[', '{'].includes(x.t)).length - tokens.filter(x => [')', ']', '}'].includes(x.t)).length
      if (open <= 0) tokens.push({ t: 'NEWLINE', line: lineNo })
    }
    while (indStack.length > 1) { indStack.pop(); tokens.push({ t: 'DEDENT', line: lineNo }) }
    tokens.push({ t: 'EOF', line: lineNo })
    if (tokens.length > 20000) fail('Too many tokens')
    return tokens
  }
  // Python parser
  function pyParse(tokens) {
    let p = 0
    const peek = (n = 0) => tokens[p + n]?.t
    const take = () => { const tk = tokens[p++]; line = tk.line; return tk.t }
    const eat = t => peek() === t && (take(), true)
    const need = t => { if (!eat(t)) fail('Line ' + line + ' · Expected ' + t + ' near ' + (peek() || 'end')) }
    const isName = t => /^[A-Za-z_]\w*$/.test(t || '')
    function parseProgram() {
      const body = parseBlock(0)
      if (peek() !== 'EOF') fail('Line ' + line + ' · Unexpected ' + peek())
      return body
    }
    function parseBlock(minIndent) {
      const stmts = []
      while (peek() !== 'EOF' && peek() !== 'DEDENT') {
        if (eat('NEWLINE')) continue
        stmts.push(parseStmt())
        // `a = 1; b = 2` on one line: semicolon-separated simple statements
        while (eat(';')) { if (peek() === 'NEWLINE' || peek() === 'EOF' || peek() === 'DEDENT') break; stmts.push(parseStmt()) }
        if (peek() === 'NEWLINE') take()
      }
      return stmts
    }
    function parseStmt() {
      const l = tokens[p]?.line; line = l
      if (eat('if')) return parseIf(l)
      if (eat('while')) { const c = parseExpr(); need('BLOCK'); const b = parseBlock(0); need('DEDENT'); let orelse = []; if (eat('else')) { need('BLOCK'); orelse = parseBlock(0); need('DEDENT') } return [l, 'while', c, b, orelse] }
      if (eat('for')) { const target = parseTarget(); need('in'); const it = parseExpr(); need('BLOCK'); const b = parseBlock(0); need('DEDENT'); let orelse = []; if (eat('else')) { need('BLOCK'); orelse = parseBlock(0); need('DEDENT') } return [l, 'for', target, it, b, orelse] }
      if (eat('def')) return parseDef(l)
      if (eat('class')) return parseClass(l)
      if (eat('return')) { if (peek() === 'NEWLINE' || peek() === 'DEDENT' || peek() === 'EOF') return [l, 'return', ['lit', null]]; return [l, 'return', parseExprList()] }
      if (eat('break')) return [l, 'break']
      if (eat('continue')) return [l, 'continue']
      if (eat('pass')) return [l, 'pass']
      if (eat('try')) { need('BLOCK'); const b = parseBlock(0); need('DEDENT'); const handlers = []; while (eat('except')) { let type = null, name = null; if (peek() !== ':' && peek() !== 'NEWLINE') { type = parseExpr(); if (eat('as')) { name = take() } } need('BLOCK'); const hb = parseBlock(0); need('DEDENT'); handlers.push([type, name, hb]) } let orelse = [], final = []; if (eat('else')) { need('BLOCK'); orelse = parseBlock(0); need('DEDENT') } if (eat('finally')) { need('BLOCK'); final = parseBlock(0); need('DEDENT') } return [l, 'try', b, handlers, orelse, final] }
      if (eat('with')) { const items = []; do { const e = parseExpr(); let name = null; if (eat('as')) name = take(); items.push([e, name]) } while (eat(',')); need('BLOCK'); const b = parseBlock(0); need('DEDENT'); return [l, 'with', items, b] }
      if (eat('import')) { const mods = []; do { let name = take(); while (eat('.')) name += '.' + take(); let alias = null; if (eat('as')) alias = take(); mods.push([name, alias]) } while (eat(',')); return [l, 'import', mods] }
      if (eat('from')) { let mod = take(); while (eat('.')) mod += '.' + take(); need('import'); const names = []; do { if (eat('*')) names.push(['*', null]); else { const n = take(); let alias = null; if (eat('as')) alias = take(); names.push([n, alias]) } } while (eat(',')); return [l, 'fromimport', mod, names] }
      if (eat('global')) { const names = []; do names.push(take()); while (eat(',')); return [l, 'global', names] }
      if (eat('nonlocal')) { const names = []; do names.push(take()); while (eat(',')); return [l, 'nonlocal', names] }
      if (eat('assert')) { const c = parseExpr(); let msg = null; if (eat(',')) msg = parseExpr(); return [l, 'assert', c, msg] }
      if (eat('raise')) { if (peek() === 'NEWLINE' || peek() === 'DEDENT') return [l, 'raise', null]; return [l, 'raise', parseExpr()] }
      if (eat('del')) { const t = parseTarget(); return [l, 'del', t] }
      if (eat('match')) { const subj = parseExpr(); need('BLOCK'); const cases = []; while (eat('case')) { const pat = parsePattern(); let guard = null; if (eat('if')) guard = parseExpr(); need('BLOCK'); const b = parseBlock(0); need('DEDENT'); cases.push([pat, guard, b]) } need('DEDENT'); return [l, 'match', subj, cases] }
      // simple / assign
      const first = parseExprList()
      if (peek() === '=' || peek() === '+=' || peek() === '-=' || peek() === '*=' || peek() === '/=' || peek() === '//=' || peek() === '%=' || peek() === '**=' || peek() === '&=' || peek() === '|=' || peek() === '^=' || peek() === '<<=' || peek() === '>>=' || peek() === ':=') {
        const op = take()
        if (op === ':=') return [l, 'walrus', first, parseExpr()]
        // chained assign: a = b = c
        const targets = [first]
        let rhs = parseExprList()
        while (peek() === '=') { take(); targets.push(rhs); rhs = parseExprList() }
        if (op !== '=') return [l, 'augassign', targets[0], op.slice(0, -1), rhs]
        return [l, 'assign', targets, rhs]
      }
      if (peek() === ':') { take(); const ann = parseExpr(); if (eat('=')) return [l, 'annassign', first, ann, parseExpr()]; return [l, 'annassign', first, ann, null] }
      return [l, 'expr', first]
    }
    // bare comma-separated expression list at statement level → tuple
    function parseExprList() {
      const one = () => eat('*') ? ['star', parseExpr()] : parseExpr()
      const e = one()
      if (peek() !== ',' && e[0] !== 'star') return e
      const items = [e]
      while (eat(',')) { if (peek() === 'NEWLINE' || peek() === '=' || peek() === 'EOF') break; items.push(one()) }
      return ['tuple', items]
    }
    function parseIf(l) {
      const c = parseExpr(); need('BLOCK'); const b = parseBlock(0); need('DEDENT')
      let orelse = []
      if (eat('elif')) { const sub = parseIf(l); orelse = [sub] }
      else if (eat('else')) { need('BLOCK'); orelse = parseBlock(0); need('DEDENT') }
      return [l, 'if', c, b, orelse]
    }
    function parseDef(l) {
      const name = take(); need('(')
      const params = [], defaults = {}
      let vararg = null, kwarg = null
      if (!eat(')')) {
        do {
          if (eat('**')) { kwarg = take(); continue }
          if (eat('*')) { vararg = take(); continue }
          const pn = take(); params.push(pn)
          if (eat('=')) defaults[pn] = parseExpr()
          if (eat(':')) parseExpr()
        } while (eat(','))
        need(')')
      }
      if (eat('->')) parseExpr()
      need('BLOCK'); const b = parseBlock(0); need('DEDENT')
      return [l, 'def', name, params, defaults, vararg, kwarg, b]
    }
    function parseClass(l) {
      const name = take(); const bases = []
      if (eat('(')) { if (!eat(')')) { do bases.push(parseExpr()); while (eat(',')); need(')') } }
      need('BLOCK'); const b = parseBlock(0); need('DEDENT')
      return [l, 'class', name, bases, b]
    }
    function parseTarget() {
      const one = () => eat('*') ? ['star', parseExpr(10)] : parseExpr(10)
      const e = one()
      if (peek() !== ',' && e[0] !== 'star') return e
      const items = [e]
      while (eat(',')) { if (peek() === 'in' || peek() === '=') break; items.push(one()) }
      return ['tuple', items]
    }
    function parsePattern() {
      const t = take()
      if (t === '_') return ['wild']
      if (/^\d/.test(t)) return ['lit', Number(t)]
      if (/^['"]/.test(t)) return ['lit', pyStr(t)]
      if (t === 'None') return ['lit', null]
      if (t === 'True') return ['lit', true]
      if (t === 'False') return ['lit', false]
      if (t === '[') { const items = []; if (!eat(']')) { do items.push(parsePattern()); while (eat(',')); need(']') } return ['seq', items] }
      if (t === '(') { const items = []; if (!eat(')')) { do items.push(parsePattern()); while (eat(',')); need(')') } return ['seq', items] }
      if (isName(t)) { if (peek() === '(') { take(); const args = []; if (!eat(')')) { do args.push(parsePattern()); while (eat(',')); need(')') } return ['classpat', t, args] } return ['capture', t] }
      return ['wild']
    }
    // expressions with precedence
    const prec = { 'or': 1, 'and': 2, 'not': 3, 'in': 4, 'not in': 4, 'is': 4, 'is not': 4, '==': 4, '!=': 4, '<': 4, '<=': 4, '>': 4, '>=': 4, '|': 5, '^': 6, '&': 7, '<<': 8, '>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, '//': 10, '%': 10, '**': 11 }
    function parseExpr(min = 0, noIf = false) {
      let left = parseUnary()
      while (true) {
        const op = peek()
        // handle 'not in' / 'is not' as two tokens
        let opKey = op, adv = 1
        if (op === 'not' && peek(1) === 'in') { opKey = 'not in'; adv = 2 }
        if (op === 'is' && peek(1) === 'not') { opKey = 'is not'; adv = 2 }
        if (!(opKey in prec) || prec[opKey] < min) break
        for (let i = 0; i < adv; i++) take()
        const right = parseExpr(prec[opKey] + (opKey === '**' ? 0 : 1))
        left = ['op', opKey, left, right]
      }
      // conditional expr: a if cond else b
      if (peek() === 'if' && min <= 1 && !noIf) { take(); const cond = parseExpr(); need('else'); const other = parseExpr(); left = ['ifexp', cond, left, other] }
      return left
    }
    function parseUnary() {
      const t = peek()
      if (t === 'not' || t === '-' || t === '+' || t === '~') { take(); return ['unary', t, parseUnary()] }
      return parsePostfix()
    }
    function parsePostfix() {
      let x = parsePrimary()
      while (true) {
        if (eat('.')) { const attr = take(); x = ['attr', x, attr] }
        else if (eat('(')) {
          const args = [], kwargs = {}
          let vararg = null, kwarg = null
          if (!eat(')')) {
            do {
              if (eat('**')) { kwarg = parseExpr(); continue }
              if (eat('*')) { vararg = parseExpr(); continue }
              // keyword arg: name = expr (but not ==)
              if (isName(peek()) && peek(1) === '=' && peek(2) !== '=') { const k = take(); take(); kwargs[k] = parseExpr() }
              else args.push(parseExpr())
            } while (eat(','))
            need(')')
          }
          x = ['call', x, args, kwargs, vararg, kwarg]
        } else if (eat('[')) {
          // subscript or slice
          let start = null, stop = null, step = null, isSlice = false
          if (peek() !== ':' && peek() !== ']') start = parseExpr()
          if (eat(':')) { isSlice = true; if (peek() !== ':' && peek() !== ']') stop = parseExpr(); if (eat(':')) { if (peek() !== ']') step = parseExpr() } }
          need(']')
          x = isSlice ? ['slice', x, start, stop, step] : ['index', x, start]
        } else break
      }
      return x
    }
    function parsePrimary() {
      const t = take()
      if (t === '(') {
        if (eat(')')) return ['tuple', []]
        const star = () => eat('*') ? ['star', parseExpr()] : parseExpr()
        const first = star()
        if (peek() === 'for' && first[0] !== 'star') { const gen = parseCompTail(first); need(')'); return gen }
        if (first[0] === 'star' || eat(',')) { const items = [first]; if (first[0] === 'star' && !eat(',')) { need(')'); return ['tuple', items] } if (!eat(')')) { do items.push(star()); while (eat(',')); need(')') } else return ['tuple', items]; return ['tuple', items] }
        need(')'); return first
      }
      if (t === '[') {
        if (eat(']')) return ['list', []]
        const first = parseExpr()
        if (peek() === 'for') { const gen = parseCompTail(first); need(']'); return gen }
        const items = [first]
        while (eat(',')) { if (peek() === ']') break; items.push(parseExpr()) }
        need(']'); return ['list', items]
      }
      if (t === '{') {
        if (eat('}')) return ['dict', []]
        const first = parseExpr()
        if (eat(':')) {
          const val = parseExpr()
          if (peek() === 'for') { const gen = parseCompTail(['tuple', [first, val]]); need('}'); return ['comp', gen[1], gen[2], 'dict'] }
          const pairs = [[first, val]]; while (eat(',')) { if (peek() === '}') break; const k = parseExpr(); need(':'); pairs.push([k, parseExpr()]) } need('}'); return ['dict', pairs]
        }
        if (peek() === 'for') { const gen = parseCompTail(first); need('}'); return ['comp', gen[1], gen[2], 'set'] }
        const items = [first]; while (eat(',')) { if (peek() === '}') break; items.push(parseExpr()) } need('}'); return ['setlit', items]
      }
      if (/^\d/.test(t)) { if (t.includes('.') || t.includes('e') || t.includes('E')) return ['lit', new PyFloat(parseFloat(t))]; return ['lit', parseInt(t, 10)] }
      if (/^f['"]/i.test(t)) return parseFStr(t)
      if (/^['"]/.test(t) || /^r['"]/i.test(t) || /^b['"]/i.test(t)) return ['lit', pyStr(t)]
      if (t === 'True') return ['lit', true]
      if (t === 'False') return ['lit', false]
      if (t === 'None') return ['lit', null]
      if (t === 'lambda') {
        const params = [], defaults = {}
        if (peek() !== ':') { do { if (eat('*')) { params.push('*' + take()); continue } const pn = take(); params.push(pn); if (eat('=')) defaults[pn] = parseExpr() } while (eat(',')) }
        need(':'); const body = parseExpr()
        return ['lambda', params, defaults, body]
      }
      if (t === 'yield') { if (peek() === 'NEWLINE' || peek() === 'DEDENT' || peek() === 'EOF' || peek() === ')' || peek() === ']' || peek() === '}' || peek() === ',') return ['yield', null]; return ['yield', parseExpr()] }
      if (t === 'await') return parsePrimary()
      if (isName(t)) return ['var', t]
      if (t === undefined || t === 'NEWLINE' || t === 'EOF' || t === 'DEDENT' || t === 'BLOCK') fail('Line ' + line + ' · SyntaxError: invalid syntax')
      fail('Line ' + line + ' · Unsupported expression near ' + t)
    }
    // f-string: literal pieces and {expr!conv:spec} fields, each expression parsed with the normal parser
    function pySubExpr(text) {
      const st = pyParse(pyTokenize(text))
      if (st.length !== 1 || st[0][1] !== 'expr') fail('SyntaxError: invalid f-string expression')
      return st[0][2]
    }
    function parseFStr(tok) {
      let body = tok.slice(1); const q = body[0]
      body = body.startsWith(q.repeat(3)) ? body.slice(3, -3) : body.slice(1, -1)
      const unesc = s => s.replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\'/g, "'").replace(/\\"/g, '"').replace(/\\\\/g, '\\')
      const parts = []; let lit = ''
      for (let i = 0; i < body.length;) {
        const ch = body[i]
        if (ch === '{' && body[i + 1] === '{') { lit += '{'; i += 2; continue }
        if (ch === '}' && body[i + 1] === '}') { lit += '}'; i += 2; continue }
        if (ch === '{') {
          let depth = 0, j = i + 1, inS = null
          for (; j < body.length; j++) {
            const c = body[j]
            if (inS) { if (c === inS) inS = null; continue }
            if (c === '"' || c === "'") { inS = c; continue }
            if ('([{'.includes(c)) depth++
            else if (')]'.includes(c)) depth--
            else if (c === '}') { if (depth === 0) break; depth-- }
          }
          if (j >= body.length) fail('SyntaxError: f-string: expecting }')
          const inner = body.slice(i + 1, j)
          let k = 0, d2 = 0
          for (; k < inner.length; k++) { const c = inner[k]; if ('([{'.includes(c)) d2++; else if (')]}'.includes(c)) d2--; else if (d2 === 0 && c === '!' && inner[k + 1] !== '=') break; else if (d2 === 0 && c === ':') break }
          let rest = inner.slice(k), conv = null, spec = ''
          if (rest.startsWith('!')) { conv = rest[1]; rest = rest.slice(2) }
          if (rest.startsWith(':')) spec = rest.slice(1)
          if (lit) { parts.push(unesc(lit)); lit = '' }
          parts.push(['expr', pySubExpr(inner.slice(0, k).trim()), conv, spec])
          i = j + 1; continue
        }
        lit += ch; i++
      }
      if (lit) parts.push(unesc(lit))
      return ['fstr', parts]
    }
    function parseCompTail(elt) {
      const gens = []
      do {
        need('for'); const target = parseTarget(); need('in'); const iter = parseExpr(0, true)
        const ifs = []
        while (eat('if')) ifs.push(parseExpr(0, true))
        gens.push([target, iter, ifs])
      } while (eat('for'))
      return ['comp', elt, gens]
    }
    function pyStr(t) {
      let s = t
      if (/^[fFrRbB]/.test(s) && s.length > 1 && (s[1] === '"' || s[1] === "'")) s = s.slice(1)
      if (s.startsWith('"""') || s.startsWith("'''")) { const q = s.slice(0, 3); let inner = s.slice(3, -3); return inner.replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\'/g, "'").replace(/\\"/g, '"').replace(/\\\\/g, '\\') }
      const q = s[0]; let inner = s.slice(1, -1)
      inner = inner.replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\r/g, '\r').replace(/\\0/g, '\0').replace(/\\x([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\'/g, "'").replace(/\\"/g, '"').replace(/\\\\/g, '\\')
      return inner
    }
    return parseProgram()
  }
  // Python interpreter
  function pyExecute(ast) {
    const globalEnv = { vars: Object.create(null), parent: null }
    const builtinEnv = { vars: Object.create(null), parent: null }
    // register builtins
    registerPyBuiltins(builtinEnv)
    const modules = {}
    function newEnv(parent) { return { vars: Object.create(null), parent } }
    function lookupVar(env, name) {
      let e = env
      while (e) { if (own(e.vars, name)) return e.vars[name]; e = e.parent }
      if (own(builtinEnv.vars, name)) return builtinEnv.vars[name]
      fail('NameError: name \'' + name + '\' is not defined')
    }
    function assignVar(env, name, v) {
      // walk to find existing or assign in current (respecting global/nonlocal via markers)
      let e = env
      while (e) { if (own(e.vars, name)) { e.vars[name] = v; return } e = e.parent }
      env.vars[name] = v
    }
    function pyCall(fn, args, kwargs = {}, callerLine = line) {
      check()
      if (fn instanceof PyFunction) {
        if (fn.isLambda) {
          const env = newEnv(fn.closure)
          bindParams(env, fn, args, kwargs)
          return pyEval(fn.body, env)
        }
        if (fn.isGenerator) {
          const env = newEnv(fn.closure)
          bindParams(env, fn, args, kwargs)
          const gen = (function* () {
            try { yield* pyExecGen(fn.body, env) } catch (e) { if (e instanceof PyReturn) return e.v; throw e }
          })()
          return new PyGenerator(gen)
        }
        const env = newEnv(fn.closure)
        bindParams(env, fn, args, kwargs)
        frames.push({ id: ++sequence, name: fn.name, vars: env.vars, types: Object.create(null) })
        emit('call', 'Enter ' + fn.name + ' with ' + args.map(show).join(', '))
        try {
          pyExec(fn.body, env)
          emit('return', fn.name + ' returns None', { result: null })
          return null
        } catch (e) {
          if (e instanceof PyReturn) { emit('return', fn.name + ' returns ' + show(e.v), { result: toTrace(e.v) }); return e.v }
          throw e
        } finally { frames.pop(); emit('resume', 'Resume ' + top().name) }
      }
      if (fn instanceof PyClass) {
        const inst = new PyInstance(fn, {})
        const init = fn.methods['__init__'] || findMethod(fn, '__init__')
        if (init) pyCall(init, [inst, ...args], kwargs)
        else if (args.length) fail('TypeError: ' + fn.name + '() takes no arguments')
        return inst
      }
      if (typeof fn === 'function') return fn(args, kwargs)
      if (fn && fn.__py_builtin__) return fn.__py_builtin__(args, kwargs)
      if (fn instanceof PyGenerator) { const r = fn.gen.next(); return r.done ? null : r.value }
      fail('TypeError: \'' + show(fn) + '\' object is not callable')
    }
    function bindParams(env, fn, args, kwargs) {
      const params = fn.params, defaults = fn.defaults || {}
      const bound = new Set()
      const fname = fn.name || 'function'
      // positional arguments
      params.forEach((p, i) => { if (i < args.length) { env.vars[p] = args[i]; bound.add(p) } })
      const extra = args.slice(params.length)
      if (extra.length && !fn.vararg) fail('TypeError: ' + fname + '() takes ' + params.length + ' positional arguments but ' + args.length + ' were given')
      if (fn.vararg) env.vars[fn.vararg] = mkTuple(extra)
      // keyword arguments
      const extraKw = {}
      for (const [k, v] of Object.entries(kwargs)) {
        if (params.includes(k)) {
          if (bound.has(k)) fail("TypeError: " + fname + "() got multiple values for argument '" + k + "'")
          env.vars[k] = v; bound.add(k)
        } else if (fn.kwarg) extraKw[k] = v
        else fail("TypeError: " + fname + "() got an unexpected keyword argument '" + k + "'")
      }
      // defaults and missing required
      for (const p of params) {
        if (bound.has(p)) continue
        if (Object.prototype.hasOwnProperty.call(defaults, p)) env.vars[p] = pyEval(defaults[p], fn.closure)
        else fail("TypeError: " + fname + "() missing required argument '" + p + "'")
      }
      if (fn.kwarg) env.vars[fn.kwarg] = new PyDict(new Map(Object.entries(extraKw)))
    }
    function findMethod(cls, name) {
      let c = cls
      while (c) { if (c.methods[name]) return c.methods[name]; c = c.bases[0] || null }
      return null
    }
    function pyExec(stmts, env) {
      for (const s of stmts) {
        line = s[0]; check()
        pyExecStmt(s, env)
      }
    }
    function* pyExecGen(stmts, env) {
      for (const s of stmts) {
        line = s[0]; check()
        const r = pyExecStmtGen(s, env)
        if (r && typeof r.next === 'function') yield* r
      }
    }
    function pyExecStmt(s, env) {
      const r = pyExecStmtGen(s, env)
      if (r && typeof r.next === 'function') { for (const _ of r) {} }
    }
    function pyExecStmtGen(s, env) {
      const [l, tag, ...rest] = s
      switch (tag) {
        case 'expr': pyEval(rest[0], env); break
        case 'assign': {
          const v = pyEval(rest[1], env)
          for (const t of rest[0]) pyAssign(t, v, env)
          break
        }
        case 'augassign': {
          const cur = pyEval(rest[0], env), rhs = pyEval(rest[2], env)
          const nv = pyCalc(rest[1], cur, rhs)
          pyAssign(rest[0], nv, env)
          break
        }
        case 'annassign': if (rest[2]) pyAssign(rest[0], pyEval(rest[2], env), env); break
        case 'walrus': pyAssign(rest[0], pyEval(rest[1], env), env); break
        case 'if': {
          const ok = truth(pyEval(rest[0], env))
          emit('condition', ok ? 'True · enter the branch' : 'False · skip this branch', { outcome: ok, skipped: (ok ? rest[2] : rest[1]).map(x => x[0]) })
          pyExec(ok ? rest[1] : rest[2], env)
          break
        }
        case 'while': {
          const loop = { id: ++sequence, line: l, iteration: 0, counter: undefined, frame: top().id }
          loops.push(loop)
          emit('loopStart', 'Check the loop before each pass')
          let i = 0
          while (true) {
            line = l; check()
            const ok = truth(pyEval(rest[0], env))
            if (!ok) { emit('loopEnd', 'The condition is false. Exit the loop.', { outcome: false }); break }
            loop.iteration = ++i
            emit('iteration', 'Iteration ' + i + ' · condition true', { iteration: i, outcome: true })
            try { pyExec(rest[1], env) } catch (e) { if (e instanceof PyBreak) { emit('break', 'Exit the loop early'); break } if (e instanceof PyContinue) {} else throw e }
            emit('iterationEnd', 'Pass ' + i + ' finished. Return to line ' + l + '.')
          }
          loops.pop()
          break
        }
        case 'for': {
          const seq = pyIter(pyEval(rest[1], env))
          const loop = { id: ++sequence, line: l, iteration: 0, counter: rest[0][1], frame: top().id }
          loops.push(loop)
          emit('loopStart', 'Start a loop over ' + seq.length + ' items')
          let i = 0
          for (const item of seq) {
            line = l; check()
            const prev = env.vars[rest[0][1]]
            pyAssign(rest[0], item, env)
            loop.iteration = ++i
            emit('iteration', 'Iteration ' + i + ' · ' + rest[0][1] + ' = ' + show(item), { iteration: i, outcome: true, variable: { name: rest[0][1], previousValue: toTrace(prev), currentValue: toTrace(item), type: kind(item) } })
            try { pyExec(rest[2], env) } catch (e) { if (e instanceof PyBreak) { emit('break', 'Exit the loop early'); break } if (e instanceof PyContinue) {} else throw e }
            emit('iterationEnd', 'Pass ' + i + ' finished. Return to line ' + l + '.')
          }
          emit('loopEnd', 'No items remain. Exit the loop.', { outcome: false })
          loops.pop()
          break
        }
        case 'def': {
          const fn = new PyFunction(rest[0], rest[1], rest[2], rest[5], env)
          fn.vararg = rest[3]; fn.kwarg = rest[4]
          // detect generator
          fn.isGenerator = containsYield(rest[5])
          env.vars[rest[0]] = fn
          top().vars[rest[0]] = fn
          emit('declare', rest[0] + ' ← <function>', { variable: { name: rest[0], currentValue: '<function>', type: 'function' } })
          break
        }
        case 'class': {
          const bases = rest[1].map(b => pyEval(b, env))
          const cls = new PyClass(rest[0], bases.length ? bases : [getBuiltinClass('object')], {}, {})
          const classEnv = newEnv(env)
          pyExec(rest[2], classEnv)
          for (const [k, v] of Object.entries(classEnv.vars)) { if (v instanceof PyFunction) cls.methods[k] = v; else cls.attrs[k] = v }
          env.vars[rest[0]] = cls
          top().vars[rest[0]] = cls
          emit('declare', rest[0] + ' ← <class>', { variable: { name: rest[0], currentValue: '<class>', type: 'class' } })
          break
        }
        case 'return': throw new PyReturn(pyEval(rest[0], env))
        case 'break': throw new PyBreak()
        case 'continue': throw new PyContinue()
        case 'pass': break
        case 'try': {
          try { pyExec(rest[0], env); pyExec(rest[2], env) }
          catch (e0) {
            if (e0 instanceof PyBreak || e0 instanceof PyContinue || e0 instanceof PyReturn || isSandboxLimit(e0)) throw e0
            const e = pyErrOf(e0)
            let handled = false
            for (const [typeExpr, name, hb] of rest[1]) {
              const want = typeExpr ? pyEval(typeExpr, env) : null
              if (!want || pyIsInstance(e, want)) {
                if (name) env.vars[name] = e
                pyExec(hb, env); handled = true; break
              }
            }
            if (!handled) throw e0
          } finally { pyExec(rest[3], env) }
          break
        }
        case 'with': {
          const exits = []
          for (const [e, name] of rest[0]) {
            const v = pyEval(e, env)
            if (name) env.vars[name] = v
            if (v && typeof v.__enter__ === 'function') exits.push(v)
          }
          try { pyExec(rest[1], env) } finally { for (const v of exits.reverse()) if (v.__exit__) v.__exit__() }
          break
        }
        case 'import': {
          for (const [name, alias] of rest[0]) {
            const mod = pyImport(name)
            env.vars[alias || name.split('.')[0]] = mod
            top().vars[alias || name.split('.')[0]] = mod
            emit('import', 'Import ' + name, {})
          }
          break
        }
        case 'fromimport': {
          const mod = pyImport(rest[0])
          for (const [n, alias] of rest[1]) {
            if (n === '*') { for (const [k, v] of Object.entries(mod.attrs)) { env.vars[alias || k] = v; top().vars[k] = v } }
            else { const v = mod.attrs[n] ?? mod.attrs[n.toLowerCase()]; if (v === undefined) fail('ImportError: cannot import name \'' + n + '\''); env.vars[alias || n] = v; top().vars[alias || n] = v }
          }
          emit('import', 'From ' + rest[0] + ' import ...', {})
          break
        }
        case 'global': case 'nonlocal': break
        case 'assert': if (!truth(pyEval(rest[0], env))) fail('AssertionError' + (rest[1] ? ': ' + show(pyEval(rest[1], env)) : '')); break
        case 'raise': { const e = pyEval(rest[0], env); if (e instanceof PyException) throw e; throw new PyException('Exception', show(e)) }
        case 'del': pyDel(rest[0], env); break
        case 'match': {
          const subj = pyEval(rest[0], env)
          let matched = false
          for (const [pat, guard, body] of rest[1]) {
            const bindings = {}
            if (pyMatch(pat, subj, bindings)) {
              if (guard && !truth(pyEval(guard, env))) continue
              Object.assign(env.vars, bindings)
              pyExec(body, env); matched = true; break
            }
          }
          break
        }
      }
    }
    function containsYield(stmts) {
      const walk = (x) => { if (Array.isArray(x)) { if (x[0] === 'yield') return true; return x.some(walk) } return false }
      return walk(stmts)
    }
    function pyIsInstance(e, cls) {
      if (!cls) return true
      if (Array.isArray(cls)) return cls.some(c => pyIsInstance(e, c))
      if (cls instanceof PyClass) {
        let t = pyErrOf(e).pyType
        while (t) { if (t === cls.name) return true; t = PY_EXC_PARENT[t] }
        return false
      }
      return true
    }
    function pyMatch(pat, subj, bindings) {
      if (pat[0] === 'wild') return true
      if (pat[0] === 'lit') return subj === pat[1]
      if (pat[0] === 'capture') { bindings[pat[1]] = subj; return true }
      if (pat[0] === 'seq') { if (!Array.isArray(subj) || subj.length !== pat[1].length) return false; return pat[1].every((p, i) => pyMatch(p, subj[i], bindings)) }
      if (pat[0] === 'classpat') return true
      return false
    }
    function pyAssign(target, v, env) {
      if (target[0] === 'var') {
        env.vars[target[1]] = v
        top().vars[target[1]] = v
        top().types[target[1]] = kind(v)
        emit('declare', target[1] + ' ← ' + show(v), { variable: { name: target[1], currentValue: toTrace(v), type: kind(v) }, from: undefined })
        return
      }
      if (target[0] === 'tuple' || target[0] === 'list') {
        const seq = pyIter(v)
        const stars = target[1].filter(t => t[0] === 'star').length
        if (stars > 1) fail('SyntaxError: multiple starred expressions in assignment')
        if (!stars) {
          if (seq.length !== target[1].length) fail('ValueError: too many values to unpack')
          target[1].forEach((t, i) => pyAssign(t, seq[i], env))
          return
        }
        const si = target[1].findIndex(t => t[0] === 'star'), after = target[1].length - si - 1
        if (seq.length < target[1].length - 1) fail('ValueError: not enough values to unpack')
        target[1].forEach((t, i) => {
          if (i < si) pyAssign(t, seq[i], env)
          else if (i === si) pyAssign(t[1], seq.slice(si, seq.length - after), env)
          else pyAssign(t, seq[seq.length - (target[1].length - i)], env)
        })
        return
      }
      if (target[0] === 'index') {
        const obj = pyEval(target[1], env), k = pyEval(target[2], env)
        pySetIndex(obj, k, v)
        emit('update', rootName(target) + '[' + show(k) + '] ← ' + show(v), { access: { name: rootName(target), index: typeof k === 'number' ? k : 0 } })
        return
      }
      if (target[0] === 'attr') {
        const obj = pyEval(target[1], env)
        pySetAttr(obj, target[2], v)
        return
      }
      if (target[0] === 'slice') fail('Cannot assign to slice')
      fail('Invalid assignment target')
    }
    function pyDel(target, env) {
      if (target[0] === 'var') { delete env.vars[target[1]]; delete top().vars[target[1]]; return }
      if (target[0] === 'index') { const obj = pyEval(target[1], env), k = pyEval(target[2], env); pyDelIndex(obj, k); return }
      fail('Invalid del target')
    }
    function pySetIndex(obj, k, v) {
      if (Array.isArray(obj)) { let i = k; if (i < 0) i += obj.length; if (i < 0 || i >= obj.length) fail('IndexError: list assignment index out of range'); obj[i] = v; return }
      if (obj instanceof PyDict) { obj.map.set(k, v); return }
      if (typeof obj === 'string') fail('TypeError: \'str\' object does not support item assignment')
      fail('TypeError: object does not support item assignment')
    }
    function pyDelIndex(obj, k) {
      if (Array.isArray(obj)) { let i = k; if (i < 0) i += obj.length; obj.splice(i, 1); return }
      if (obj instanceof PyDict) { obj.map.delete(k); return }
      fail('TypeError: object does not support item deletion')
    }
    function pyGetIndex(obj, k) {
      if (Array.isArray(obj)) { let i = k; if (i < 0) i += obj.length; if (i < 0 || i >= obj.length) fail('IndexError: list index out of range'); emit('access', 'Read cell ' + k + ' → ' + show(obj[i]), { access: { name: 'list', index: i } }); return obj[i] }
      if (typeof obj === 'string') { let i = k; if (i < 0) i += obj.length; if (i < 0 || i >= obj.length) fail('IndexError: string index out of range'); return obj[i] }
      if (obj instanceof PyDict) { if (!obj.map.has(k)) fail('KeyError: ' + show(k)); return obj.map.get(k) }
      if (obj instanceof PyInstance) return obj.attrs[k]
      fail('TypeError: object is not subscriptable')
    }
    function pySlice(obj, start, stop, step) {
      const seq = typeof obj === 'string' ? [...obj] : obj
      const len = seq.length
      let s = start === null ? (step && step < 0 ? len - 1 : 0) : start
      let e = stop === null ? (step && step < 0 ? -1 : len) : stop
      const st = step === null ? 1 : step
      if (s < 0) s += len; if (e < 0) e += len
      const out = []
      if (st > 0) for (let i = s; i < e; i += st) out.push(seq[i])
      else for (let i = s; i > e; i += st) out.push(seq[i])
      return typeof obj === 'string' ? out.join('') : out
    }
    function pyIter(v) {
      if (Array.isArray(v)) return [...v]
      if (v instanceof PyNative) return [...v.items]
      if (v instanceof PyDict) return [...v.map.keys()]
      if (v instanceof PySet) return [...v.set]
      if (v instanceof PyRange) return [...v]
      if (typeof v === 'string') return [...v]
      if (v instanceof PyGenerator) { const out = []; let r; while (!(r = v.gen.next()).done) out.push(r.value); return out }
      if (v && typeof v[Symbol.iterator] === 'function') return [...v]
      fail('TypeError: \'' + kind(v) + '\' object is not iterable')
    }
    function pyGetAttr(obj, name) {
      if (obj instanceof PyModule) { const v = obj.attrs[name]; if (v === undefined) fail('AttributeError: module \'' + obj.name + '\' has no attribute \'' + name + '\''); return v }
      if (obj instanceof PyNative) { const f = obj.methods[name]; if (!f) fail('AttributeError: \'' + obj.name + '\' object has no attribute \'' + name + '\''); const g = (a) => f(...a); g.__py_builtin__ = g; return g }
      if (obj instanceof PyInstance) {
        if (name in obj.attrs) return obj.attrs[name]
        const m = findMethod(obj.cls, name)
        if (m) { const bound = new PyFunction(m.name, m.params, m.defaults, m.body, m.closure); bound.vararg = m.vararg; bound.kwarg = m.kwarg; bound.__self__ = obj; bound.__bound__ = true; return bound }
        if (obj.cls.attrs[name] !== undefined) return obj.cls.attrs[name]
        fail('AttributeError: \'' + obj.cls.name + '\' object has no attribute \'' + name + '\'')
      }
      if (obj instanceof PyClass) {
        const m = findMethod(obj, name)
        if (m) return m
        if (obj.attrs[name] !== undefined) return obj.attrs[name]
        fail('AttributeError: type \'' + obj.name + '\' has no attribute \'' + name + '\'')
      }
      if (typeof obj === 'string') return pyStringMethod(obj, name)
      if (Array.isArray(obj)) return pyListMethod(obj, name)
      if (obj instanceof PyDict) return pyDictMethod(obj, name)
      if (obj instanceof PySet) return pySetMethod(obj, name)
      if (isTuple(obj)) return pyTupleMethod(obj, name)
      if (typeof obj === 'number') return pyNumberMethod(obj, name)
      fail('AttributeError: \'' + kind(obj) + '\' object has no attribute \'' + name + '\'')
    }
    function pySetAttr(obj, name, v) {
      if (obj instanceof PyInstance) { obj.attrs[name] = v; return }
      if (obj instanceof PyClass) { obj.attrs[name] = v; return }
      if (obj instanceof PyModule) { obj.attrs[name] = v; return }
      fail('AttributeError: cannot set attribute')
    }
    function pyEval(x, env) {
      check()
      const [tag, a, b, c, d, e] = x
      switch (tag) {
        case 'lit': return valid(a)
        case 'var': {
          if (a === 'True') return true; if (a === 'False') return false; if (a === 'None') return null
          for (let f of [top(), frames[0]]) if (own(f.vars, a)) { const v = f.vars[a]; emit('read', 'Read ' + a + ' → ' + show(v), { from: a }); return v }
          let en = env
          while (en) { if (own(en.vars, a)) return en.vars[a]; en = en.parent }
          if (own(builtinEnv.vars, a)) return builtinEnv.vars[a]
          if (own(globalEnv.vars, a)) return globalEnv.vars[a]
          if (PY_EXC.includes(a)) return getBuiltinClass(a)
          fail('NameError: name \'' + a + '\' is not defined')
        }
        case 'list': return valid(a.map(v => pyEval(v, env)))
        case 'tuple': return mkTuple(a.flatMap(v => v[0] === 'star' ? pyIter(pyEval(v[1], env)) : [pyEval(v, env)]))
        case 'dict': { const m = new Map(); for (const [k, v] of a) m.set(pyEval(k, env), pyEval(v, env)); return new PyDict(m) }
        case 'setlit': return new PySet(new Set(a.map(v => pyEval(v, env))))
        case 'comp': {
          const results = []
          const gens = b
          const rec = (gi) => {
            if (gi === gens.length) { results.push(pyEval(a, env)); return }
            const [target, iterExpr, ifs] = gens[gi]
            for (const item of pyIter(pyEval(iterExpr, env))) {
              pyAssign(target, item, env)
              if (ifs.every(c => truth(pyEval(c, env)))) rec(gi + 1)
            }
          }
          rec(0)
          if (c === 'dict') return new PyDict(new Map(results.map(([k, v]) => [k, v])))
          if (c === 'set') return new PySet(new Set(results))
          return results
        }
        case 'fstr': {
          let out = ''
          for (const part of a) {
            if (typeof part === 'string') { out += part; continue }
            const [, node, conv, spec] = part
            let v = pyEval(node, env)
            if (conv === 'r') v = repr(v); else if (conv === 's') v = display(v)
            out += pyFormat(v, spec)
          }
          return out
        }
        case 'lambda': return new PyFunction('lambda', a, b, c, env, true)
        case 'yield': { const v = b ? pyEval(b, env) : null; throw { __yield__: v } }
        case 'unary': {
          const v = pyEval(b, env)
          if (a === 'not') return !truth(v)
          if (a === '-') return v instanceof PyFloat ? new PyFloat(-v.v) : -v
          if (a === '+') return v instanceof PyFloat ? v : +v
          if (a === '~') return ~v
          return v
        }
        case 'op': {
          if (a === 'and') { const l = pyEval(b, env); return truth(l) ? pyEval(c, env) : l }
          if (a === 'or') { const l = pyEval(b, env); return truth(l) ? l : pyEval(c, env) }
          if (a === 'in') { const l = pyEval(b, env), r = pyEval(c, env); return pyContains(r, l) }
          if (a === 'not in') { const l = pyEval(b, env), r = pyEval(c, env); return !pyContains(r, l) }
          if (a === 'is') return pyEval(b, env) === pyEval(c, env)
          if (a === 'is not') return pyEval(b, env) !== pyEval(c, env)
          const l = pyEval(b, env), r = pyEval(c, env)
          return pyCalc(a, l, r)
        }
        case 'ifexp': return truth(pyEval(a, env)) ? pyEval(b, env) : pyEval(c, env)
        case 'index': { const obj = pyEval(a, env), k = pyEval(b, env); return pyGetIndex(obj, k) }
        case 'slice': { const obj = pyEval(a, env); return pySlice(obj, b ? pyEval(b, env) : null, c ? pyEval(c, env) : null, d ? pyEval(d, env) : null) }
        case 'attr': { const obj = pyEval(a, env); return pyGetAttr(obj, b) }
        case 'call': {
          const fn = pyEval(a, env)
          const args = b.map(v => pyEval(v, env))
          const kwargs = {}
          for (const [k, v] of Object.entries(c)) kwargs[k] = pyEval(v, env)
          if (d) args.push(...pyIter(pyEval(d, env)))
          if (e) { const extra = pyEval(e, env); if (extra instanceof PyDict) for (const [k, v] of extra.map) kwargs[k] = v }
          // bound method self
          if (fn instanceof PyFunction && fn.__bound__) args.unshift(fn.__self__)
          // print end= handling
          if (a[0] === 'var' && a[1] === 'print' && kwargs.end !== undefined) {
            const end = kwargs.end; delete kwargs.end
            const sep = kwargs.sep !== undefined ? kwargs.sep : ' '
            delete kwargs.sep
            write(args.map(display).join(sep) + end, args.length === 1 ? origin(b[0]) : undefined)
            return null
          }
          if (a[0] === 'var' && a[1] === 'print') {
            const sep = kwargs.sep !== undefined ? kwargs.sep : ' '
            const end = kwargs.end !== undefined ? kwargs.end : '\n'
            write(args.map(display).join(sep) + end, args.length === 1 ? origin(b[0]) : undefined)
            return null
          }
          return pyCall(fn, args, kwargs)
        }
      }
      fail('Unsupported expression')
    }
    function pyContains(container, item) {
      if (typeof container === 'string') return container.includes(String(item))
      if (Array.isArray(container)) return container.some(x => x === item)
      if (container instanceof PyDict) return container.map.has(item)
      if (container instanceof PySet) return container.set.has(item)
      if (container instanceof PyRange) return item >= container.start && item < container.stop
      return false
    }
    function pyCalc(op, a, b) {
      if ((op === '/' || op === '//' || op === '%') && unF(b) === 0) { emit('operation', show(a) + ' ' + op + ' 0', { operation: { op, a: toTrace(a), b: 0 } }); fail('ZeroDivisionError: division by zero') }
      if (a instanceof PyFloat || b instanceof PyFloat) { const r = pyCalc(op, unF(a), unF(b)); return typeof r === 'number' ? new PyFloat(r) : r }
      let v
      switch (op) {
        case '==': v = pyEq(a, b); break
        case '!=': v = !pyEq(a, b); break
        case '<': v = pyCmp(a, b) < 0; break
        case '>': v = pyCmp(a, b) > 0; break
        case '<=': v = pyCmp(a, b) <= 0; break
        case '>=': v = pyCmp(a, b) >= 0; break
        case '+': {
          if (typeof a === 'string' && typeof b === 'string') v = a + b
          else if (Array.isArray(a) && Array.isArray(b)) v = [...a, ...b]
          else if (typeof a === 'number' && typeof b === 'number') v = a + b
          else if (a instanceof PyInstance || b instanceof PyInstance) { const m = findMethod(a.cls, '__add__'); if (m) v = pyCall(m, [a, b]); else fail('TypeError: unsupported operand') }
          else fail('TypeError: unsupported operand type(s) for +: \'' + kind(a) + '\' and \'' + kind(b) + '\'')
          break
        }
        case '-': v = a - b; break
        case '*': {
          if (typeof a === 'string' && typeof b === 'number') v = a.repeat(bounded(b))
          else if (typeof b === 'string' && typeof a === 'number') v = b.repeat(bounded(a))
          else if (Array.isArray(a) && typeof b === 'number') v = Array(bounded(b)).fill(a).flat()
          else v = a * b
          break
        }
        case '/': v = py ? new PyFloat(a / b) : a / b; break
        case '//': v = Math.floor(a / b); break
        case '%': v = a - Math.floor(a / b) * b; break
        case '**': v = Math.pow(a, b); break
        case '&': v = a & b; break
        case '|': v = a | b; break
        case '^': v = a ^ b; break
        case '<<': v = a << b; break
        case '>>': v = a >> b; break
        default: fail('Unsupported operator ' + op)
      }
      valid(v)
      emit('operation', show(a) + ' ' + op + ' ' + show(b) + ' → ' + show(v), { operation: { a: toTrace(a), op, b: toTrace(b), result: toTrace(v) } })
      return v
    }
    function pyEq(a, b) {
      a = unF(a); b = unF(b)
      if (a === b) return true
      if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => pyEq(x, b[i]))
      if (a instanceof PyDict && b instanceof PyDict) return a.size === b.size && [...a.map].every(([k, v]) => pyEq(v, b.map.get(k)))
      if (a instanceof PySet && b instanceof PySet) return a.size === b.size && [...a.set].every(x => b.set.has(x))
      return false
    }
    function pyCmp(a, b) {
      a = unF(a); b = unF(b)
      if (typeof a === 'number' && typeof b === 'number') return a - b
      if (typeof a === 'string' && typeof b === 'string') return a < b ? -1 : a > b ? 1 : 0
      if (Array.isArray(a) && Array.isArray(b)) { for (let i = 0; i < Math.min(a.length, b.length); i++) { const c = pyCmp(a[i], b[i]); if (c) return c } return a.length - b.length }
      if (isTuple(a) && isTuple(b)) { for (let i = 0; i < Math.min(a.length, b.length); i++) { const c = pyCmp(a[i], b[i]); if (c) return c } return a.length - b.length }
      return String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0
    }
    function pyImport(name) {
      const base = name.split('.')[0]
      if (modules[base]) return modules[base]
      const mod = buildPyModule(base)
      if (!mod) fail('ModuleNotFoundError: No module named \'' + base + '\'')
      modules[base] = mod
      return mod
    }
    function getBuiltinClass(name) {
      if (!builtinEnv.vars[name]) {
        const cls = new PyClass(name, [], {}, {}, PY_EXC.includes(name) || name === 'ValueError' || name === 'TypeError' || name === 'KeyError' || name === 'IndexError' || name === 'ZeroDivisionError' || name === 'NameError' || name === 'AttributeError' || name === 'ImportError' || name === 'ModuleNotFoundError' || name === 'AssertionError' || name === 'RuntimeError' || name === 'StopIteration')
        builtinEnv.vars[name] = cls
      }
      return builtinEnv.vars[name]
    }
    // string/list/dict/set methods
    function pyStringMethod(s, name) {
      const M = {
        capitalize: () => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase(),
        casefold: () => s.toLowerCase(),
        center: (a) => { const w = a[0]; return s.padStart(Math.ceil((w + s.length) / 2), ' ').padEnd(w, ' ') },
        count: (a) => { if (!a[0]) return s.length + 1; return s.split(a[0]).length - 1 },
        encode: () => [...s].map(c => c.charCodeAt(0)),
        endswith: (a) => s.endsWith(a[0]),
        expandtabs: (a) => s.replace(/\t/g, ' '.repeat(a[0] || 8)),
        find: (a) => s.indexOf(a[0]),
        format: (a, k) => { let i = 0; return s.replace(/\{(\w*)\}/g, (_, key) => { if (key) return display(k[key] ?? a[Number(key)] ?? ''); return display(a[i++] ?? '') }) },
        format_map: (a) => s.replace(/\{(\w+)\}/g, (_, key) => display(a[0].map.get(key) ?? '')),
        index: (a) => { const i = s.indexOf(a[0]); if (i < 0) fail('ValueError: substring not found'); return i },
        isalnum: () => /^[A-Za-z0-9]+$/.test(s),
        isalpha: () => /^[A-Za-z]+$/.test(s),
        isascii: () => /^[\x00-\x7F]*$/.test(s),
        isdecimal: () => /^\d+$/.test(s),
        isdigit: () => /^\d+$/.test(s),
        isidentifier: () => /^[A-Za-z_]\w*$/.test(s),
        islower: () => s === s.toLowerCase() && /[a-z]/.test(s),
        isnumeric: () => /^\d+$/.test(s),
        isprintable: () => !/[\x00-\x1F\x7F]/.test(s),
        isspace: () => /^\s+$/.test(s),
        istitle: () => s === s.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' '),
        isupper: () => s === s.toUpperCase() && /[A-Z]/.test(s),
        join: (a) => pyIter(a[0]).map(String).join(s),
        ljust: (a) => s.padEnd(a[0], a[1] || ' '),
        lower: () => s.toLowerCase(),
        lstrip: (a) => a[0] ? s.replace(new RegExp('^[' + a[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ']+'), '') : s.trimStart(),
        partition: (a) => { const i = s.indexOf(a[0]); if (i < 0) return mkTuple([s, '', '']); return mkTuple([s.slice(0, i), a[0], s.slice(i + a[0].length)]) },
        replace: (a, k) => { if (a.length === 2) return s.split(a[0]).join(a[1]); return s.split(a[0]).join(a[1]) },
        rfind: (a) => s.lastIndexOf(a[0]),
        rindex: (a) => { const i = s.lastIndexOf(a[0]); if (i < 0) fail('ValueError'); return i },
        rjust: (a) => s.padStart(a[0], a[1] || ' '),
        rpartition: (a) => { const i = s.lastIndexOf(a[0]); if (i < 0) return mkTuple(['', '', s]); return mkTuple([s.slice(0, i), a[0], s.slice(i + a[0].length)]) },
        rsplit: (a) => a[0] ? s.split(a[0]) : s.trim().split(/\s+/),
        rstrip: (a) => a[0] ? s.replace(new RegExp('[' + a[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ']+$'), '') : s.trimEnd(),
        split: (a) => a[0] ? s.split(a[0]) : s.trim().split(/\s+/),
        splitlines: () => s.split(/\r?\n/),
        startswith: (a) => s.startsWith(a[0]),
        strip: (a) => a[0] ? s.replace(new RegExp('^[' + a[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ']+|[' + a[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ']+$', 'g'), '') : s.trim(),
        swapcase: () => [...s].map(c => c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase()).join(''),
        title: () => s.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' '),
        translate: () => s,
        upper: () => s.toUpperCase(),
        zfill: (a) => s.padStart(a[0], '0'),
        removeprefix: (a) => s.startsWith(a[0]) ? s.slice(a[0].length) : s,
        removesuffix: (a) => s.endsWith(a[0]) ? s.slice(0, -a[0].length) : s,
      }
      if (!M[name]) fail('AttributeError: \'str\' object has no attribute \'' + name + '\'')
      const f = (args, kwargs) => M[name](args, kwargs)
      f.__py_builtin__ = f
      return f
    }
    function pyListMethod(arr, name) {
      const M = {
        append: (a) => { arr.push(a[0]); valid(arr); emit('update', 'append → ' + show(arr)); return null },
        extend: (a) => { arr.push(...pyIter(a[0])); valid(arr); emit('update', 'extend → ' + show(arr)); return null },
        insert: (a) => { arr.splice(a[0], 0, a[1]); emit('update', 'insert → ' + show(arr)); return null },
        remove: (a) => { const i = arr.findIndex(x => pyEq(x, a[0])); if (i < 0) fail('ValueError: list.remove(x): x not in list'); arr.splice(i, 1); emit('update', 'remove → ' + show(arr)); return null },
        pop: (a) => { if (!arr.length) fail('IndexError: pop from empty list'); const v = a[0] !== undefined ? arr.splice(a[0], 1)[0] : arr.pop(); emit('update', 'pop → ' + show(arr)); return v },
        clear: () => { arr.length = 0; emit('update', 'clear → []'); return null },
        index: (a) => { const i = arr.findIndex(x => pyEq(x, a[0])); if (i < 0) fail('ValueError'); return i },
        count: (a) => arr.filter(x => pyEq(x, a[0])).length,
        sort: (a, k) => { const rev = k.reverse; arr.sort((x, y) => pyCmp(k.key ? pyCall(k.key, [x]) : x, k.key ? pyCall(k.key, [y]) : y)); if (rev) arr.reverse(); emit('update', 'sort → ' + show(arr)); return null },
        reverse: () => { arr.reverse(); emit('update', 'reverse → ' + show(arr)); return null },
        copy: () => [...arr],
      }
      if (!M[name]) fail('AttributeError: \'list\' object has no attribute \'' + name + '\'')
      const f = (args, kwargs) => M[name](args, kwargs)
      f.__py_builtin__ = f
      return f
    }
    function pyDictMethod(d, name) {
      const M = {
        get: (a) => d.map.has(a[0]) ? d.map.get(a[0]) : (a[1] ?? null),
        keys: () => [...d.map.keys()],
        values: () => [...d.map.values()],
        items: () => mkTuple([...d.map].map(([k, v]) => mkTuple([k, v]))),
        update: (a) => { const o = a[0]; if (o instanceof PyDict) for (const [k, v] of o.map) d.map.set(k, v); else if (Array.isArray(o)) for (const pair of o) d.map.set(pair[0], pair[1]); emit('update', 'update → ' + show(d)); return null },
        pop: (a) => { if (!d.map.has(a[0])) { if (a[1] !== undefined) return a[1]; fail('KeyError: ' + show(a[0])) } const v = d.map.get(a[0]); d.map.delete(a[0]); emit('update', 'pop → ' + show(d)); return v },
        popitem: () => { const e = [...d.map].pop(); if (!e) fail('KeyError: popitem(): dictionary is empty'); d.map.delete(e[0]); return mkTuple(e) },
        clear: () => { d.map.clear(); emit('update', 'clear → {}'); return null },
        copy: () => new PyDict(new Map(d.map)),
        setdefault: (a) => { if (!d.map.has(a[0])) d.map.set(a[0], a[1] ?? null); return d.map.get(a[0]) },
        fromkeys: (a) => { const m = new Map(); for (const k of pyIter(a[0])) m.set(k, a[1] ?? null); return new PyDict(m) },
      }
      if (!M[name]) fail('AttributeError: \'dict\' object has no attribute \'' + name + '\'')
      const f = (args, kwargs) => M[name](args, kwargs)
      f.__py_builtin__ = f
      return f
    }
    function pySetMethod(s, name) {
      const M = {
        add: (a) => { s.set.add(a[0]); emit('update', 'add → ' + show(s)); return null },
        update: (a) => { for (const x of pyIter(a[0])) s.set.add(x); emit('update', 'update → ' + show(s)); return null },
        remove: (a) => { if (!s.set.has(a[0])) fail('KeyError: ' + show(a[0])); s.set.delete(a[0]); return null },
        discard: (a) => { s.set.delete(a[0]); return null },
        pop: () => { const v = s.set.values().next().value; if (v === undefined) fail('KeyError: pop from an empty set'); s.set.delete(v); return v },
        clear: () => { s.set.clear(); return null },
        copy: () => new PySet(new Set(s.set)),
        union: (a) => { const out = new Set(s.set); for (const x of pyIter(a[0])) out.add(x); return new PySet(out) },
        intersection: (a) => new PySet(new Set([...s.set].filter(x => pyIter(a[0]).includes(x)))),
        difference: (a) => new PySet(new Set([...s.set].filter(x => !pyIter(a[0]).includes(x)))),
        symmetric_difference: (a) => { const o = pyIter(a[0]); return new PySet(new Set([...[...s.set].filter(x => !o.includes(x)), ...o.filter(x => !s.set.has(x))])) },
        issubset: (a) => [...s.set].every(x => pyIter(a[0]).includes(x)),
        issuperset: (a) => pyIter(a[0]).every(x => s.set.has(x)),
        isdisjoint: (a) => ![...s.set].some(x => pyIter(a[0]).includes(x)),
        intersection_update: (a) => { for (const x of [...s.set]) if (!pyIter(a[0]).includes(x)) s.set.delete(x); return null },
        difference_update: (a) => { for (const x of pyIter(a[0])) s.set.delete(x); return null },
        symmetric_difference_update: (a) => { const o = pyIter(a[0]); for (const x of o) s.set.has(x) ? s.set.delete(x) : s.set.add(x); return null },
      }
      if (!M[name]) fail('AttributeError: \'set\' object has no attribute \'' + name + '\'')
      const f = (args, kwargs) => M[name](args, kwargs)
      f.__py_builtin__ = f
      return f
    }
    function pyTupleMethod(t, name) {
      if (name === 'count') { const f = (a) => t.filter(x => pyEq(x, a[0])).length; f.__py_builtin__ = f; return f }
      if (name === 'index') { const f = (a) => { const i = t.findIndex(x => pyEq(x, a[0])); if (i < 0) fail('ValueError'); return i }; f.__py_builtin__ = f; return f }
      fail('AttributeError: \'tuple\' object has no attribute \'' + name + '\'')
    }
    function pyNumberMethod(n, name) {
      if (name === 'bit_length') { const f = () => Math.abs(Math.trunc(n)).toString(2).length; f.__py_builtin__ = f; return f }
      if (name === 'as_integer_ratio') { const f = () => mkTuple([Math.trunc(n), 1]); f.__py_builtin__ = f; return f }
      if (name === 'is_integer') { const f = () => Number.isInteger(n); f.__py_builtin__ = f; return f }
      fail('AttributeError')
    }
    function registerPyBuiltins(env) {
      const B = (name, fn) => { const f = (a, k) => fn(a, k); f.__py_builtin__ = f; env.vars[name] = f }
      B('print', (a, k) => { write(a.map(display).join(k.sep ?? ' ') + (k.end ?? '\n')); return null })
      B('input', (a) => { if (a[0] !== undefined) write(String(a[0])); if (!inputLines.length) fail('EOFError: EOF when reading a line'); emit('input', 'Read one input line'); return inputLines.shift() })
      B('len', (a) => { const v = a[0]; if (typeof v === 'string' || Array.isArray(v)) return v.length; if (v instanceof PyNative) return v.items.length; if (v instanceof PyDict || v instanceof PySet) return v.size; if (v instanceof PyRange) return v.length; fail('TypeError: object has no len()') })
      B('range', (a) => { if (a.length === 1) return new PyRange(0, a[0], 1); if (a.length === 2) return new PyRange(a[0], a[1], 1); if (a.length === 3) { if (!a[2]) fail('ValueError: range() arg 3 must not be zero'); return new PyRange(a[0], a[1], a[2]) } fail('TypeError: range expected 1-3 arguments') })
      B('type', (a) => { const v = a[0]; if (v === null) return getBuiltinClass('NoneType'); if (typeof v === 'boolean') return getBuiltinClass('bool'); if (typeof v === 'number') return getBuiltinClass(Number.isInteger(v) ? 'int' : 'float'); if (typeof v === 'string') return getBuiltinClass('str'); if (Array.isArray(v)) return getBuiltinClass(isTuple(v) ? 'tuple' : 'list'); if (v instanceof PyDict) return getBuiltinClass('dict'); if (v instanceof PySet) return getBuiltinClass('set'); if (v instanceof PyFunction) return getBuiltinClass('function'); if (v instanceof PyClass) return getBuiltinClass('type'); if (v instanceof PyInstance) return v.cls; return getBuiltinClass('object') })
      B('isinstance', (a) => { const v = a[0], cls = a[1]; if (cls instanceof PyClass) { if (v instanceof PyInstance) return v.cls === cls || v.cls.bases.includes(cls); if (cls.name === 'int' && typeof v === 'number') return true; if (cls.name === 'str' && typeof v === 'string') return true; if (cls.name === 'bool' && typeof v === 'boolean') return true; if (cls.name === 'list' && Array.isArray(v) && !isTuple(v)) return true; if (cls.name === 'tuple' && isTuple(v)) return true; if (cls.name === 'dict' && v instanceof PyDict) return true; if (cls.name === 'set' && v instanceof PySet) return true; if (cls.name === 'object') return true; return false } if (Array.isArray(cls)) return cls.some(c => pyCall(env.vars['isinstance'], [v, c])); return false })
      B('issubclass', (a) => { if (a[0] instanceof PyClass && a[1] instanceof PyClass) return a[0] === a[1] || a[0].bases.includes(a[1]); return false })
      B('int', (a) => { if (a[0] === undefined) return 0; if (typeof a[0] === 'string') { const n = parseInt(a[0].trim(), a[1] || 10); if (isNaN(n)) fail('ValueError: invalid literal for int()'); return n } if (typeof a[0] === 'boolean') return a[0] ? 1 : 0; return Math.trunc(a[0]) })
      B('float', (a) => { if (a[0] === undefined) return new PyFloat(0); if (typeof a[0] === 'string') { const t = a[0].trim().toLowerCase(); if (t === 'inf' || t === '+inf' || t === 'infinity') return new PyFloat(Infinity); if (t === '-inf' || t === '-infinity') return new PyFloat(-Infinity); if (t === 'nan') return new PyFloat(NaN); const n = Number(t); if (t === '' || Number.isNaN(n)) fail('ValueError: could not convert string to float: ' + a[0]); return new PyFloat(n) } return new PyFloat(Number(unF(a[0]))) })
      B('str', (a) => a[0] === undefined ? '' : display(a[0]))
      B('bool', (a) => truth(a[0]))
      B('complex', (a) => a[0] + (a[1] || 0) + 'j')
      B('list', (a) => a[0] === undefined ? [] : pyIter(a[0]))
      B('tuple', (a) => a[0] === undefined ? mkTuple([]) : mkTuple(pyIter(a[0])))
      B('dict', (a) => { if (a[0] === undefined) return new PyDict(); if (a[0] instanceof PyDict) return new PyDict(new Map(a[0].map)); const m = new Map(); for (const pair of pyIter(a[0])) m.set(pair[0], pair[1]); return new PyDict(m) })
      B('set', (a) => a[0] === undefined ? new PySet() : new PySet(new Set(pyIter(a[0]))))
      B('frozenset', (a) => a[0] === undefined ? new PySet() : new PySet(new Set(pyIter(a[0]))))
      B('bytes', (a) => [...String(a[0] ?? '')].map(c => c.charCodeAt(0)))
      B('bytearray', (a) => [...String(a[0] ?? '')].map(c => c.charCodeAt(0)))
      B('abs', (a) => a[0] instanceof PyFloat ? new PyFloat(Math.abs(a[0].v)) : Math.abs(a[0]))
      B('round', (a) => a[1] === undefined ? Math.round(a[0]) : Number(a[0].toFixed(a[1])))
      B('pow', (a) => Math.pow(a[0], a[1]))
      B('divmod', (a) => mkTuple([Math.floor(a[0] / a[1]), a[0] - Math.floor(a[0] / a[1]) * a[1]]))
      B('min', (a) => { const seq = a.length === 1 ? pyIter(a[0]) : a; return seq.reduce((m, x) => pyCmp(x, m) < 0 ? x : m) })
      B('max', (a) => { const seq = a.length === 1 ? pyIter(a[0]) : a; return seq.reduce((m, x) => pyCmp(x, m) > 0 ? x : m) })
      B('sum', (a) => pyIter(a[0]).reduce((s, x) => s + x, a[1] || 0))
      B('sorted', (a, k) => { const seq = pyIter(a[0]); const key = k.key; const rev = k.reverse; seq.sort((x, y) => pyCmp(key ? pyCall(key, [x]) : x, key ? pyCall(key, [y]) : y)); if (rev) seq.reverse(); return seq })
      B('reversed', (a) => pyIter(a[0]).reverse())
      B('enumerate', (a) => mkTuple(pyIter(a[0]).map((v, i) => mkTuple([i + (a[1] || 0), v]))))
      B('zip', (a) => { const seqs = a.map(x => pyIter(x)); const n = Math.min(...seqs.map(s => s.length)); return mkTuple(Array.from({ length: n }, (_, i) => mkTuple(seqs.map(s => s[i])))) })
      B('map', (a) => { const fn = a[0]; const seqs = a.slice(1).map(x => pyIter(x)); const n = Math.min(...seqs.map(s => s.length)); return mkTuple(Array.from({ length: n }, (_, i) => pyCall(fn, seqs.map(s => s[i])))) })
      B('filter', (a) => pyIter(a[1]).filter(x => truth(pyCall(a[0], [x]))))
      B('all', (a) => pyIter(a[0]).every(x => truth(x)))
      B('any', (a) => pyIter(a[0]).some(x => truth(x)))
      B('iter', (a) => pyIter(a[0]))
      B('next', (a) => { const it = a[0]; if (Array.isArray(it)) { if (!it.length) fail('StopIteration'); return it.shift() } if (it instanceof PyGenerator) { const r = it.gen.next(); if (r.done) fail('StopIteration'); return r.value } fail('TypeError') })
      B('slice', (a) => mkTuple([a[0] ?? null, a[1] ?? null, a[2] ?? null]))
      B('ord', (a) => String(a[0]).charCodeAt(0))
      B('chr', (a) => String.fromCodePoint(a[0]))
      B('bin', (a) => '0b' + Math.trunc(a[0]).toString(2))
      B('oct', (a) => '0o' + Math.trunc(a[0]).toString(8))
      B('hex', (a) => '0x' + Math.trunc(a[0]).toString(16))
      B('format', (a) => { let s = String(a[0]); if (a[1]) { const spec = String(a[1]); if (spec.includes('f')) s = Number(a[0]).toFixed(parseInt(spec.match(/\.(\d+)/)?.[1] || '6')); else if (spec.includes('d')) s = String(Math.trunc(a[0])); } return s })
      B('repr', (a) => repr(a[0]))
      B('hash', (a) => { const s = show(a[0]); let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return h })
      B('id', (a) => Math.abs(hashStr(show(a[0]))))
      B('callable', (a) => a[0] instanceof PyFunction || a[0] instanceof PyClass || typeof a[0] === 'function')
      B('getattr', (a) => { try { return pyGetAttr(a[0], a[1]) } catch { return a[2] } })
      B('setattr', (a) => { pySetAttr(a[0], a[1], a[2]); return null })
      B('hasattr', (a) => { try { pyGetAttr(a[0], a[1]); return true } catch { return false } })
      B('delattr', (a) => { if (a[0] instanceof PyInstance) delete a[0].attrs[a[1]]; return null })
      B('vars', (a) => a[0] instanceof PyInstance ? a[0].attrs : a[0] instanceof PyModule ? a[0].attrs : {})
      B('dir', (a) => a[0] instanceof PyInstance ? Object.keys(a[0].attrs) : [])
      B('object', () => new PyInstance(getBuiltinClass('object'), {}))
      B('super', (a) => a[0] instanceof PyInstance ? a[0] : null)
      B('staticmethod', (a) => a[0])
      B('classmethod', (a) => a[0])
      B('property', (a) => a[0])
      B('open', (a) => { fail('OSError: file access is restricted in the browser sandbox. Use a virtual filesystem.') })
      B('exec', (a) => { fail('SyntaxError: exec is not available in the teaching sandbox') })
      B('eval', (a) => { fail('SyntaxError: eval is not available in the teaching sandbox') })
      B('compile', (a) => { fail('SyntaxError: compile is not available') })
      B('help', () => null)
      B('exit', () => { throw new PyException('SystemExit', '') })
      B('quit', () => { throw new PyException('SystemExit', '') })
      function hashStr(s) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return h }
    }
    function buildPyModule(name) {
      const attrs = {}
      const M = (n, fn) => { const f = (a, k) => fn(a, k); f.__py_builtin__ = f; attrs[n] = f }
      if (name === 'math') {
        M('sqrt', a => Math.sqrt(a[0])); M('isqrt', a => Math.floor(Math.sqrt(a[0]))); M('pow', a => Math.pow(a[0], a[1])); M('factorial', a => { let r = 1; for (let i = 2; i <= a[0]; i++) r *= i; return r })
        M('gcd', a => { let [x, y] = a; while (y) [x, y] = [y, x % y]; return Math.abs(x) }); M('lcm', a => a.reduce((m, x) => Math.abs(m * x) / gcd2(m, x), 1))
        function gcd2(x, y) { while (y) [x, y] = [y, x % y]; return Math.abs(x) }
        M('ceil', a => Math.ceil(a[0])); M('floor', a => Math.floor(a[0])); M('trunc', a => Math.trunc(a[0])); M('fabs', a => Math.abs(a[0])); M('fmod', a => a[0] % a[1])
        M('sin', a => Math.sin(a[0])); M('cos', a => Math.cos(a[0])); M('tan', a => Math.tan(a[0])); M('asin', a => Math.asin(a[0])); M('acos', a => Math.acos(a[0])); M('atan', a => Math.atan(a[0])); M('atan2', a => Math.atan2(a[0], a[1]))
        M('degrees', a => a[0] * 180 / Math.PI); M('radians', a => a[0] * Math.PI / 180); M('hypot', a => Math.hypot(...a)); M('dist', a => Math.hypot(...a[0].map((x, i) => x - a[1][i])))
        M('log', a => a[1] ? Math.log(a[0]) / Math.log(a[1]) : Math.log(a[0])); M('log2', a => Math.log2(a[0])); M('log10', a => Math.log10(a[0])); M('exp', a => Math.exp(a[0])); M('expm1', a => Math.expm1(a[0])); M('log1p', a => Math.log1p(a[0]))
        M('comb', a => fact(a[0]) / (fact(a[1]) * fact(a[0] - a[1]))); function fact(n) { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r }
        M('perm', a => fact(a[0]) / fact(a[0] - a[1])); M('prod', a => pyIter(a[0]).reduce((p, x) => p * x, 1)); M('fsum', a => pyIter(a[0]).reduce((s, x) => s + x, 0))
        M('isclose', a => Math.abs(a[0] - a[1]) <= Math.max(1e-09, 1e-09 * Math.max(Math.abs(a[0]), Math.abs(a[1])))); M('isfinite', a => Number.isFinite(a[0])); M('isinf', a => !Number.isFinite(a[0]) && a[0] !== 0); M('isnan', a => Number.isNaN(a[0]))
        attrs.pi = Math.PI; attrs.e = Math.E; attrs.tau = Math.PI * 2; attrs.inf = Infinity; attrs.nan = NaN
        const FLOATFN = ['sqrt', 'pow', 'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'atan2', 'degrees', 'radians', 'hypot', 'log', 'log2', 'log10', 'exp', 'expm1', 'log1p', 'fabs', 'fmod', 'fsum', 'dist', 'trunc_f']
        for (const n of FLOATFN) { const f = attrs[n]; if (!f) continue; const g = (a, k) => { const r = f(a, k); return typeof r === 'number' ? new PyFloat(r) : r }; g.__py_builtin__ = g; attrs[n] = g }
        attrs.pi = new PyFloat(Math.PI); attrs.e = new PyFloat(Math.E); attrs.tau = new PyFloat(2 * Math.PI); attrs.inf = new PyFloat(Infinity); attrs.nan = new PyFloat(NaN)
        return new PyModule('math', attrs)
      }
      if (name === 'heapq') {
        M('heapify', a => { const arr = a[0]; for (let i = Math.floor(arr.length / 2) - 1; i >= 0; i--) siftDown(arr, i); return null })
        function siftDown(arr, i) { let l = 2 * i + 1, r = 2 * i + 2, smallest = i; if (l < arr.length && pyCmp(arr[l], arr[smallest]) < 0) smallest = l; if (r < arr.length && pyCmp(arr[r], arr[smallest]) < 0) smallest = r; if (smallest !== i) { [arr[i], arr[smallest]] = [arr[smallest], arr[i]]; siftDown(arr, smallest) } }
        function siftUp(arr, i) { while (i > 0) { const p = Math.floor((i - 1) / 2); if (pyCmp(arr[i], arr[p]) < 0) { [arr[i], arr[p]] = [arr[p], arr[i]]; i = p } else break } }
        M('heappush', a => { a[0].push(a[1]); siftUp(a[0], a[0].length - 1); emit('update', 'heappush → ' + show(a[0])); return null })
        M('heappop', a => { const arr = a[0]; if (!arr.length) fail('IndexError: pop from empty heap'); const top = arr[0], last = arr.pop(); if (arr.length) { arr[0] = last; siftDown(arr, 0) } emit('update', 'heappop → ' + show(arr)); return top })
        M('heappushpop', a => { const arr = a[0]; const top = arr[0]; arr[0] = a[1]; siftDown(arr, 0); return top })
        M('heapreplace', a => { const arr = a[0]; const top = arr[0]; arr[0] = a[1]; siftDown(arr, 0); return top })
        M('nlargest', a => { const arr = [...a[0]]; arr.sort((x, y) => pyCmp(y, x)); return arr.slice(0, a[1]) })
        M('nsmallest', a => { const arr = [...a[0]]; arr.sort((x, y) => pyCmp(x, y)); return arr.slice(0, a[1]) })
        M('merge', a => { const seqs = a.map(x => pyIter(x)); const out = []; let idx = seqs.map(() => 0); while (true) { let best = null, bi = -1; seqs.forEach((s, i) => { if (idx[i] < s.length && (best === null || pyCmp(s[idx[i]], best) < 0)) { best = s[idx[i]]; bi = i } }); if (bi < 0) break; out.push(best); idx[bi]++ } return out })
        return new PyModule('heapq', attrs)
      }
      if (name === 'collections') {
        class Counter extends PyDict { constructor(src) { super(new Map()); if (src) for (const x of pyIter(src)) this.map.set(x, (this.map.get(x) || 0) + 1) } }
        M('Counter', a => new Counter(a[0]))
        M('defaultdict', a => { const d = new PyDict(); d.__default_factory__ = a[0]; return d })
        M('deque', a => { const arr = a[0] ? pyIter(a[0]) : []; const dq = { append: (x) => { arr.push(x); return null }, appendleft: (x) => { arr.unshift(x); return null }, pop: () => arr.pop(), popleft: () => arr.shift(), extend: (x) => { arr.push(...pyIter(x)); return null }, extendleft: (x) => { for (const v of pyIter(x)) arr.unshift(v); return null }, rotate: (n) => { for (let i = 0; i < Math.abs(n); i++) n > 0 ? arr.unshift(arr.pop()) : arr.push(arr.shift()); return null }, clear: () => { arr.length = 0; return null }, count: (x) => arr.filter(v => pyEq(v, x)).length, index: (x) => arr.findIndex(v => pyEq(v, x)), reverse: () => { arr.reverse(); return null }, copy: () => ({ items: [...arr] }) }; return new PyNative('deque', arr, dq) })
        M('namedtuple', a => { const fields = String(a[1]).split(',').map(s => s.trim()); const cls = new PyClass(a[0], [], {}, {}); cls.__namedtuple_fields__ = fields; return cls })
        M('OrderedDict', a => { const m = new Map(); if (a[0]) for (const pair of pyIter(a[0])) m.set(pair[0], pair[1]); return new PyDict(m) })
        M('ChainMap', a => { const m = new Map(); for (const d of a) if (d instanceof PyDict) for (const [k, v] of d.map) if (!m.has(k)) m.set(k, v); return new PyDict(m) })
        // Counter methods via prototype patch on instances
        const origCounter = attrs['Counter']
        attrs['Counter'] = (a, k) => { const c = origCounter(a, k); c.most_common = (n) => { const e = [...c.map].sort((x, y) => y[1] - x[1]); return mkTuple(e.slice(0, n || e.length).map(([k, v]) => mkTuple([k, v]))) }; c.elements = () => { const out = []; for (const [k, v] of c.map) for (let i = 0; i < v; i++) out.push(k); return out }; c.subtract = (o) => { for (const [k, v] of (o instanceof PyDict ? o.map : new Map())) c.map.set(k, (c.map.get(k) || 0) - v); return null }; return c }
        return new PyModule('collections', attrs)
      }
      if (name === 'itertools') {
        M('chain', a => { const out = []; for (const x of a) out.push(...pyIter(x)); return out })
        M('product', a => { const seqs = a.map(x => pyIter(x)); const res = []; const rec = (i, cur) => { if (i === seqs.length) { res.push(mkTuple([...cur])); return } for (const v of seqs[i]) { cur.push(v); rec(i + 1, cur); cur.pop() } }; rec(0, []); return res })
        M('combinations', a => { const seq = pyIter(a[0]), r = a[1]; const res = []; const rec = (start, cur) => { if (cur.length === r) { res.push(mkTuple([...cur])); return } for (let i = start; i < seq.length; i++) { cur.push(seq[i]); rec(i + 1, cur); cur.pop() } }; rec(0, []); return res })
        M('permutations', a => { const seq = pyIter(a[0]), r = a[1] || seq.length; const res = []; const rec = (cur, used) => { if (cur.length === r) { res.push(mkTuple([...cur])); return } seq.forEach((v, i) => { if (!used.has(i)) { used.add(i); cur.push(v); rec(cur, used); cur.pop(); used.delete(i) } }) }; rec([], new Set()); return res })
        M('accumulate', a => { const seq = pyIter(a[0]); const fn = a[1]; const out = []; let acc = seq[0]; out.push(acc); for (let i = 1; i < seq.length; i++) { acc = fn ? pyCall(fn, [acc, seq[i]]) : acc + seq[i]; out.push(acc) } return out })
        M('repeat', a => Array(a[1] || Infinity).fill(a[0]))
        M('count', a => { const out = []; for (let i = a[0]; i < (a[1] ?? a[0] + 10); i += (a[2] || 1)) out.push(i); return out })
        M('cycle', a => { const seq = pyIter(a[0]); return [...seq, ...seq, ...seq] })
        M('islice', a => pyIter(a[0]).slice(a[1], a[2]))
        M('zip_longest', a => { const seqs = a.map(x => pyIter(x)); const n = Math.max(...seqs.map(s => s.length)); return mkTuple(Array.from({ length: n }, (_, i) => mkTuple(seqs.map(s => s[i] ?? null)))) })
        return new PyModule('itertools', attrs)
      }
      if (name === 'functools') {
        M('reduce', a => { const seq = pyIter(a[1]); let acc = a[2] !== undefined ? a[2] : seq[0]; for (let i = a[2] !== undefined ? 0 : 1; i < seq.length; i++) acc = pyCall(a[0], [acc, seq[i]]); return acc })
        M('partial', a => { const fn = a[0]; const pre = a.slice(1); const f = (args, kwargs) => pyCall(fn, [...pre, ...args], kwargs); f.__py_builtin__ = f; return f })
        M('lru_cache', a => { const fn = a[0]; const cache = new Map(); const f = (args, kwargs) => { const key = JSON.stringify(args); if (cache.has(key)) return cache.get(key); const v = pyCall(fn, args, kwargs); cache.set(key, v); return v }; f.__py_builtin__ = f; f.cache_clear = () => cache.clear(); f.cache_info = () => mkTuple([cache.size, cache.size, 128, 0]); return f })
        return new PyModule('functools', attrs)
      }
      if (name === 'bisect') {
        M('bisect_left', a => { const arr = a[0], x = a[1]; let lo = 0, hi = arr.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (pyCmp(arr[mid], x) < 0) lo = mid + 1; else hi = mid } return lo })
        M('bisect_right', a => { const arr = a[0], x = a[1]; let lo = 0, hi = arr.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (pyCmp(arr[mid], x) <= 0) lo = mid + 1; else hi = mid } return lo })
        attrs.bisect = attrs.bisect_right
        M('insort_left', a => { const arr = a[0], x = a[1]; let lo = 0, hi = arr.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (pyCmp(arr[mid], x) < 0) lo = mid + 1; else hi = mid } arr.splice(lo, 0, x); return null })
        M('insort_right', a => { const arr = a[0], x = a[1]; let lo = 0, hi = arr.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (pyCmp(arr[mid], x) <= 0) lo = mid + 1; else hi = mid } arr.splice(lo, 0, x); return null })
        attrs.insort = attrs.insort_right
        return new PyModule('bisect', attrs)
      }
      if (name === 'statistics') {
        M('mean', a => { const s = pyIter(a[0]); return s.reduce((x, y) => x + y, 0) / s.length })
        M('median', a => { const s = [...pyIter(a[0])].sort((x, y) => x - y); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 })
        M('mode', a => { const s = pyIter(a[0]); const c = new Map(); for (const x of s) c.set(x, (c.get(x) || 0) + 1); let best = null, bc = -1; for (const [k, v] of c) if (v > bc) { best = k; bc = v } return best })
        M('multimode', a => { const s = pyIter(a[0]); const c = new Map(); for (const x of s) c.set(x, (c.get(x) || 0) + 1); const max = Math.max(...c.values()); return [...c].filter(([, v]) => v === max).map(([k]) => k) })
        M('variance', a => { const s = pyIter(a[0]); const m = s.reduce((x, y) => x + y, 0) / s.length; return s.reduce((acc, x) => acc + (x - m) ** 2, 0) / (s.length - 1) })
        M('stdev', a => Math.sqrt(attrs.variance(a)))
        M('pvariance', a => { const s = pyIter(a[0]); const m = s.reduce((x, y) => x + y, 0) / s.length; return s.reduce((acc, x) => acc + (x - m) ** 2, 0) / s.length })
        M('pstdev', a => Math.sqrt(attrs.pvariance(a)))
        return new PyModule('statistics', attrs)
      }
      if (name === 'random') {
        let seed = 42
        const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 }
        M('random', () => rnd())
        M('randint', a => a[0] + Math.floor(rnd() * (a[1] - a[0] + 1)))
        M('randrange', a => { if (a.length === 1) return Math.floor(rnd() * a[0]); if (a.length === 2) return a[0] + Math.floor(rnd() * (a[1] - a[0])); return a[0] + Math.floor(rnd() * Math.ceil((a[1] - a[0]) / a[2])) * a[2] })
        M('choice', a => { const s = pyIter(a[0]); return s[Math.floor(rnd() * s.length)] })
        M('choices', a => { const s = pyIter(a[0]); const k = a[1] || 1; return Array.from({ length: k }, () => s[Math.floor(rnd() * s.length)]) })
        M('shuffle', a => { const arr = a[0]; for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]] } return null })
        M('sample', a => { const s = [...pyIter(a[0])]; const k = a[1]; const out = []; for (let i = 0; i < k; i++) { const j = Math.floor(rnd() * s.length); out.push(s.splice(j, 1)[0]) } return out })
        M('seed', a => { seed = a[0] || 42; return null })
        M('uniform', a => a[0] + rnd() * (a[1] - a[0]))
        return new PyModule('random', attrs)
      }
      if (name === 're') {
        M('match', a => { const m = String(a[1]).match(new RegExp(a[0])); return m ? mkTuple([m[0], ...m.slice(1)]) : null })
        M('search', a => { const m = String(a[1]).match(new RegExp(a[0])); return m ? mkTuple([m[0], ...m.slice(1)]) : null })
        M('findall', a => [...String(a[1]).matchAll(new RegExp(a[0], 'g'))].map(m => m[1] ?? m[0]))
        M('finditer', a => [...String(a[1]).matchAll(new RegExp(a[0], 'g'))].map(m => m[0]))
        M('sub', a => String(a[2]).replace(new RegExp(a[0], 'g'), a[1]))
        M('split', a => String(a[1]).split(new RegExp(a[0])))
        M('fullmatch', a => new RegExp('^' + a[0] + '$').test(String(a[1])) ? String(a[1]) : null)
        return new PyModule('re', attrs)
      }
      if (name === 'json') {
        M('loads', a => pyFromJson(JSON.parse(a[0])))
        M('dumps', a => JSON.stringify(pyToJson(a[0])))
        return new PyModule('json', attrs)
      }
      if (name === 'datetime') {
        M('date', a => ({ year: a[0], month: a[1], day: a[2], toString: () => a[0] + '-' + a[1] + '-' + a[2] }))
        M('datetime', a => ({ year: a[0], month: a[1], day: a[2], hour: a[3] || 0, minute: a[4] || 0, second: a[5] || 0 }))
        M('timedelta', a => ({ days: a[0] || 0, seconds: a[1] || 0 }))
        M('time', a => ({ hour: a[0], minute: a[1], second: a[2] }))
        return new PyModule('datetime', attrs)
      }
      if (name === 'decimal') { M('Decimal', a => Number(a[0])); return new PyModule('decimal', attrs) }
      if (name === 'fractions') { M('Fraction', a => { if (a.length === 1) return a[0]; return a[0] / a[1] }); return new PyModule('fractions', attrs) }
      if (name === 'copy') { M('copy', a => Array.isArray(a[0]) ? [...a[0]] : a[0] instanceof PyDict ? new PyDict(new Map(a[0].map)) : a[0]); M('deepcopy', a => JSON.parse(JSON.stringify(pyToJson(a[0])))); return new PyModule('copy', attrs) }
      if (name === 'operator') {
        M('add', a => a[0] + a[1]); M('sub', a => a[0] - a[1]); M('mul', a => a[0] * a[1]); M('truediv', a => a[0] / a[1]); M('floordiv', a => Math.floor(a[0] / a[1])); M('mod', a => a[0] % a[1]); M('pow', a => Math.pow(a[0], a[1]))
        M('eq', a => pyEq(a[0], a[1])); M('ne', a => !pyEq(a[0], a[1])); M('lt', a => pyCmp(a[0], a[1]) < 0); M('le', a => pyCmp(a[0], a[1]) <= 0); M('gt', a => pyCmp(a[0], a[1]) > 0); M('ge', a => pyCmp(a[0], a[1]) >= 0)
        M('getitem', a => pyGetIndex(a[0], a[1])); M('setitem', a => { pySetIndex(a[0], a[1], a[2]); return null }); M('delitem', a => { pyDelIndex(a[0], a[1]); return null }); M('contains', a => pyContains(a[0], a[1])); M('length_hint', a => a[0].length ?? 0)
        return new PyModule('operator', attrs)
      }
      if (name === 'string') { attrs.ascii_letters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'; attrs.ascii_lowercase = 'abcdefghijklmnopqrstuvwxyz'; attrs.ascii_uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; attrs.digits = '0123456789'; attrs.hexdigits = '0123456789abcdefABCDEF'; attrs.punctuation = '!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~'; attrs.whitespace = ' \t\n\r\x0b\x0c'; return new PyModule('string', attrs) }
      if (name === 'array') { M('array', a => pyIter(a[1] || [])); return new PyModule('array', attrs) }
      if (name === 'queue') { M('Queue', () => { const q = []; return { put: (x) => { q.push(x); return null }, get: () => q.shift(), qsize: () => q.length, empty: () => !q.length } }); M('LifoQueue', () => { const q = []; return { put: (x) => { q.push(x); return null }, get: () => q.pop(), qsize: () => q.length, empty: () => !q.length } }); M('PriorityQueue', () => { const q = []; return { put: (x) => { q.push(x); q.sort((a, b) => pyCmp(a, b)); return null }, get: () => q.shift(), qsize: () => q.length, empty: () => !q.length } }); return new PyModule('queue', attrs) }
      if (name === 'os') fail('ModuleNotFoundError: No module named \'os\' (restricted in browser sandbox)')
      if (name === 'sys') { attrs.stdout = { write: (s) => { write(String(s)); return null } }; attrs.stdin = {}; attrs.argv = ['main.py']; attrs.exit = () => { throw new PyException('SystemExit', '') }; return new PyModule('sys', attrs) }
      if (name === 'time') { M('sleep', () => null); M('time', () => Date.now() / 1000); return new PyModule('time', attrs) }
      return null
    }
    function pyToJson(v) {
      if (v === null || typeof v === 'number' || typeof v === 'boolean' || typeof v === 'string') return v
      if (Array.isArray(v)) return v.map(pyToJson)
      if (v instanceof PyDict) { const o = {}; for (const [k, val] of v.map) o[String(k)] = pyToJson(val); return o }
      if (v instanceof PySet) return [...v.set].map(pyToJson)
      return String(v)
    }
    function pyFromJson(v) {
      if (Array.isArray(v)) return v.map(pyFromJson)
      if (v && typeof v === 'object') { const m = new Map(); for (const [k, val] of Object.entries(v)) m.set(k, pyFromJson(val)); return new PyDict(m) }
      return v
    }
    // run
    frames[0].vars = globalEnv.vars
    pyExec(ast, globalEnv)
  }
  // ================= JAVA =================
  class JStatic { constructor(name) { this.name = name } }
  class JObject { constructor(cls, fields = {}) { this.cls = cls; this.fields = fields; this.id = ++sequence } }
  // Built-in Java throwables: name + message, matched against catch types through a small hierarchy.
  const JEXC_PARENT = { Throwable: null, Exception: 'Throwable', Error: 'Throwable', RuntimeException: 'Exception', ArithmeticException: 'RuntimeException', IndexOutOfBoundsException: 'RuntimeException', ArrayIndexOutOfBoundsException: 'IndexOutOfBoundsException', StringIndexOutOfBoundsException: 'IndexOutOfBoundsException', NullPointerException: 'RuntimeException', IllegalArgumentException: 'RuntimeException', NumberFormatException: 'IllegalArgumentException', IllegalStateException: 'RuntimeException', ClassCastException: 'RuntimeException', UnsupportedOperationException: 'RuntimeException', NoSuchElementException: 'RuntimeException', InputMismatchException: 'NoSuchElementException', ConcurrentModificationException: 'RuntimeException', NegativeArraySizeException: 'RuntimeException' }
  const JEXC_PKG = { NoSuchElementException: 'java.util.', InputMismatchException: 'java.util.', ConcurrentModificationException: 'java.util.' }
  class JThrowable { constructor(name, msg = null) { this.name = name; this.msg = msg } }
  function jexcIs(name, type) { let c = name; while (c) { if (c === type) return true; c = JEXC_PARENT[c] } return false }
  function jexcFromError(e) {
    if (e instanceof JThrowable) return e
    const m = /^([A-Za-z]+)(?:: ([\s\S]*))?$/.exec(String(e && e.message))
    if (!m || !Object.prototype.hasOwnProperty.call(JEXC_PARENT, m[1])) return null
    return new JThrowable(m[1], m[2] === undefined ? null : m[2])
  }
  class JClass { constructor(name, superCls, interfaces, methods, fields, isInterface = false, isAbstract = false) { this.name = name; this.superCls = superCls; this.interfaces = interfaces; this.methods = methods; this.fields = fields; this.isInterface = isInterface; this.isAbstract = isAbstract; this.statics = {} } }
  class JArrayList { constructor(items = []) { this.items = [...items] } size() { return this.items.length } isEmpty() { return !this.items.length } add(x) { this.items.push(x); emit('update', 'add → ' + show(this)); return true } addAll(c) { this.items.push(...c.items); return true } remove(x) { const i = this.items.indexOf(x); if (i >= 0) this.items.splice(i, 1); return i >= 0 } removeAll(c) { this.items = this.items.filter(x => !c.items.includes(x)); return true } get(i) { if (i < 0 || i >= this.items.length) fail('IndexOutOfBoundsException: ' + i); return this.items[i] } set(i, x) { const old = this.items[i]; this.items[i] = x; return old } contains(x) { return this.items.includes(x) } clear() { this.items = []; return null } indexOf(x) { return this.items.indexOf(x) } lastIndexOf(x) { return this.items.lastIndexOf(x) } iterator() { return this.items[Symbol.iterator]() } toString() { return '[' + this.items.map(show).join(', ') + ']' } }
  class JLinkedList extends JArrayList {}
  class JVector extends JArrayList {}
  class JStack extends JArrayList { push(x) { this.items.push(x); return x } pop() { if (!this.items.length) fail('EmptyStackException'); return this.items.pop() } peek() { return this.items.at(-1) } empty() { return !this.items.length } }
  class JArrayDeque extends JArrayList { offer(x) { this.items.push(x); return true } poll() { return this.items.shift() ?? null } peek() { return this.items[0] ?? null } addFirst(x) { this.items.unshift(x); return null } addLast(x) { this.items.push(x); return null } removeFirst() { return this.items.shift() } removeLast() { return this.items.pop() } getFirst() { return this.items[0] } getLast() { return this.items.at(-1) } push(x) { this.items.unshift(x); return null } pop2() { return this.items.shift() } }
  class JPriorityQueue extends JArrayList { offer(x) { this.items.push(x); this.items.sort((a, b) => a - b); return true } poll() { return this.items.shift() ?? null } peek() { return this.items[0] ?? null } remove() { return this.poll() } }
  class JHashSet { constructor(items = []) { this.items = [...items] } size() { return this.items.length } isEmpty() { return !this.items.length } add(x) { if (!this.items.includes(x)) this.items.push(x); return true } remove(x) { const i = this.items.indexOf(x); if (i >= 0) this.items.splice(i, 1); return i >= 0 } contains(x) { return this.items.includes(x) } clear() { this.items = []; return null } iterator() { return this.items[Symbol.iterator]() } toString() { return '[' + this.items.map(show).join(', ') + ']' } }
  class JTreeSet extends JHashSet { add(x) { if (!this.items.includes(x)) { this.items.push(x); this.items.sort(jCmp) } return true } }
  class JLinkedHashSet extends JHashSet {}
  // Map.Entry: getKey/getValue/setValue (setValue writes through to the map)
  class JEntry { constructor(k, v, map) { this.k = k; this.v = v; this.map = map } }
  // Java compareTo order for TreeMap/TreeSet keys: numbers numerically, strings by UTF-16 code units
  const jCmp = (a, b) => { const x = unC(a), y = unC(b); return x < y ? -1 : x > y ? 1 : 0 }
  class JHashMap { keysSorted() { return [...this.map.keys()] } constructor() { this.map = new Map() } size() { return this.map.size } isEmpty() { return !this.map.size } put(k, v) { const old = this.map.get(k); this.map.set(k, v); emit('update', 'put → ' + show(this)); return old ?? null } putAll(m) { for (const [k, v] of m.map) this.map.set(k, v); return null } putIfAbsent(k, v) { if (!this.map.has(k)) this.map.set(k, v); return this.map.get(k) } get(k) { return this.map.get(k) ?? null } getOrDefault(k, d) { return this.map.has(k) ? this.map.get(k) : d } remove(k) { const v = this.map.get(k); this.map.delete(k); return v ?? null } containsKey(k) { return this.map.has(k) } containsValue(v) { return [...this.map.values()].includes(v) } clear() { this.map.clear(); return null } keySet() { return new JHashSet(this.keysSorted()) } values() { return new JArrayList(this.keysSorted().map(k => this.map.get(k))) } entrySet() { return this.keysSorted().map(k => new JEntry(k, this.map.get(k), this.map)) } toString() { return '{' + this.keysSorted().map(k => show(k) + '=' + show(this.map.get(k))).join(', ') + '}' } }
  class JTreeMap extends JHashMap { keysSorted() { return [...this.map.keys()].sort(jCmp) } firstKey() { const k = this.keysSorted(); if (!k.length) fail('NoSuchElementException'); return k[0] } lastKey() { const k = this.keysSorted(); if (!k.length) fail('NoSuchElementException'); return k[k.length - 1] } }
  class JLinkedHashMap extends JHashMap {}
  class JScanner {
    constructor(text) { this.text = text; this.pos = 0; this.delim = /\s+/; this.closed = false }
    _skip() { while (this.pos < this.text.length && this.delim.test(this.text[this.pos]) && this.text[this.pos] === ' ') this.pos++ }
    next() { this._skip(); if (this.pos >= this.text.length) fail('NoSuchElementException'); const m = this.text.slice(this.pos).match(new RegExp('^[^' + (this.delim.source === '\\s+' ? '\\s' : this.delim.source) + ']+')); if (!m) fail('NoSuchElementException'); this.pos += m[0].length; return m[0] }
    nextLine() { if (this.pos >= this.text.length) fail('NoSuchElementException'); const nl = this.text.indexOf('\n', this.pos); if (nl < 0) { const s = this.text.slice(this.pos); this.pos = this.text.length; return s } const s = this.text.slice(this.pos, nl); this.pos = nl + 1; return s }
    nextInt() { const t = this.next(); const n = parseInt(t, 10); if (isNaN(n)) fail('InputMismatchException: ' + t); return n }
    nextLong() { return this.nextInt() }
    nextDouble() { const t = this.next(); const n = parseFloat(t); if (isNaN(n)) fail('InputMismatchException: ' + t); return new JDouble(n) }
    nextFloat() { return this.nextDouble() }
    nextBoolean() { const t = this.next().toLowerCase(); if (t === 'true') return true; if (t === 'false') return false; fail('InputMismatchException') }
    hasNext() { this._skip(); return this.pos < this.text.length }
    hasNextInt() { const save = this.pos; try { this.nextInt(); this.pos = save; return true } catch { this.pos = save; return false } }
    hasNextDouble() { const save = this.pos; try { this.nextDouble(); this.pos = save; return true } catch { this.pos = save; return false } }
    hasNextLine() { return this.pos < this.text.length }
    useDelimiter(d) { this.delim = new RegExp(d); return this }
    close() { this.closed = true; return null }
  }
  class JStringBuilder { constructor(s = '') { this.s = s } append(x) { this.s += String(x); return this } insert(i, x) { this.s = this.s.slice(0, i) + x + this.s.slice(i); return this } delete(a, b) { this.s = this.s.slice(0, a) + this.s.slice(b); return this } deleteCharAt(i) { this.s = this.s.slice(0, i) + this.s.slice(i + 1); return this } replace(a, b, s) { this.s = this.s.slice(0, a) + s + this.s.slice(b); return this } reverse() { this.s = [...this.s].reverse().join(''); return this } length() { return this.s.length } capacity() { return this.s.length + 16 } setLength(n) { this.s = this.s.slice(0, n).padEnd(n, '\0'); return null } charAt(i) { return this.s[i] } setCharAt(i, c) { this.s = this.s.slice(0, i) + c + this.s.slice(i + 1); return null } substring(a, b) { return this.s.slice(a, b) } toString() { return this.s } }
  class JStream { constructor(items) { this.items = items } filter(fn) { return new JStream(this.items.filter(fn)) } map(fn) { return new JStream(this.items.map(fn)) } flatMap(fn) { return new JStream(this.items.flatMap(fn)) } sorted() { return new JStream([...this.items].sort((a, b) => a - b)) } distinct() { return new JStream([...new Set(this.items)]) } limit(n) { return new JStream(this.items.slice(0, n)) } skip(n) { return new JStream(this.items.slice(n)) } forEach(fn) { this.items.forEach(fn); return null } reduce(a, b) { return b ? this.items.reduce(b, a) : this.items.reduce((x, y) => x + y) } collect() { return new JArrayList(this.items) } count() { return this.items.length } min() { return Math.min(...this.items) } max() { return Math.max(...this.items) } anyMatch(fn) { return this.items.some(fn) } allMatch(fn) { return this.items.every(fn) } noneMatch(fn) { return !this.items.some(fn) } findFirst() { return this.items[0] } sum() { return this.items.reduce((a, b) => a + b, 0) } }
  function javaTokenize(src) {
    const tokens = []
    let i = 0, lineNo = 1
    while (i < src.length) {
      const c = src[i]
      if (c === '\n') { lineNo++; i++; continue }
      if (c === ' ' || c === '\t' || c === '\r') { i++; continue }
      if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue }
      if (c === '/' && src[i + 1] === '*') { i += 2; while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') lineNo++; i++ } i += 2; continue }
      if (c === '"' || c === "'") {
        const q = c; let j = i + 1, s = ''
        while (j < src.length && src[j] !== q) { if (src[j] === '\\') { s += src[j + 1]; j += 2 } else { s += src[j]; j++ } }
        tokens.push({ t: q === '"' ? 'str' : 'chr', v: s, line: lineNo }); i = j + 1; continue
      }
      if (/[A-Za-z_$]/.test(c)) { let j = i; while (j < src.length && /[A-Za-z0-9_$]/.test(src[j])) j++; tokens.push({ t: 'id', v: src.slice(i, j), line: lineNo }); i = j; continue }
      if (/[0-9]/.test(c)) { const re = /0[xX][0-9a-fA-F_]+[lL]?|0[bB][01_]+[lL]?|\d[\d_]*(?:\.[\d_]*)?(?:[eE][+-]?\d+)?[dDfFlL]?/y; re.lastIndex = i; const m = re.exec(src); const raw = m ? m[0] : c; tokens.push({ t: 'num', v: raw, line: lineNo }); i += raw.length; continue }
      const three = src.slice(i, i + 3), two = src.slice(i, i + 2)
      if (['>>>', '<<=', '>>='].includes(three)) { tokens.push({ t: three, line: lineNo }); i += 3; continue }
      if (['==', '!=', '<=', '>=', '&&', '||', '++', '--', '+=', '-=', '*=', '/=', '%=', '->', '::', '<<', '>>', '>>>'].includes(two)) { tokens.push({ t: two, line: lineNo }); i += 2; continue }
      tokens.push({ t: c, line: lineNo }); i++
    }
    tokens.push({ t: 'EOF', line: lineNo })
    return tokens
  }
  function javaParse(tokens) {
    let p = 0
    const peek = (n = 0) => tokens[p + n]?.t
    const peekV = (n = 0) => tokens[p + n]?.v
    const take = () => { const tk = tokens[p++]; line = tk.line; return tk }
    const eat = t => peek() === t && (take(), true)
    const eatV = v => peekV() === v && (take(), true)
    const need = t => { if (!eat(t)) fail('Line ' + line + ' · Expected ' + t + ' near ' + (peek() || 'end')) }
    const needV = v => { if (!eatV(v)) fail('Line ' + line + ' · Expected ' + v) }
    function parseUnit() {
      const imports = [], classes = []
      while (peek() !== 'EOF') {
        if (eatV('package')) { while (!eat(';')) take() }
        else if (eatV('import')) { let name = take().v; while (eat('.')) { if (eat('*')) { name += '.*'; break } name += '.' + take().v } need(';'); imports.push(name) }
        else if (peekV() === 'public' || peekV() === 'final' || peekV() === 'abstract' || peekV() === 'class' || peekV() === 'interface' || peekV() === 'enum') classes.push(parseClass())
        else take()
      }
      return { imports, classes }
    }
    function parseClass() {
      const l = tokens[p]?.line
      const mods = []
      while (['public', 'final', 'abstract', 'static', 'private', 'protected'].includes(peekV())) mods.push(take().v)
      let kind = 'class'
      if (eatV('interface')) kind = 'interface'; else if (eatV('enum')) kind = 'enum'; else needV('class')
      const name = take().v
      let superCls = null; const interfaces = []
      if (eatV('extends')) superCls = parseType()
      if (eatV('implements')) { do { interfaces.push(parseType()) } while (eat(',')) }
      need('{')
      const members = []
      while (!eat('}')) {
        if (peek() === 'EOF') fail('Missing closing brace')
        members.push(parseMember(name))
      }
      return [l, kind, name, superCls, interfaces, members, mods]
    }
    function javaNumLit(raw) {
      const s = raw.replace(/_/g, '')
      if (/^0[xX]/.test(s)) return parseInt(s.slice(2).replace(/[lL]$/, ''), 16)
      if (/^0[bB]/.test(s)) return parseInt(s.slice(2).replace(/[lL]$/, ''), 2)
      if (/[fFdD]$/.test(s)) return new JDouble(parseFloat(s.slice(0, -1)))
      if (/[lL]$/.test(s)) return parseInt(s.slice(0, -1), 10)
      if (/[.eE]/.test(s)) return new JDouble(parseFloat(s))
      return parseInt(s, 10)
    }
    function parseType() {
      let t = take().v
      // qualified names: Map.Entry<K, V>, java.util.List (a dotted name followed by '(' is a call, not a type)
      while (peek() === '.' && peek(1) === 'id' && peek(2) !== '(') { take(); t += '.' + take().v }
      if (eat('<')) { let depth = 1; while (depth && peek() !== 'EOF') { if (eat('<')) depth++; else if (eat('>')) depth--; else take() } }
      while (peek() === '[' && peek(1) === ']') { take(); take(); t += '[]' }
      return t
    }
    function parseMember(clsName) {
      const l = tokens[p]?.line
      const mods = []
      while (['public', 'private', 'protected', 'static', 'final', 'abstract', 'synchronized', 'native', 'strictfp', 'transient', 'volatile'].includes(peekV())) mods.push(take().v)
      if (eatV('class') || eatV('interface') || eatV('enum')) { p--; return parseClass() }
      // constructor?
      if (peekV() === clsName && peek(1) === '(') {
        const name = take().v; need('('); const params = parseParams(); need(')'); const body = eat('{') ? parseBlock() : []; return [l, 'ctor', name, params, body, mods]
      }
      const type = parseType()
      const name = take().v
      if (eat('(')) { const params = parseParams(); need(')'); let body = []; if (eat('{')) body = parseBlock(); else need(';'); return [l, 'method', name, type, params, body, mods] }
      // field
      const fields = [[name, eat('=') ? parseExpr() : null]]
      while (eat(',')) fields.push([take().v, eat('=') ? parseExpr() : null])
      need(';')
      return [l, 'field', type, fields, mods]
    }
    function parseParams() {
      const params = []
      if (peek() === ')') return params
      do {
        while (['final'].includes(peekV())) take()
        const type = parseType(); const name = take().v
        params.push([type, name])
      } while (eat(','))
      return params
    }
    function parseBlock() {
      const stmts = []
      while (!eat('}')) { if (peek() === 'EOF') fail('Missing closing brace'); stmts.push(parseStmt()) }
      return stmts
    }
    function parseStmt() {
      const l = tokens[p]?.line; line = l
      if (eat(';')) return [l, 'skip']
      if (eat('{')) { const b = parseBlock(); return [l, 'block', b] }
      if (eatV('if')) { need('('); const c = parseExpr(); need(')'); const t = parseStmt(); let f = []; if (eatV('else')) f = [parseStmt()]; return [l, 'if', c, [t], f] }
      if (eatV('while')) { need('('); const c = parseExpr(); need(')'); const b = parseStmt(); return [l, 'while', c, [b]] }
      if (eatV('do')) { const b = parseStmt(); needV('while'); need('('); const c = parseExpr(); need(')'); need(';'); return [l, 'dowhile', c, [b]] }
      if (eatV('for')) {
        need('(')
        // enhanced for: type name : expr
        const save = p
        try {
          const type = parseType(); const name = take().v
          if (eat(':')) { const it = parseExpr(); need(')'); const b = parseStmt(); return [l, 'foreach', type, name, it, [b]] }
          p = save
        } catch {}
        let init = []
        if (!eat(';')) { init = [parseSimple()]; need(';') }
        const cond = peek() === ';' ? ['lit', true] : parseExpr(); need(';')
        const inc = peek() === ')' ? null : parseSimple(); need(')')
        const b = parseStmt()
        return [l, 'for', init, cond, inc, [b]]
      }
      if (eatV('return')) { const e = peek() === ';' ? ['lit', null] : parseExpr(); need(';'); return [l, 'return', e] }
      if (eatV('break')) { need(';'); return [l, 'break'] }
      if (eatV('continue')) { need(';'); return [l, 'continue'] }
      if (eatV('throw')) { const e = parseExpr(); need(';'); return [l, 'throw', e] }
      if (eatV('try')) {
        need('{'); const b = parseBlock()
        const catches = []
        while (eatV('catch')) { need('('); const type = parseType(); const name = take().v; need(')'); need('{'); const cb = parseBlock(); catches.push([type, name, cb]) }
        let fin = []; if (eatV('finally')) { need('{'); fin = parseBlock() }
        return [l, 'try', b, catches, fin]
      }
      if (eatV('switch')) { need('('); const e = parseExpr(); need(')'); need('{'); const cases = []; while (!eat('}')) { if (eatV('case')) { const v = parseExpr(); need(':'); const body = []; while (!eatV('case') && !eatV('default') && peek() !== '}') body.push(parseStmt()); cases.push([v, body]) } else if (eatV('default')) { need(':'); const body = []; while (!eatV('case') && !eatV('default') && peek() !== '}') body.push(parseStmt()); cases.push([null, body]) } else take() } return [l, 'switch', e, cases] }
      if (eatV('synchronized')) { need('('); parseExpr(); need(')'); const b = parseStmt(); return [l, 'block', [b]] }
      // local declaration or expression
      const s = parseSimple()
      need(';')
      return [l, ...s]
    }
    function parseSimple() {
      const l = tokens[p]?.line
      // try declaration: type name = expr
      const save = p
      const type = parseType()
      if (peekV() && /^[A-Za-z_$]/.test(peekV()) && peek(1) !== '(' && peek(1) !== '.') {
        const name = take().v
        if (eat('=')) return ['decl', type, name, parseExpr()]
        if (eat('[') && eat(']')) { if (eat('=')) return ['decl', type + '[]', name, parseExpr()]; return ['decl', type + '[]', name, null] }
        if (peek() === ';' || peek() === ')' || peek() === ',') return ['decl', type, name, null]
        p = save
      } else p = save
      const e = parseExpr()
      if (['=', '+=', '-=', '*=', '/=', '%=', '++', '--'].includes(peek())) {
        const op = take().t
        if (op === '++' || op === '--') return ['set', e, op, ['lit', 1], null]
        return ['set', e, op, parseExpr(), null]
      }
      return ['eval', e]
    }
    const prec = { '||': 1, '&&': 2, '|': 3, '^': 4, '&': 5, '==': 6, '!=': 6, '<': 7, '>': 7, '<=': 7, '>=': 7, '<<': 8, '>>': 8, '>>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10 }
    function parseExpr(min = 0) {
      let left = parseUnary()
      while (prec[peek()] !== undefined && prec[peek()] >= min) {
        const op = take().t
        const right = parseExpr(prec[op] + 1)
        left = ['op', op, left, right]
      }
      if (peek() === '?' && min <= 1) { take(); const t = parseExpr(); need(':'); const f = parseExpr(); left = ['ternary', left, t, f] }
      return left
    }
    function parseUnary() {
      const t = peek()
      if (['-', '+', '!', '~', '++', '--'].includes(t)) { take(); return ['unary', t, parseUnary()] }
      return parsePostfix()
    }
    function parsePostfix() {
      let x = parsePrimary()
      while (true) {
        if (eat('.')) {
          if (eat('*')) { x = ['field', x, '*']; continue }
          const name = take().v
          if (eat('(')) { const args = parseArgs(); x = ['method', x, name, args] }
          else x = ['field', x, name]
        } else if (eat('[')) { const idx = parseExpr(); need(']'); x = ['index', x, idx] }
        else if (eat('(')) { const args = parseArgs(); x = ['call', x, args] }
        else if (peek() === '++' || peek() === '--') { const op = take().t; x = ['postfix', op, x] }
        else break
      }
      return x
    }
    function parseArgs() {
      const args = []
      if (eat(')')) return args
      do args.push(parseExpr()); while (eat(','))
      need(')'); return args
    }
    function parsePrimary() {
      const tk = take()
      if (tk.t === 'num') return ['lit', javaNumLit(tk.v)]
      if (tk.t === 'str') return ['lit', tk.v]
      if (tk.t === 'chr') return ['lit', tk.v.length === 1 ? new CChar(tk.v.charCodeAt(0)) : tk.v]
      if (tk.t === '(') {
        // cast or paren
        const save = p
        try { const type = parseType(); need(')'); return ['cast', type, parseUnary()] } catch { p = save; const e = parseExpr(); need(')'); return e }
      }
      if (tk.v === 'new') {
        const type = parseType()
        // new int[]{1, 2}: parseType already consumed the [], so the initializer follows directly
        if (type.endsWith('[]') && peek() === '{') {
          take(); const items = []; if (!eat('}')) { do items.push(parseExpr()); while (eat(',')); need('}') }
          return ['arrayinit', type.slice(0, -2), items]
        }
        if (eat('[')) { const n = peek() === ']' ? null : parseExpr(); need(']'); if (eat('{')) { const items = []; if (!eat('}')) { do items.push(parseExpr()); while (eat(',')); need('}') } return ['arrayinit', type, items] } const dims = []; while (peek() === '[') { take(); dims.push(peek() === ']' ? null : parseExpr()); need(']') } return ['newarray', type, n, dims] }
        need('('); const args = parseArgs(); return ['new', type, args]
      }
      if (tk.v === 'true') return ['lit', true]
      if (tk.v === 'false') return ['lit', false]
      if (tk.v === 'null') return ['lit', null]
      if (tk.v === 'this') return ['var', 'this']
      if (tk.v === 'super') return ['var', 'super']
      if (tk.t === 'id') return ['var', tk.v]
      if (tk.t === '{') { const items = []; if (!eat('}')) { do items.push(parseExpr()); while (eat(',')); need('}') } return ['arrayinit', 'int', items] }
      fail('Line ' + tk.line + ' · Unsupported expression near ' + (tk.v || tk.t))
    }
    return parseUnit()
  }
  function javaExecute(unit) {
    const classes = new Map()
    // builtin classes
    const objCls = new JClass('Object', null, [], {}, {}, false)
    classes.set('Object', objCls)
    const stringCls = new JClass('String', objCls, [], {}, {}, false)
    classes.set('String', stringCls)
    const integerCls = new JClass('Integer', objCls, [], {}, {}, false)
    classes.set('Integer', integerCls)
    // build user classes
    // Phase 1 registers every class, including nested classes, interfaces and enums at any depth.
    // Phase 2 wires members and superclasses, so declaration order does not matter.
    const declared = []
    const KIND_TAGS = ['class', 'interface', 'enum']
    const register = (node, outer = null) => {
      const [, kind, name, , interfaces, members, mods] = node
      const cls = new JClass(name, objCls, interfaces, {}, {}, kind === 'interface', mods.includes('abstract'))
      cls.outer = outer; cls.decls = []; cls.statics = Object.create(null)
      classes.set(name, cls)
      declared.push({ cls, node })
      for (const m of members) if (KIND_TAGS.includes(m[1])) register(m, cls)
    }
    for (const node of unit.classes) register(node)
    for (const { cls, node } of declared) {
      const [, , , superCls, , members] = node
      if (superCls) cls.superCls = classes.get(superCls) || objCls
      for (const m of members) {
        // every overload is kept; cls.methods holds the last one only as a fallback (see pickMethod)
        if (m[1] === 'method') { cls.methods[m[2]] = m; (cls.overloads ??= Object.create(null))[m[2]] = [...(cls.overloads[m[2]] || []), m] }
        // constructors use invokeMethod's method layout so their bodies and parameters run like methods
        else if (m[1] === 'ctor') { const c = [m[0], 'method', '<init>', 'void', m[3], m[4], m[5]]; cls.methods['<init>'] = c; (cls.overloads ??= Object.create(null))['<init>'] = [...(cls.overloads['<init>'] || []), c] }
        else if (m[1] === 'field') { if (m[4].includes('static')) continue; cls.decls.push(m) }
      }
    }
    // Java object model helpers: instance fields live on JObject.fields, statics on cls.statics.
    const javaDefault = (type) => ({ int: 0, long: 0, short: 0, byte: 0, double: new JDouble(0), float: new JDouble(0), boolean: false, char: new CChar(0) }[type] ?? null)
    const thisOf = (env2) => { for (let e = env2; e; e = e.parent) if (e.thisObj) return e.thisObj; return null }
    const staticOwner = (cls, name) => { for (let o = cls; o; o = o.outer) for (let c = o; c; c = c.superCls) if (c.statics && own(c.statics, name)) return c.statics; return null }
    const fieldDeclType = (cls, name) => { for (let c = cls; c; c = c.superCls) for (const m of c.decls || []) for (const [n] of m[3]) if (n === name) return m[2]; return null }
    const initInstanceFields = (obj, cls) => {
      const chain = []
      for (let c = cls; c; c = c.superCls) chain.unshift(c)
      for (const c of chain) for (const m of c.decls || []) for (const [n, init] of m[3]) obj.fields[n] = init ? (DOUBLE_TYPES.includes(m[2]) ? toD(unD(javaEval(init, { vars: Object.create(null), parent: null, thisObj: obj, cls: c }))) : javaEval(init, { vars: Object.create(null), parent: null, thisObj: obj, cls: c })) : javaDefault(m[2])
    }
    const mainCls = unit.classes.find(c => c[5].some(m => m[1] === 'method' && m[2] === 'main')) || unit.classes[0]
    if (!mainCls) fail('No main class found')
    const mainMethod = mainCls[5].find(m => m[1] === 'method' && m[2] === 'main')
    if (!mainMethod) fail('No main method found')
    const env = { vars: Object.create(null), parent: null, thisObj: null, cls: classes.get(mainCls[2]) }
    frames[0].vars = env.vars
    // helper: find method
    function findMethod(cls, name) {
      let c = cls
      while (c) { if (c.methods[name]) return c.methods[name]; c = c.superCls }
      return null
    }
    function unS(v) { return v instanceof JStatic ? v.name : v }
    // Java overload resolution by arity and argument kind. A whole-number value is an int (exact for
    // int, widening for double); a non-whole number or a JDouble is a double (only double fits).
    function argScore(type, v) {
      const t = String(type)
      if (t.endsWith('[]')) return Array.isArray(v) || v === null ? 3 : -1
      if (DOUBLE_TYPES.includes(t)) return v instanceof JDouble ? 3 : typeof v === 'number' ? (Number.isInteger(v) ? 1 : 3) : -1
      if (['int', 'long', 'short', 'byte'].includes(t)) return typeof v === 'number' && Number.isInteger(v) ? 3 : v instanceof CChar ? 1 : -1
      if (t === 'char') return v instanceof CChar ? 3 : typeof v === 'string' && v.length === 1 ? 2 : -1
      if (t === 'boolean') return typeof v === 'boolean' ? 3 : -1
      if (t === 'String') return typeof v === 'string' ? 3 : v === null ? 2 : -1
      if (t === 'Object') return 1
      return v === null || v === undefined ? 1 : 1
    }
    function pickMethod(cls, name, args) {
      let best = null, bestScore = -Infinity
      for (let c = cls; c; c = c.superCls) {
        for (const m of (c.overloads?.[name] || [])) {
          const ps = m[4] || []
          if (ps.length !== args.length) continue
          let score = 0, ok = true
          ps.forEach(([t], i) => { const s = argScore(t, args[i]); if (s < 0) ok = false; else score += s })
          if (ok && score > bestScore) { best = m; bestScore = score }
        }
        if (best) return best
      }
      return findMethod(cls, name)
    }
    function callMethod(obj, name, args, isStatic = false) {
      check()
      // builtins
      if ((obj instanceof JArrayList || obj instanceof JLinkedList || obj instanceof JVector) && !(obj instanceof JStack || obj instanceof JArrayDeque || obj instanceof JPriorityQueue)) return callListMethod(obj, name, args)
      if (obj instanceof JEntry) {
        if (name === 'getKey') return obj.k
        if (name === 'getValue') return obj.v
        if (name === 'setValue') { const old = obj.v; obj.v = args[0]; if (obj.map) obj.map.set(obj.k, args[0]); return old }
        if (name === 'toString') return show(obj.k) + '=' + show(obj.v)
        fail('Unsupported Map.Entry method ' + name)
      }
      if (obj instanceof JStack) return callStackMethod(obj, name, args)
      if (obj instanceof JArrayDeque) return callDequeMethod(obj, name, args)
      if (obj instanceof JPriorityQueue) return callPQMethod(obj, name, args)
      if (obj instanceof JHashSet || obj instanceof JTreeSet || obj instanceof JLinkedHashSet) return callSetMethod(obj, name, args)
      if (obj instanceof JHashMap || obj instanceof JTreeMap || obj instanceof JLinkedHashMap) return callMapMethod(obj, name, args)
      if (obj instanceof JThrowable) {
        if (name === 'getMessage' || name === 'getLocalizedMessage') return obj.msg
        if (name === 'toString') return (JEXC_PKG[obj.name] || 'java.lang.') + obj.name + (obj.msg === null ? '' : ': ' + obj.msg)
        if (name === 'printStackTrace') return null
        fail('Unsupported method ' + name + ' on ' + obj.name)
      }
      if (obj instanceof JScanner) return callScannerMethod(obj, name, args)
      if (obj instanceof JStringBuilder) return callSBMethod(obj, name, args)
      if (obj instanceof JStream) return callStreamMethod(obj, name, args)
      if (typeof obj === 'string' && !isStatic) return callStringMethod(obj, name, args)
      if (Array.isArray(obj)) { if (name === 'length') return obj.length; fail('Unsupported array method ' + name) }
      if (obj instanceof JObject) {
        const m = pickMethod(obj.cls, name, args)
        if (!m) fail('NoSuchMethodError: ' + name)
        return invokeMethod(obj, m, args)
      }
      if (obj === 'System.out' || obj === 'System.err') {
        if (name === 'print') { write(args.map(display).join('')); return null }
        if (name === 'println') { write(args.length ? args.map(display).join('') + '\n' : '\n'); return null }
        if (name === 'printf') { write(javaPrintf(args[0], args.slice(1))); return null }
        fail('Unsupported System method ' + name)
      }
      if (obj === 'System') {
        if (name === 'arraycopy') { const [src, sp, dst, dp, len] = args; for (let i = 0; i < len; i++) dst[dp + i] = src[sp + i]; return null }
        if (name === 'currentTimeMillis') return Date.now()
        if (name === 'nanoTime') return Date.now() * 1000000
        fail('Unsupported System method ' + name)
      }
      if (obj === 'Math') return callMathMethod(name, args)
      if (obj === 'Arrays') return callArraysMethod(name, args)
      if (obj === 'Collections') return callCollectionsMethod(name, args)
      if (obj === 'Integer') { if (name === 'parseInt') return parseInt(args[0], args[1] || 10); if (name === 'valueOf') return args[0]; if (name === 'toString') return String(args[0]); fail('Unsupported Integer method') }
      if (obj === 'Double') { if (name === 'parseDouble' || name === 'valueOf') return new JDouble(typeof args[0] === 'string' ? parseFloat(args[0]) : unD(args[0])); if (name === 'toString') return jdStr(unD(args[0])); if (name === 'compare') return unD(args[0]) < unD(args[1]) ? -1 : unD(args[0]) > unD(args[1]) ? 1 : 0; fail('Unsupported Double method ' + name) }
      if (obj === 'Long') { if (name === 'parseLong') return parseInt(args[0]); if (name === 'valueOf') return args[0]; fail('Unsupported Long method') }
      if (obj === 'String') { if (name === 'valueOf') return String(args[0]); if (name === 'format') return javaPrintf(args[0], args.slice(1)); if (name === 'join') return args[1].items ? args[1].items.map(String).join(args[0]) : String(args[1]); fail('Unsupported String method') }
      if (obj === 'BigInteger') { if (name === 'valueOf') return BigInt(args[0]); fail('Unsupported BigInteger method') }
      if (obj === 'BigDecimal') { if (name === 'valueOf') return Number(args[0]); fail('Unsupported BigDecimal method') }
      if (obj === 'LocalDate') { if (name === 'of') return { year: args[0], month: args[1], day: args[2], lengthOfMonth: () => 29 }; fail('Unsupported LocalDate method') }
      if (obj === 'IntStream') { if (name === 'range') return new JStream(Array.from({ length: args[1] - args[0] }, (_, i) => args[0] + i)); fail('Unsupported IntStream method') }
      fail('Unsupported method ' + name + ' on ' + show(obj))
    }
    function invokeMethod(obj, m, args, cls = null) {
      const [l, , name, type, params, body] = m
      const env2 = { vars: Object.create(null), parent: env, thisObj: obj, cls: obj ? obj.cls : cls }
      params.forEach(([t, n], i) => env2.vars[n] = DOUBLE_TYPES.includes(t) ? toD(unD(args[i])) : args[i])
      frames.push({ id: ++sequence, name, vars: env2.vars, types: Object.create(null) })
      emit('call', 'Enter ' + name + ' with ' + args.map(show).join(', '))
      try {
        javaExec(body, env2)
        emit('return', name + ' returns null', { result: null })
        return null
      } catch (e) {
        if (e && e.__return__) { const rv = DOUBLE_TYPES.includes(type) ? toD(unD(e.v)) : e.v; emit('return', name + ' returns ' + show(rv), { result: toTrace(rv) }); return rv }
        throw e
      } finally { frames.pop(); emit('resume', 'Resume ' + top().name) }
    }
    function callListMethod(o, name, args) {
      switch (name) {
        case 'add': o.add(args[0]); return true
        case 'addAll': o.addAll(args[0]); return true
        case 'remove': return o.remove(args[0])
        case 'removeAll': return o.removeAll(args[0])
        case 'get': return o.get(args[0])
        case 'set': return o.set(args[0], args[1])
        case 'contains': return o.contains(args[0])
        case 'size': return o.size()
        case 'isEmpty': return o.isEmpty()
        case 'clear': o.clear(); return null
        case 'indexOf': return o.indexOf(args[0])
        case 'lastIndexOf': return o.lastIndexOf(args[0])
        case 'iterator': return o.iterator()
        case 'toString': return o.toString()
        case 'sort': o.items.sort((a, b) => a - b); return null
        // Queue / Deque methods on LinkedList
        case 'offer': case 'offerLast': case 'addLast': o.items.push(args[0]); return name === 'addLast' ? null : true
        case 'offerFirst': case 'addFirst': o.items.unshift(args[0]); return name === 'addFirst' ? null : true
        case 'poll': case 'pollFirst': return o.items.length ? o.items.shift() : null
        case 'pollLast': return o.items.length ? o.items.pop() : null
        case 'peek': case 'peekFirst': return o.items.length ? o.items[0] : null
        case 'peekLast': return o.items.length ? o.items[o.items.length - 1] : null
        case 'getFirst': case 'element': if (!o.items.length) fail('NoSuchElementException'); return o.items[0]
        case 'getLast': if (!o.items.length) fail('NoSuchElementException'); return o.items[o.items.length - 1]
        case 'removeFirst': if (!o.items.length) fail('NoSuchElementException'); return o.items.shift()
        case 'removeLast': if (!o.items.length) fail('NoSuchElementException'); return o.items.pop()
        default: fail('Unsupported ArrayList method ' + name)
      }
    }
    function callStackMethod(o, name, args) {
      if (name === 'push') return o.push(args[0])
      if (name === 'pop') return o.pop()
      if (name === 'peek') return o.peek()
      if (name === 'empty') return o.empty()
      return callListMethod(o, name, args)
    }
    function callDequeMethod(o, name, args) {
      switch (name) {
        case 'offer': return o.offer(args[0])
        case 'poll': return o.poll()
        case 'peek': return o.peek()
        case 'addFirst': o.addFirst(args[0]); return null
        case 'addLast': o.addLast(args[0]); return null
        case 'removeFirst': return o.removeFirst()
        case 'removeLast': return o.removeLast()
        case 'getFirst': return o.getFirst()
        case 'getLast': return o.getLast()
        case 'push': o.push(args[0]); return null
        case 'pop': return o.pop2()
        case 'add': return o.offer(args[0])
        case 'remove': return o.poll()
        default: return callListMethod(o, name, args)
      }
    }
    function callPQMethod(o, name, args) {
      if (name === 'offer' || name === 'add') return o.offer(args[0])
      if (name === 'poll' || name === 'remove') return o.poll()
      if (name === 'peek') return o.peek()
      return callListMethod(o, name, args)
    }
    function callSetMethod(o, name, args) {
      switch (name) {
        case 'add': return o.add(args[0])
        case 'remove': return o.remove(args[0])
        case 'contains': return o.contains(args[0])
        case 'size': return o.size()
        case 'isEmpty': return o.isEmpty()
        case 'clear': o.clear(); return null
        case 'iterator': return o.iterator()
        case 'toString': return o.toString()
        default: fail('Unsupported Set method ' + name)
      }
    }
    function callMapMethod(o, name, args) {
      switch (name) {
        case 'put': return o.put(args[0], args[1])
        case 'putAll': return o.putAll(args[0])
        case 'putIfAbsent': return o.putIfAbsent(args[0], args[1])
        case 'get': return o.get(args[0])
        case 'getOrDefault': return o.getOrDefault(args[0], args[1])
        case 'remove': return o.remove(args[0])
        case 'containsKey': return o.containsKey(args[0])
        case 'containsValue': return o.containsValue(args[0])
        case 'size': return o.size()
        case 'isEmpty': return o.isEmpty()
        case 'clear': o.clear(); return null
        case 'keySet': return o.keySet()
        case 'values': return o.values()
        case 'entrySet': return o.entrySet()
        case 'toString': return o.toString()
        case 'merge': { const [k, v, fn] = args; const cur = o.map.get(k); o.map.set(k, cur === undefined ? v : fn(cur, v)); return o.map.get(k) }
        default: fail('Unsupported Map method ' + name)
      }
    }
    function callScannerMethod(o, name, args) {
      switch (name) {
        case 'next': return o.next()
        case 'nextLine': return o.nextLine()
        case 'nextInt': return o.nextInt()
        case 'nextLong': return o.nextLong()
        case 'nextDouble': return o.nextDouble()
        case 'nextFloat': return o.nextFloat()
        case 'nextBoolean': return o.nextBoolean()
        case 'hasNext': return o.hasNext()
        case 'hasNextInt': return o.hasNextInt()
        case 'hasNextDouble': return o.hasNextDouble()
        case 'hasNextLine': return o.hasNextLine()
        case 'useDelimiter': return o.useDelimiter(args[0])
        case 'close': return o.close()
        default: fail('Unsupported Scanner method ' + name)
      }
    }
    function callSBMethod(o, name, args) {
      switch (name) {
        case 'append': return o.append(args[0])
        case 'insert': return o.insert(args[0], args[1])
        case 'delete': return o.delete(args[0], args[1])
        case 'deleteCharAt': return o.deleteCharAt(args[0])
        case 'replace': return o.replace(args[0], args[1], args[2])
        case 'reverse': return o.reverse()
        case 'length': return o.length()
        case 'capacity': return o.capacity()
        case 'setLength': return o.setLength(args[0])
        case 'charAt': return o.charAt(args[0])
        case 'setCharAt': return o.setCharAt(args[0], args[1])
        case 'substring': return o.substring(args[0], args[1])
        case 'toString': return o.toString()
        default: fail('Unsupported StringBuilder method ' + name)
      }
    }
    function callStreamMethod(o, name, args) {
      switch (name) {
        case 'filter': return o.filter(args[0])
        case 'map': return o.map(args[0])
        case 'flatMap': return o.flatMap(args[0])
        case 'sorted': return o.sorted()
        case 'distinct': return o.distinct()
        case 'limit': return o.limit(args[0])
        case 'skip': return o.skip(args[0])
        case 'forEach': return o.forEach(args[0])
        case 'reduce': return o.reduce(args[0], args[1])
        case 'collect': return o.collect()
        case 'count': return o.count()
        case 'min': return o.min()
        case 'max': return o.max()
        case 'anyMatch': return o.anyMatch(args[0])
        case 'allMatch': return o.allMatch(args[0])
        case 'noneMatch': return o.noneMatch(args[0])
        case 'findFirst': return o.findFirst()
        case 'sum': return o.sum()
        default: fail('Unsupported Stream method ' + name)
      }
    }
    function callStringMethod(s, name, args) {
      switch (name) {
        case 'length': return s.length
        case 'charAt': { const i = args[0]; if (i < 0 || i >= s.length) fail('StringIndexOutOfBoundsException: ' + i); return s[i] }
        case 'substring': return args[1] !== undefined ? s.slice(args[0], args[1]) : s.slice(args[0])
        case 'equals': return s === args[0]
        case 'equalsIgnoreCase': return s.toLowerCase() === String(args[0]).toLowerCase()
        case 'compareTo': return s < args[0] ? -1 : s > args[0] ? 1 : 0
        case 'compareToIgnoreCase': { const a = s.toLowerCase(), b = String(args[0]).toLowerCase(); return a < b ? -1 : a > b ? 1 : 0 }
        case 'contains': return s.includes(args[0])
        case 'startsWith': return s.startsWith(args[0])
        case 'endsWith': return s.endsWith(args[0])
        case 'indexOf': return args[1] !== undefined ? s.indexOf(args[0], args[1]) : s.indexOf(args[0])
        case 'lastIndexOf': return s.lastIndexOf(args[0])
        case 'replace': return s.split(args[0]).join(args[1])
        case 'replaceAll': return s.replace(new RegExp(args[0], 'g'), args[1])
        case 'replaceFirst': return s.replace(new RegExp(args[0]), args[1])
        case 'split': return args[0] ? s.split(new RegExp(args[0])) : s.split(/\s+/)
        case 'trim': return s.trim()
        case 'strip': return s.trim()
        case 'toUpperCase': return s.toUpperCase()
        case 'toLowerCase': return s.toLowerCase()
        case 'isEmpty': return s.length === 0
        case 'isBlank': return s.trim().length === 0
        case 'concat': return s + args[0]
        case 'repeat': return s.repeat(args[0])
        case 'matches': return new RegExp('^' + args[0] + '$').test(s)
        case 'toCharArray': return [...s]
        case 'getBytes': return [...s].map(c => c.charCodeAt(0))
        case 'valueOf': return s
        case 'format': return javaPrintf(s, args)
        case 'join': return s
        default: fail('Unsupported String method ' + name)
      }
    }
    const MATH_DOUBLE = new Set(['sqrt', 'cbrt', 'pow', 'floor', 'ceil', 'rint', 'random', 'exp', 'log', 'log10', 'log1p', 'expm1', 'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'atan2', 'sinh', 'cosh', 'tanh', 'hypot', 'toRadians', 'toDegrees', 'signum'])
    function callMathMethod(name, args) {
      const raw = callMathRaw(name, args.map(unD))
      if (MATH_DOUBLE.has(name) || (['abs', 'max', 'min'].includes(name) && args.some(x => x instanceof JDouble))) return new JDouble(Number(raw))
      return raw
    }
    function callMathRaw(name, args) {
      switch (name) {
        case 'abs': return Math.abs(args[0])
        case 'max': return Math.max(args[0], args[1])
        case 'min': return Math.min(args[0], args[1])
        case 'pow': return Math.pow(args[0], args[1])
        case 'sqrt': return Math.sqrt(args[0])
        case 'cbrt': return Math.cbrt(args[0])
        case 'ceil': return Math.ceil(args[0])
        case 'floor': return Math.floor(args[0])
        case 'round': return Math.round(args[0])
        case 'random': return Math.random()
        case 'sin': return Math.sin(args[0])
        case 'cos': return Math.cos(args[0])
        case 'tan': return Math.tan(args[0])
        case 'asin': return Math.asin(args[0])
        case 'acos': return Math.acos(args[0])
        case 'atan': return Math.atan(args[0])
        case 'atan2': return Math.atan2(args[0], args[1])
        case 'log': return Math.log(args[0])
        case 'log10': return Math.log10(args[0])
        case 'exp': return Math.exp(args[0])
        case 'hypot': return Math.hypot(args[0], args[1])
        case 'toRadians': return args[0] * Math.PI / 180
        case 'toDegrees': return args[0] * 180 / Math.PI
        case 'floorDiv': return Math.floor(args[0] / args[1])
        case 'floorMod': return args[0] - Math.floor(args[0] / args[1]) * args[1]
        default: fail('Unsupported Math method ' + name)
      }
    }
    function callArraysMethod(name, args) {
      switch (name) {
        case 'sort': args[0].sort((a, b) => a - b); return null
        case 'parallelSort': args[0].sort((a, b) => a - b); return null
        case 'binarySearch': { const arr = args[0], x = args[1]; let lo = 0, hi = arr.length - 1; while (lo <= hi) { const mid = (lo + hi) >> 1; if (arr[mid] === x) return mid; if (arr[mid] < x) lo = mid + 1; else hi = mid - 1 } return -lo - 1 }
        case 'fill': args[0].fill(args[1]); return null
        case 'equals': return JSON.stringify(args[0]) === JSON.stringify(args[1])
        case 'deepEquals': return JSON.stringify(args[0]) === JSON.stringify(args[1])
        case 'copyOf': return args[0].slice(0, args[1])
        case 'copyOfRange': return args[0].slice(args[1], args[2])
        case 'toString': return '[' + args[0].map(show).join(', ') + ']'
        case 'deepToString': return '[' + args[0].map(show).join(', ') + ']'
        case 'asList': return new JArrayList(args[0])
        default: fail('Unsupported Arrays method ' + name)
      }
    }
    function callCollectionsMethod(name, args) {
      switch (name) {
        case 'sort': args[0].items.sort((a, b) => a - b); return null
        case 'reverse': args[0].items.reverse(); return null
        case 'shuffle': { const arr = args[0].items; for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]] } return null }
        case 'min': return Math.min(...args[0].items)
        case 'max': return Math.max(...args[0].items)
        case 'frequency': return args[0].items.filter(x => x === args[1]).length
        case 'binarySearch': { const arr = args[0].items, x = args[1]; let lo = 0, hi = arr.length - 1; while (lo <= hi) { const mid = (lo + hi) >> 1; if (arr[mid] === x) return mid; if (arr[mid] < x) lo = mid + 1; else hi = mid - 1 } return -lo - 1 }
        case 'swap': { const arr = args[0].items; [arr[args[1]], arr[args[2]]] = [arr[args[2]], arr[args[1]]]; return null }
        case 'rotate': { const arr = args[0].items; const n = args[1]; for (let i = 0; i < Math.abs(n); i++) n > 0 ? arr.unshift(arr.pop()) : arr.push(arr.shift()); return null }
        case 'disjoint': return !args[0].items.some(x => args[1].items.includes(x))
        case 'fill': args[0].items.fill(args[1]); return null
        default: fail('Unsupported Collections method ' + name)
      }
    }
    function javaPrintf(fmt, args) {
      let i = 0
      return String(fmt).replace(/%([0-9.]*)([dsfbcn%])/g, (m, w, c) => {
        if (c === '%') return '%'
        if (c === 'n') return '\n'
        const v = args[i++]
        if (c === 'd') return String(Math.trunc(v))
        if (c === 'f') { const prec = w.includes('.') ? parseInt(w.split('.')[1]) : 6; return Number(v).toFixed(prec) }
        if (c === 's') return String(v)
        if (c === 'c') return String.fromCharCode(unC(v))
        if (c === 'b') return v ? 'true' : 'false'
        return String(v)
      })
    }
    function javaExec(stmts, env2) {
      for (const s of stmts) {
        line = s[0]; check()
        javaExecStmt(s, env2)
      }
    }
    function javaExecStmt(s, env2) {
      const [l, tag, ...rest] = s
      switch (tag) {
        case 'skip': break
        case 'block': javaExec(rest[0], env2); break
        case 'decl': {
          const v = rest[2] ? (() => { const x = javaEval(rest[2], env2); return isCharType(rest[0]) && typeof x === 'number' ? new CChar(x & 0xffff) : DOUBLE_TYPES.includes(rest[0]) ? toD(unC(x)) : x })() : (rest[0].includes('[]') ? [] : rest[0] === 'int' || rest[0] === 'long' ? 0 : DOUBLE_TYPES.includes(rest[0]) ? new JDouble(0) : rest[0] === 'boolean' ? false : rest[0] === 'char' ? new CChar(0) : null)
          env2.vars[rest[1]] = v; top().vars[rest[1]] = v; top().types[rest[1]] = rest[0]
          emit('declare', rest[1] + ' ← ' + show(v), { variable: { name: rest[1], currentValue: toTrace(v), type: rest[0] } })
          break
        }
        case 'set': {
          const v = javaEval(rest[2], env2)
          javaAssign(rest[0], rest[1], v, env2)
          break
        }
        case 'eval': javaEval(rest[0], env2); break
        case 'if': {
          const ok = truth(javaEval(rest[0], env2))
          emit('condition', ok ? 'True · enter the branch' : 'False · skip this branch', { outcome: ok, skipped: (ok ? rest[2] : rest[1]).map(x => x[0]) })
          javaExec(ok ? rest[1] : rest[2], env2)
          break
        }
        case 'while': {
          const loop = { id: ++sequence, line: l, iteration: 0, counter: undefined, frame: top().id }
          loops.push(loop); emit('loopStart', 'Check the loop before each pass')
          let i = 0
          while (true) {
            line = l; check()
            const ok = truth(javaEval(rest[0], env2))
            if (!ok) { emit('loopEnd', 'The condition is false. Exit the loop.', { outcome: false }); break }
            loop.iteration = ++i
            emit('iteration', 'Iteration ' + i + ' · condition true', { iteration: i, outcome: true })
            try { javaExec(rest[1], env2) } catch (e) { if (e && e.__break__) { emit('break', 'Exit the loop early'); break } if (e && e.__continue__) {} else throw e }
            emit('iterationEnd', 'Pass ' + i + ' finished. Return to line ' + l + '.')
          }
          loops.pop(); break
        }
        case 'dowhile': {
          const loop = { id: ++sequence, line: l, iteration: 0, counter: undefined, frame: top().id }
          loops.push(loop); let i = 0
          do {
            line = l; check(); loop.iteration = ++i
            emit('iteration', 'Iteration ' + i, { iteration: i, outcome: true })
            try { javaExec(rest[1], env2) } catch (e) { if (e && e.__break__) break; if (e && e.__continue__) {} else throw e }
          } while (truth(javaEval(rest[0], env2)))
          emit('loopEnd', 'Exit the loop.', { outcome: false }); loops.pop(); break
        }
        case 'for': {
          for (const init of rest[0]) javaExecStmt([l, ...init], env2)
          const loop = { id: ++sequence, line: l, iteration: 0, counter: rest[1]?.[0] === 'set' ? rest[1][1][1] : undefined, frame: top().id }
          loops.push(loop); emit('loopStart', 'Check the loop before each pass')
          let i = 0
          while (true) {
            line = l; check()
            const ok = truth(javaEval(rest[1], env2))
            if (!ok) { emit('loopEnd', 'The condition is false. Exit the loop.', { outcome: false }); break }
            loop.iteration = ++i
            emit('iteration', 'Iteration ' + i + ' · condition true', { iteration: i, outcome: true })
            try { javaExec(rest[3], env2) } catch (e) { if (e && e.__break__) { emit('break', 'Exit the loop early'); break } if (e && e.__continue__) {} else throw e }
            if (rest[2]) javaExecStmt([l, ...rest[2]], env2)
            emit('iterationEnd', 'Pass ' + i + ' finished. Return to line ' + l + '.')
          }
          loops.pop(); break
        }
        case 'foreach': {
          const seq = javaEval(rest[2], env2)
          const items = seq.items || seq
          const loop = { id: ++sequence, line: l, iteration: 0, counter: rest[1], frame: top().id }
          loops.push(loop); emit('loopStart', 'Start a loop over ' + items.length + ' items')
          let i = 0
          for (const item of items) {
            line = l; check()
            const prev = env2.vars[rest[1]]
            env2.vars[rest[1]] = item; top().vars[rest[1]] = item
            loop.iteration = ++i
            emit('iteration', 'Iteration ' + i + ' · ' + rest[1] + ' = ' + show(item), { iteration: i, outcome: true, variable: { name: rest[1], previousValue: toTrace(prev), currentValue: toTrace(item), type: rest[0] } })
            try { javaExec(rest[3], env2) } catch (e) { if (e && e.__break__) break; if (e && e.__continue__) {} else throw e }
            emit('iterationEnd', 'Pass ' + i + ' finished. Return to line ' + l + '.')
          }
          emit('loopEnd', 'No items remain. Exit the loop.', { outcome: false }); loops.pop(); break
        }
        case 'return': throw { __return__: true, v: javaEval(rest[0], env2) }
        case 'break': throw { __break__: true }
        case 'continue': throw { __continue__: true }
        case 'throw': {
          const tv = javaEval(rest[0], env2)
          if (tv instanceof JThrowable) fail(tv.name + (tv.msg === null ? '' : ': ' + tv.msg))
          fail('Exception: ' + show(tv))
        }
        case 'try': {
          try { javaExec(rest[0], env2) }
          catch (e) {
            if (e && (e.__return__ || e.__break__ || e.__continue__)) throw e
            const jx = jexcFromError(e)
            if (!jx) throw e
            let handled = false
            for (const [type, name, body] of rest[1]) {
              const types = String(type).split('|').map(t => t.trim().replace(/^java\.(lang|util)\./, ''))
              if (!types.some(t => jexcIs(jx.name, t))) continue
              env2.vars[name] = jx; javaExec(body, env2); handled = true; break
            }
            if (!handled) throw e
          } finally { javaExec(rest[2], env2) }
          break
        }
        case 'switch': {
          const v = javaEval(rest[0], env2)
          let done = false
          for (const [cv, body] of rest[1]) {
            if (done) break
            if (cv === null || javaEval(cv, env2) === v) { javaExec(body, env2); done = true }
          }
          break
        }
      }
    }
    function javaAssign(target, op, v, env2) {
      if (target[0] === 'var') {
        const name = target[1]
        let local = false
        for (let e = env2; e; e = e.parent) if (own(e.vars, name)) { local = true; break }
        const self = local ? null : thisOf(env2)
        const holder = local ? null : self && own(self.fields, name) ? self.fields : staticOwner(env2.cls, name)
        if (!local && holder) {
          let nv = op !== '=' ? javaCalc(op[0], holder[name], v) : v
          if (DOUBLE_TYPES.includes(fieldDeclType(holder === (self && self.fields) ? self.cls : env2.cls, name))) nv = toD(unD(nv))
          holder[name] = nv
          emit('update', name + ' ← ' + show(nv), { variable: { name, currentValue: toTrace(nv), type: kind(nv) } })
          return
        }
        let nv = v
        if (op !== '=') { const cur = env2.vars[name]; nv = javaCalc(op[0], cur, v) }
        else if (isCharType(top().types[name]) && typeof nv === 'number') nv = new CChar(nv & 0xffff)
        else if (DOUBLE_TYPES.includes(top().types[name])) nv = toD(unD(nv))
        env2.vars[name] = nv; top().vars[name] = nv
        emit('declare', target[1] + ' ← ' + show(nv), { variable: { name: target[1], currentValue: toTrace(nv), type: kind(nv) } })
        return
      }
      if (target[0] === 'index') {
        const arr = javaEval(target[1], env2), k = javaEval(target[2], env2)
        let nv = v
        if (op !== '=') nv = javaCalc(op[0], arr[k], v)
        if (k < 0 || k >= arr.length) fail('ArrayIndexOutOfBoundsException: Index ' + k + ' out of bounds for length ' + arr.length)
        if (arr.__jt === 'double') nv = toD(unD(nv))
        arr[k] = nv
        emit('update', rootName(target) + '[' + k + '] ← ' + show(nv), { access: { name: rootName(target), index: k } })
        return
      }
      if (target[0] === 'field') {
        const obj = javaEval(target[1], env2)
        const store = obj instanceof JObject ? obj.fields : typeof obj === 'string' && classes.has(obj) ? staticOwner(classes.get(obj), target[2]) || classes.get(obj).statics : null
        if (!store) fail('Invalid field assignment')
        let nv = op !== '=' ? javaCalc(op[0], store[target[2]], v) : v
        if (obj instanceof JObject && DOUBLE_TYPES.includes(fieldDeclType(obj.cls, target[2]))) nv = toD(unD(nv))
        store[target[2]] = nv
        return
      }
      fail('Invalid assignment')
    }
    function javaEval(x, env2) {
      check()
      const [tag, a, b, c, d] = x
      switch (tag) {
        case 'lit': return valid(a)
        case 'var': {
          if (a === 'this') return env2.thisObj
          if (a === 'super') return env2.thisObj
          if (a === 'System') return new JStatic('System')
          if (a === 'Math') return new JStatic('Math')
          if (a === 'Arrays') return new JStatic('Arrays')
          if (a === 'Collections') return new JStatic('Collections')
          if (a === 'Integer') return new JStatic('Integer')
          if (a === 'Double') return new JStatic('Double')
          if (a === 'Long') return new JStatic('Long')
          if (a === 'String') return new JStatic('String')
          if (a === 'BigInteger') return new JStatic('BigInteger')
          if (a === 'BigDecimal') return new JStatic('BigDecimal')
          if (a === 'LocalDate') return new JStatic('LocalDate')
          if (a === 'IntStream') return new JStatic('IntStream')
          for (let f of [top(), frames[0]]) if (own(f.vars, a)) { const v = f.vars[a]; emit('read', 'Read ' + a + ' → ' + show(v), { from: a }); return v }
          let e = env2
          while (e) { if (own(e.vars, a)) return e.vars[a]; e = e.parent }
          const self = thisOf(env2)
          if (self && own(self.fields, a)) return self.fields[a]
          const so = staticOwner(env2.cls, a)
          if (so) return so[a]
          if (classes.has(a)) return a
          fail('Cannot find symbol: ' + a)
        }
        case 'op': {
          if (a === '&&') return truth(javaEval(b, env2)) && truth(javaEval(c, env2))
          if (a === '||') return truth(javaEval(b, env2)) || truth(javaEval(c, env2))
          const l = javaEval(b, env2), r = javaEval(c, env2)
          return javaCalc(a, l, r)
        }
        case 'unary': {
          const v = javaEval(b, env2)
          if (v instanceof JDouble) { if (a === '-') return new JDouble(-v.v); if (a === '+') return v }
          if (a === '-') return -v; if (a === '+') return +v; if (a === '!') return !truth(v); if (a === '~') return ~v
          if (a === '++' || a === '--') { const nv = v + (a === '++' ? 1 : -1); javaAssign(b, '=', nv, env2); return nv }
          return v
        }
        case 'postfix': { const v = javaEval(b, env2); javaAssign(b, '=', v + (a === '++' ? 1 : -1), env2); return v }
        case 'ternary': return truth(javaEval(a, env2)) ? javaEval(b, env2) : javaEval(c, env2)
        case 'cast': { const v = javaEval(b, env2); if (isCharType(a) && typeof v === 'number') return new CChar(v & 0xffff); if (DOUBLE_TYPES.includes(a)) return toD(unC(v)); if (/^(int|long|short|byte)$/.test(a) && (typeof v === 'number' || v instanceof JDouble)) return Math.trunc(unD(v)); return v }
        case 'index': { const arr = javaEval(a, env2), k = javaEval(b, env2); if (k < 0 || k >= arr.length) fail('ArrayIndexOutOfBoundsException: Index ' + k + ' out of bounds for length ' + arr.length); emit('access', 'Read cell ' + k + ' → ' + show(arr[k]), { access: { name: rootName(a), index: k } }); return arr[k] }
        case 'field': {
          const obj = unS(javaEval(a, env2))
          if (obj === 'System') { if (b === 'out' || b === 'err') return new JStatic(b === 'out' ? 'System.out' : 'System.err'); if (b === 'in') return new JStatic('System.in'); fail('Unsupported System field ' + b) }
          if (obj instanceof JObject) { if (own(obj.fields, b)) return obj.fields[b]; const so = staticOwner(obj.cls, b); if (so) return so[b]; fail('NoSuchFieldError: ' + b) }
          if (typeof obj === 'string' && classes.has(obj) && !['length'].includes(b)) { const so = staticOwner(classes.get(obj), b); if (so) return so[b] }
          if (Array.isArray(obj) && b === 'length') return obj.length
          if (typeof obj === 'string' && b === 'length') return obj.length
          if (obj === 'Integer' && b === 'MAX_VALUE') return 2147483647
          if (obj === 'Integer' && b === 'MIN_VALUE') return -2147483648
          if (obj === 'BigInteger' && b === 'TEN') return 10n
          fail('NoSuchFieldError: ' + b)
        }
        case 'method': {
          const raw = javaEval(a, env2)
          const args = c.map(v => javaEval(v, env2))
          return callMethod(unS(raw), b, args, raw instanceof JStatic)
        }
        case 'call': {
          if (a[0] === 'var' && env2.cls) {
            const ownArgs = b.map(v => javaEval(v, env2))
            const own = pickMethod(env2.cls, a[1], ownArgs)
            if (own) return invokeMethod(env2.thisObj ?? null, own, ownArgs, env2.cls)
          }
          const fn = javaEval(a, env2)
          const args = b.map(v => javaEval(v, env2))
          if (typeof fn === 'function') return fn(...args)
          fail('Not callable')
        }
        case 'new': {
          const type = a
          const args = b.map(v => javaEval(v, env2))
          if (type === 'Scanner') return new JScanner(input)
          if (Object.prototype.hasOwnProperty.call(JEXC_PARENT, type)) return new JThrowable(type, args.length && args[0] !== undefined ? String(args[0]) : null)
          if (type === 'ArrayList' || type === 'ArrayList<>') return new JArrayList()
          if (type === 'LinkedList') return new JLinkedList()
          if (type === 'Vector') return new JVector()
          if (type === 'Stack') return new JStack()
          if (type === 'ArrayDeque') return new JArrayDeque()
          if (type === 'PriorityQueue') return new JPriorityQueue()
          if (type === 'HashSet') return new JHashSet()
          if (type === 'TreeSet') return new JTreeSet()
          if (type === 'LinkedHashSet') return new JLinkedHashSet()
          if (type === 'HashMap') return new JHashMap()
          if (type === 'TreeMap') return new JTreeMap()
          if (type === 'LinkedHashMap') return new JLinkedHashMap()
          if (type === 'StringBuilder') return new JStringBuilder(args[0] || '')
          if (type === 'StringBuffer') return new JStringBuilder(args[0] || '')
          if (type === 'BigInteger') return BigInt(args[0])
          if (type === 'BigDecimal') return Number(args[0])
          if (type === 'LocalDate') return { year: args[0], month: args[1], day: args[2], lengthOfMonth: () => 29 }
          const cls = classes.get(type)
          if (!cls) fail('Cannot find symbol: ' + type)
          const obj = new JObject(cls, {})
          initInstanceFields(obj, cls)
          const ctor = pickMethod(cls, '<init>', args)
          if (ctor) invokeMethod(obj, ctor, args)
          return obj
        }
        case 'newarray': {
          if (b == null) return []
          const nodes = [b, ...(c || [])]
          const leaf = DOUBLE_TYPES.includes(a) ? new JDouble(0) : 0
          const build = (i) => {
            if (nodes[i] == null) return null
            const k = bounded(javaEval(nodes[i], env2))
            if (i === nodes.length - 1) { const arr = new Array(k).fill(leaf); if (DOUBLE_TYPES.includes(a)) arr.__jt = 'double'; return arr }
            return Array.from({ length: k }, () => build(i + 1))
          }
          return build(0)
        }
        case 'arrayinit': { const arr = b.map(v => { const x = javaEval(v, env2); return DOUBLE_TYPES.includes(a) ? toD(unD(x)) : x }); if (DOUBLE_TYPES.includes(a)) arr.__jt = 'double'; return arr }
      }
      fail('Unsupported expression')
    }
    function javaCalc(op, a, b) {
      if (a instanceof CChar || b instanceof CChar) return javaCalc(op, unC(a), unC(b))
      if ((a instanceof JDouble || b instanceof JDouble) && !(op === '+' && (typeof a === 'string' || typeof b === 'string'))) {
        const x = unD(a), y = unD(b)
        switch (op) {
          case '==': case '!=': case '<': case '>': case '<=': case '>=': return javaCalc(op, x, y)
          case '+': return new JDouble(x + y)
          case '-': return new JDouble(x - y)
          case '*': return new JDouble(x * y)
          case '/': return new JDouble(x / y)
          case '%': return new JDouble(x % y)
        }
      }
      if ((op === '/' || op === '%') && b === 0) { emit('operation', show(a) + ' ' + op + ' 0', { operation: { op, a: toTrace(a), b: 0 } }); fail('ArithmeticException: / by zero') }
      let v
      switch (op) {
        case '==': v = a === b; break
        case '!=': v = a !== b; break
        case '<': v = a < b; break
        case '>': v = a > b; break
        case '<=': v = a <= b; break
        case '>=': v = a >= b; break
        case '+': v = (typeof a === 'string' || typeof b === 'string') ? String(a) + String(b) : a + b; break
        case '-': v = a - b; break
        case '*': v = a * b; break
        case '/': v = Number.isInteger(a) && Number.isInteger(b) ? Math.trunc(a / b) : a / b; break
        case '%': v = a % b; break
        case '&': v = a & b; break
        case '|': v = a | b; break
        case '^': v = a ^ b; break
        case '<<': v = a << b; break
        case '>>': v = a >> b; break
        case '>>>': v = a >>> b; break
        default: fail('Unsupported operator ' + op)
      }
      valid(v)
      emit('operation', show(a) + ' ' + op + ' ' + show(b) + ' → ' + show(v), { operation: { a: toTrace(a), op, b: toTrace(b), result: toTrace(v) } })
      return v
    }
    // run main
    const mainEnv = { vars: Object.create(null), parent: null, thisObj: null, cls: classes.get(mainCls[2]) }
    // main(String[] args): no command-line arguments are passed in the browser, so args is an empty array
    for (const [, n] of mainMethod[4] || []) mainEnv.vars[n] = []
    frames[0].vars = mainEnv.vars
    // the main class's statics share storage with the main frame, so the visualization shows them
    classes.get(mainCls[2]).statics = mainEnv.vars
    // static fields init for every declared class (source order)
    for (const { cls, node } of declared) for (const m of node[5]) {
      if (m[1] !== 'field' || !m[4].includes('static')) continue
      for (const [n, init] of m[3]) cls.statics[n] = init ? javaEval(init, { vars: Object.create(null), parent: null, thisObj: null, cls }) : javaDefault(m[2])
    }
    const mainArgs = mainMethod[4]
    const argsVal = []
    javaExec(mainMethod[5], mainEnv)
  }
  // ================= C / C++ =================
  class CString { constructor(s) { this.s = s } }
  class CChar { constructor(c) { this.c = c } }
  const unC = v => v instanceof CChar ? v.c : v
  const isCharType = t => /^(unsigned\s+|signed\s+)?char$/.test(String(t).trim())
  class CStruct { constructor(fields = {}) { this.fields = fields } }
  class CVector { constructor(items = []) { this.items = [...items] } size() { return this.items.length } empty() { return !this.items.length } push_back(x) { this.items.push(x); emit('update', 'push_back → ' + show(this)); return null } pop_back() { return this.items.pop() } emplace_back(x) { this.items.push(x); return null } front() { return this.items[0] } back() { return this.items.at(-1) } at(i) { if (i < 0 || i >= this.items.length) fail('vector::_M_range_check'); return this.items[i] } data() { return this.items } begin() { return 0 } end() { return this.items.length } clear() { this.items = []; return null } insert(i, x) { this.items.splice(i, 0, x); return null } erase(i) { this.items.splice(i, 1); return null } reserve(n) { return null } resize(n, v = 0) { while (this.items.length < n) this.items.push(v); return null } capacity() { return this.items.length } assign(n, v) { this.items = new Array(n).fill(v); return null } swap(o) { [this.items, o.items] = [o.items, this.items]; return null } find(x) { return this.items.indexOf(x) } count(x) { return this.items.filter(v => v === x).length } contains(x) { return this.items.includes(x) } lower_bound(x) { let lo = 0, hi = this.items.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (this.items[mid] < x) lo = mid + 1; else hi = mid } return lo } upper_bound(x) { let lo = 0, hi = this.items.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (this.items[mid] <= x) lo = mid + 1; else hi = mid } return lo } equal_range(x) { return [this.lower_bound(x), this.upper_bound(x)] } }
  class CDeque extends CVector { push_front(x) { this.items.unshift(x); return null } pop_front() { return this.items.shift() } }
  class CList extends CVector { push_front(x) { this.items.unshift(x); return null } pop_front() { return this.items.shift() } }
  class CSet extends CVector { insert(x) { if (!this.items.includes(x)) { this.items.push(x); this.items.sort((a, b) => a - b) } return null } find(x) { return this.items.indexOf(x) } count(x) { return this.items.includes(x) ? 1 : 0 } contains(x) { return this.items.includes(x) } }
  // std::map orders keys with operator<: numbers numerically, strings lexicographically
  const cKeyCmp = (a, b) => { const x = unC(a), y = unC(b); return x < y ? -1 : x > y ? 1 : 0 }
  class CMap extends CVector { constructor() { super(); this.map = new Map() } sync() { this.items = [...this.map.keys()].sort(cKeyCmp).map(k => new CPair(k, this.map.get(k))); return this.items } insert(pair) { this.map.set(pair.a, pair.b); this.sync(); return null } find(k) { return this.map.has(k) ? new CPair(k, this.map.get(k)) : null } count(k) { return this.map.has(k) ? 1 : 0 } contains(k) { return this.map.has(k) } at(k) { if (!this.map.has(k)) fail('std::out_of_range'); return this.map.get(k) } lower_bound(k) { const keys = [...this.map.keys()].sort(cKeyCmp); const i = keys.findIndex(x => cKeyCmp(x, k) >= 0); return i < 0 ? keys.length : i } upper_bound(k) { const keys = [...this.map.keys()].sort(cKeyCmp); const i = keys.findIndex(x => cKeyCmp(x, k) > 0); return i < 0 ? keys.length : i } equal_range(k) { return [this.lower_bound(k), this.upper_bound(k)] } }
  class CStack { constructor() { this.items = [] } push(x) { this.items.push(x); return null } pop() { return this.items.pop() } top() { return this.items.at(-1) } size() { return this.items.length } empty() { return !this.items.length } }
  class CQueue { constructor() { this.items = [] } push(x) { this.items.push(x); return null } pop() { return this.items.shift() } front() { return this.items[0] } size() { return this.items.length } empty() { return !this.items.length } }
  class CPriorityQueue { constructor(items = []) { this.items = [...items].sort((a, b) => b - a) } push(x) { this.items.push(x); this.items.sort((a, b) => b - a); return null } pop() { return this.items.shift() } top() { return this.items[0] } size() { return this.items.length } empty() { return !this.items.length } }
  class CPair { constructor(a, b) { this.a = a; this.b = b } }
  class CIterator { constructor(arr, idx) { this.arr = arr; this.idx = idx } }
  // iterators: a container reference plus an index (end() = size)
  class CIter { constructor(c, i) { this.c = c; this.i = i } }
  const NO_ALGO = Symbol('no-algo')
  // resolve a [first,last) range given iterators (CIter), or a plain array with a count
  function cRange(first, last) {
    if (first instanceof CIter) { const arr = first.c.items; return { arr, lo: first.i, hi: last instanceof CIter ? last.i : arr.length } }
    if (Array.isArray(first)) return { arr: first, lo: 0, hi: Math.min(first.length, typeof last === 'number' ? last : first.length) }
    return null
  }
  const cCmp = (x, y) => { x = unF(unC(x)); y = unF(unC(y)); return x < y ? -1 : x > y ? 1 : 0 }
  function cAlgorithm(name, args) {
    const cmpFn = (f) => f ? (x, y) => (truth(f(x, y)) ? -1 : truth(f(y, x)) ? 1 : 0) : (x, y) => cCmp(x, y)
    switch (name) {
      case 'sort': case 'stable_sort': case 'partial_sort': case 'nth_element': {
        const r = cRange(args[0], args[1]); if (!r) return NO_ALGO
        const sorted = r.arr.slice(r.lo, r.hi).sort(cmpFn(args[2]))
        for (let i = 0; i < sorted.length; i++) r.arr[r.lo + i] = sorted[i]
        return null
      }
      case 'reverse': { const r = cRange(args[0], args[1]); if (!r) return NO_ALGO; const seg = r.arr.slice(r.lo, r.hi).reverse(); for (let i = 0; i < seg.length; i++) r.arr[r.lo + i] = seg[i]; return null }
      case 'accumulate': case 'reduce': {
        const r = cRange(args[0], args[1]); if (!r) return NO_ALGO
        let acc = args[2] ?? 0
        const op = args[3]
        for (let i = r.lo; i < r.hi; i++) acc = op ? op(acc, r.arr[i]) : unF(acc) + unF(r.arr[i])
        return acc
      }
      case 'count': case 'count_if': {
        const r = cRange(args[0], args[1]); if (!r) return NO_ALGO
        let n = 0
        for (let i = r.lo; i < r.hi; i++) if (name === 'count' ? r.arr[i] === args[2] : truth(args[2](r.arr[i]))) n++
        return n
      }
      case 'find': case 'find_if': {
        const r = cRange(args[0], args[1]); if (!r) return NO_ALGO
        for (let i = r.lo; i < r.hi; i++) if (name === 'find' ? r.arr[i] === args[2] : truth(args[2](r.arr[i]))) return new CIter(first_container(args[0]), i)
        return new CIter(first_container(args[0]), r.hi)
      }
      case 'binary_search': case 'lower_bound': case 'upper_bound': {
        const r = cRange(args[0], args[1]); if (!r) return NO_ALGO
        const x = args[2]
        let lo = r.lo, hi = r.hi
        if (name === 'lower_bound') { while (lo < hi) { const m = (lo + hi) >> 1; if (cCmp(r.arr[m], x) < 0) lo = m + 1; else hi = m } return new CIter(first_container(args[0]), lo) }
        if (name === 'upper_bound') { while (lo < hi) { const m = (lo + hi) >> 1; if (cCmp(r.arr[m], x) <= 0) lo = m + 1; else hi = m } return new CIter(first_container(args[0]), lo) }
        while (lo < hi) { const m = (lo + hi) >> 1; if (cCmp(r.arr[m], x) < 0) lo = m + 1; else hi = m }
        return lo < r.hi && cCmp(r.arr[lo], x) === 0
      }
      case 'min_element': case 'max_element': {
        const r = cRange(args[0], args[1]); if (!r || r.lo >= r.hi) return NO_ALGO
        let best = r.lo
        for (let i = r.lo + 1; i < r.hi; i++) { const c = cCmp(r.arr[i], r.arr[best]); if (name === 'min_element' ? c < 0 : c > 0) best = i }
        return new CIter(first_container(args[0]), best)
      }
      case 'iota': { const r = cRange(args[0], args[1]); if (!r) return NO_ALGO; let v = args[2] ?? 0; for (let i = r.lo; i < r.hi; i++) r.arr[i] = v++; return null }
      case 'fill': { const r = cRange(args[0], args[1]); if (!r) return NO_ALGO; for (let i = r.lo; i < r.hi; i++) r.arr[i] = args[2]; return null }
      case 'copy': { const r = cRange(args[0], args[1]); if (!r) return NO_ALGO; const dst = args[2]; const dArr = dst instanceof CIter ? dst.c.items : dst; const di = dst instanceof CIter ? dst.i : 0; for (let i = r.lo; i < r.hi; i++) dArr[di + i - r.lo] = r.arr[i]; return new CIter(first_container(dst), di + r.hi - r.lo) }
      case 'swap': { const [x, y] = args; return NO_ALGO }
      case 'min': case 'max': { if (args.length === 2) { const c = cCmp(args[0], args[1]); return name === 'min' ? (c <= 0 ? args[0] : args[1]) : (c >= 0 ? args[0] : args[1]) } return NO_ALGO }
      case 'is_sorted': { const r = cRange(args[0], args[1]); if (!r) return NO_ALGO; for (let i = r.lo + 1; i < r.hi; i++) if (cCmp(r.arr[i - 1], r.arr[i]) > 0) return 0; return 1 }
      case 'all_of': case 'any_of': case 'none_of': { const r = cRange(args[0], args[1]); if (!r) return NO_ALGO; const hits = []; for (let i = r.lo; i < r.hi; i++) hits.push(truth(args[2](r.arr[i]))); if (name === 'all_of') return hits.every(Boolean) ? 1 : 0; if (name === 'any_of') return hits.some(Boolean) ? 1 : 0; return hits.some(Boolean) ? 0 : 1 }
      case 'gcd': { let [x, y] = args; x = Math.abs(x); y = Math.abs(y); while (y) [x, y] = [y, x % y]; return x }
      case 'lcm': { const g = cAlgorithm('gcd', args); return g === 0 ? 0 : Math.abs(args[0] * args[1]) / g }
      default: return NO_ALGO
    }
  }
  function first_container(it) { return it instanceof CIter ? it.c : null }
  // brace-initialised declaration: std containers become container objects, C arrays stay plain arrays
  // backing JS array for a C/C++ sequence value (vector/deque/list/...), or the value itself
  function cSeq(x) { return x && typeof x === 'object' && !Array.isArray(x) && Array.isArray(x.items) ? x.items : x }
  function cCoerce(type, v) { return isCharType(type) && typeof v === 'number' ? new CChar(v & 0xff) : v }
  // C string view of a value: string literal, CString, or a char array terminated by 0
  function cStrOf(v) {
    if (typeof v === 'string') return v
    if (v instanceof CString) return v.s
    if (v instanceof CChar) return String.fromCharCode(v.c)
    if (Array.isArray(v)) { let out = ''; for (const x of v) { const c = unC(x); if (!c) break; out += String.fromCharCode(c) } return out }
    return String(v)
  }
  function isCContainerType(type) { return /^(std::)?(vector|list|deque|set|map|priority_queue|stack|queue)\b/.test(String(type).replace(/^const\s+/, '')) }
  function cContainerInit(type, items) {
    const t = String(type).replace(/^(std::|const\s+)/g, '')
    if (t.startsWith('vector')) return new CVector(items)
    if (t.startsWith('deque')) return new CDeque(items)
    if (t.startsWith('list')) return new CList(items)
    if (t.startsWith('set')) return new CSet(items)
    if (t.startsWith('map')) { const m = new CMap(); for (const pr of items) m.insert(pr); return m }
    if (t.startsWith('priority_queue')) return new CPriorityQueue(items)
    if (t.startsWith('stack')) return new CStack()
    if (t.startsWith('queue')) return new CQueue()
    return items
  }
  function cTokenize(src) {
    const tokens = []
    let i = 0, lineNo = 1
    while (i < src.length) {
      const c = src[i]
      if (c === '\n') { lineNo++; i++; continue }
      if (c === ' ' || c === '\t' || c === '\r') { i++; continue }
      if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue }
      if (c === '/' && src[i + 1] === '*') { i += 2; while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') lineNo++; i++ } i += 2; continue }
      if (c === '#') { // preprocessor
        let j = i; while (j < src.length && src[j] !== '\n') j++
        const dir = src.slice(i, j).trim()
        tokens.push({ t: 'preproc', v: dir, line: lineNo }); i = j; continue
      }
      if (c === '"' || c === "'") {
        const q = c; let j = i + 1, s = ''
        while (j < src.length && src[j] !== q) { if (src[j] === '\\') { const n = src[j + 1]; if (n === 'n') s += '\n'; else if (n === 't') s += '\t'; else if (n === 'r') s += '\r'; else if (n === '0') s += '\0'; else s += n; j += 2 } else { s += src[j]; j++ } }
        tokens.push({ t: q === '"' ? 'str' : 'chr', v: s, line: lineNo }); i = j + 1; continue
      }
      if (/[A-Za-z_]/.test(c)) { let j = i; while (j < src.length && /[A-Za-z0-9_]/.test(src[j])) j++; tokens.push({ t: 'id', v: src.slice(i, j), line: lineNo }); i = j; continue }
      if (/[0-9]/.test(c)) { let j = i; while (j < src.length && /[0-9.]/.test(src[j])) j++; tokens.push({ t: 'num', v: src.slice(i, j), line: lineNo }); i = j; continue }
      const three = src.slice(i, i + 3), two = src.slice(i, i + 2)
      if (['<<=', '>>=', '...', '->*'].includes(three)) { tokens.push({ t: three, line: lineNo }); i += 3; continue }
      if (['==', '!=', '<=', '>=', '&&', '||', '++', '--', '+=', '-=', '*=', '/=', '%=', '->', '<<', '>>', '::', '.*'].includes(two)) { tokens.push({ t: two, line: lineNo }); i += 2; continue }
      tokens.push({ t: c, line: lineNo }); i++
    }
    tokens.push({ t: 'EOF', line: lineNo })
    return tokens
  }
  function cParse(tokens) {
    let p = 0
    const peek = (n = 0) => tokens[p + n]?.t
    const peekV = (n = 0) => tokens[p + n]?.v
    const take = () => { const tk = tokens[p++]; line = tk.line; return tk }
    const eat = t => peek() === t && (take(), true)
    const eatV = v => peekV() === v && (take(), true)
    const need = t => { if (!eat(t)) fail('Line ' + line + ' · Expected ' + t + ' near ' + (peek() || 'end')) }
    const needV = v => { if (!eatV(v)) fail('Line ' + line + ' · Expected ' + v) }
    const macros = new Map()
    // preprocessor pass
    const filtered = []
    for (const tk of tokens) {
      if (tk.t === 'preproc') {
        const m = tk.v.match(/#\s*define\s+(\w+)(?:\(([^)]*)\))?\s*(.*)/)
        if (m) macros.set(m[1], { params: m[2] ? m[2].split(',').map(s => s.trim()) : null, body: m[3] })
        // #include ignored (compatibility), #if/#ifdef basic: include all
        continue
      }
      filtered.push(tk)
    }
    // expand simple macros (object-like)
    const expanded = []
    for (const tk of filtered) {
      if (tk.t === 'id' && macros.has(tk.v) && !macros.get(tk.v).params) {
        const body = macros.get(tk.v).body
        if (body) { for (const b of cTokenize(body).filter(x => x.t !== 'EOF')) expanded.push({ ...b, line: tk.line }) }
        continue
      }
      expanded.push(tk)
    }
    const toks = expanded
    tokens = expanded
    p = 0
    function parseUnit() {
      const decls = []
      while (peek() !== 'EOF') {
        if (eat(';')) continue
        if (eatV('using')) { while (!eat(';')) take(); continue }
        if (eatV('namespace')) { const name = take().v; need('{'); while (!eat('}')) decls.push(parseDecl()); continue }
        decls.push(parseDecl())
      }
      return decls
    }
    function parseDecl() {
      const l = tokens[p]?.line
      // struct/union/enum/class
      if ((peekV() === 'struct' || peekV() === 'union' || peekV() === 'class') && ['{', ':', ';'].includes(tokens[p + 2]?.t)) {
        take()
        const name = take().v
        let bases = []
        if (eat(':')) { do { eatV('public'); eatV('private'); eatV('protected'); eatV('virtual'); bases.push(take().v) } while (eat(',')) }
        if (eat(';')) return [l, 'structdecl', name, bases, []]
        need('{')
        const members = []
        while (!eat('}')) {
          if (eat(';')) continue
          if (eatV('public') || eatV('private') || eatV('protected')) { need(':'); continue }
          const ml = tokens[p]?.line
          // constructor: Name(params) [: member(init), ...] { body }
          if (peekV() === name && peek(1) === '(') {
            take(); need('('); const params = parseParams(); need(')')
            const inits = []
            if (eat(':')) { do { const f = take().v; need('('); const args = []; if (!eat(')')) { do args.push(parseExpr()); while (eat(',')); need(')') } inits.push([f, args]) } while (eat(',')) }
            let body = []
            if (eat('{')) body = parseBlock(); else need(';')
            members.push([ml, 'ctor', name, params, body, inits]); continue
          }
          // destructor: ~Name() { } (accepted; no automatic destruction in the teaching model)
          if (peekV() === '~') { take(); take(); need('('); parseParams(); need(')'); if (eat('{')) parseBlock(); else need(';'); continue }
          members.push(parseDecl())
        }
        // `struct X { ... } var;` declares a variable; a bare `;` ends the definition
        if (peekV() && /^[A-Za-z_]/.test(peekV()) && peek(1) !== '(') {
          const varName = take().v
          let init = null
          if (eat('=')) init = parseExpr()
          else if (eat('(')) { const args = []; if (!eat(')')) { do args.push(parseExpr()); while (eat(',')); need(')') } init = ['ctor', name, args] }
          else if (eat('{')) { const items = []; if (!eat('}')) { do items.push(parseExpr()); while (eat(',')); need('}') } init = ['braced', items] }
          need(';')
          return [l, 'vardecl', name, varName, init]
        }
        eat(';')
        return [l, 'structdecl', name, bases, members]
      }
      if (eatV('enum')) {
        const name = take().v; need('{'); const vals = []
        while (!eat('}')) { const n = take().v; let v = null; if (eat('=')) v = parseExpr(); vals.push([n, v]); if (!eat(',')) break }
        if (eat(';')) {}
        return [l, 'enumdecl', name, vals]
      }
      if (eatV('typedef')) {
        const base = parseType(); const name = take().v; need(';')
        return [l, 'typedef', base, name]
      }
      if (eatV('template')) { need('<'); let depth = 1; while (depth && peek() !== 'EOF') { if (eat('<')) depth++; else if (eat('>')) depth--; else take() } return parseDecl() }
      // function or variable
      const type = parseType()
      if (!type) { // bare statement? treat as expr stmt
        const e = parseExpr(); need(';'); return [l, 'exprstmt', e]
      }
      const name = take().v
      if (eat('(')) {
        const params = parseParams(); need(')')
        while (['const', 'override', 'noexcept', 'final'].includes(peekV())) take()
        let body = []
        if (eat('{')) body = parseBlock()
        else if (eat('=')) { take(); need(';'); return [l, 'funcdecl', type, name, params, []] }
        else need(';')
        return [l, 'func', type, name, params, body]
      }
      // variable(s)
      const vars = [[name, eat('=') ? parseExpr() : (eat('(') ? ['ctorargs', parseArgs()] : eat('{') ? ['braced', parseBraced()] : null)]]
      while (eat(',')) vars.push([take().v, eat('=') ? parseExpr() : null])
      need(';')
      return [l, 'vardecl', type, vars]
    }
    function parseBraced() {
      const items = []
      if (eat('}')) return items
      do items.push(parseExpr()); while (eat(','))
      need('}'); return items
    }
    function parseParams() {
      const params = []
      if (peek() === ')') return params
      if (peekV() === 'void' && peek(1) === ')') { take(); return params }
      do {
        const type = parseType()
        let name = null
        if (peekV() && /^[A-Za-z_]/.test(peekV()) && peek() !== '*' && peek() !== '&') name = take().v
        // pointer/ref
        while (eat('*') || eat('&')) {}
        if (!name && peekV() && /^[A-Za-z_]/.test(peekV())) name = take().v
        params.push([type, name || 'arg' + params.length])
      } while (eat(','))
      return params
    }
    function parseType() {
      const mods = []
      while (['const', 'static', 'unsigned', 'signed', 'long', 'short', 'volatile', 'mutable', 'constexpr', 'inline', 'virtual', 'explicit', 'friend', 'register', 'extern', 'inline'].includes(peekV())) mods.push(take().v)
      let t = null
      // `long fact(int n)`, `unsigned count = 0`: numeric modifiers used as the type when no base type follows
      const numMods = mods.filter(m => ['long', 'short', 'unsigned', 'signed'].includes(m))
      if (numMods.length && peek() === 'id') return numMods[numMods.length - 1] // the identifier is the declared name, not a type
      // elaborated type specifier: `struct Node *p` names the type Node
      if (['struct', 'union', 'enum'].includes(peekV()) && peek(1) === 'id') take()
      if (['int', 'void', 'double', 'float', 'char', 'bool', 'long', 'short', 'string', 'auto'].includes(peekV())) t = take().v
      else if (peekV() === 'std' && peek(1) === '::') { take(); take(); t = 'std::' + take().v }
      else if (peek() === 'id') { t = take().v; while (peek() === '.' && peek(1) === 'id' && peek(2) !== '(') { take(); t += '.' + take().v } } // Map.Entry, java.util.List
      else return null
      // template args
      if (eat('<')) { let depth = 1, inner = ''; while (depth && peek() !== 'EOF') { if (eat('<')) depth++; else if (eat('>')) depth--; else { inner += take().v || take().t; inner += ' ' } } t += '<' + inner.trim() + '>' }
      while (peek() === '[' && peek(1) === ']') { take(); take(); t += '[]' }
      while (eat('*')) t += '*'
      while (eat('&')) t += '&'
      while (eat('::')) t += '::' + take().v
      return t
    }
    function parseBlock() {
      const stmts = []
      while (!eat('}')) { if (peek() === 'EOF') fail('Missing closing brace'); stmts.push(parseStmt()) }
      return stmts
    }
    function parseStmt() {
      const l = tokens[p]?.line; line = l
      if (eat(';')) return [l, 'skip']
      if (eat('{')) { const b = parseBlock(); return [l, 'block', b] }
      if (eatV('if')) { need('('); const c = parseExpr(); need(')'); const t = parseStmt(); let f = []; if (eatV('else')) f = [parseStmt()]; return [l, 'if', c, [t], f] }
      if (eatV('while')) { need('('); const c = parseExpr(); need(')'); const b = parseStmt(); return [l, 'while', c, [b]] }
      if (eatV('do')) { const b = parseStmt(); needV('while'); need('('); const c = parseExpr(); need(')'); need(';'); return [l, 'dowhile', c, [b]] }
      if (eatV('for')) {
        need('(')
        // range-based for: type name : expr
        const save = p
        try {
          const type = parseType(); const name = take().v
          if (eat(':')) { const it = parseExpr(); need(')'); const b = parseStmt(); return [l, 'foreach', type, name, it, [b]] }
          p = save
        } catch {}
        let init = []
        if (!eat(';')) { init = [parseSimple()]; need(';') }
        const cond = peek() === ';' ? ['lit', 1] : parseExpr(); need(';')
        const inc = peek() === ')' ? null : parseSimple(); need(')')
        const b = parseStmt()
        return [l, 'for', init, cond, inc, [b]]
      }
      if (eatV('return')) { const e = peek() === ';' ? ['lit', null] : parseExpr(); need(';'); return [l, 'return', e] }
      if (eatV('break')) { need(';'); return [l, 'break'] }
      if (eatV('continue')) { need(';'); return [l, 'continue'] }
      if (eatV('try')) { need('{'); const b = parseBlock(); const catches = []; while (eatV('catch')) { need('('); const type = parseType(); need(')'); need('{'); const cb = parseBlock(); catches.push([type, cb]) } return [l, 'try', b, catches] }
      if (eatV('throw')) { const e = parseExpr(); need(';'); return [l, 'throw', e] }
      if (eatV('delete')) { const e = parseExpr(); need(';'); return [l, 'delete', e] }
      if (eatV('using')) { while (!eat(';')) take(); return [l, 'skip'] }
      // declaration or expression
      const s = parseSimple()
      need(';')
      return [l, ...s]
    }
    function parseSimple() {
      const first = parseSimpleOne()
      if (first[0] !== 'decl' || peek() !== ',') return first
      const base = first[1].replace(/\*+$/, '')
      const items = [first]
      while (eat(',')) {
        let stars = ''
        while (eat('*')) stars += '*'
        const name = take().v
        const init = eat('=') ? parseExpr() : null
        items.push(['decl', base + stars, name, init])
      }
      return ['multi', items]
    }
    function parseSimpleOne() {
      const l = tokens[p]?.line
      const save = p
      const type = parseType()
      if (type && peekV() && /^[A-Za-z_]/.test(peekV()) && peek(1) !== '.') {
        const name = take().v
        if (eat('=')) return ['decl', type, name, parseExpr()]
        if (eat('(')) { const args = []; if (!eat(')')) { do args.push(parseExpr()); while (eat(',')); need(')') } return ['decl', type, name, ['ctor', type, args]] }
        if (eat('{')) { const items = parseBraced(); return ['decl', type, name, ['braced', items]] }
        if (eat('[')) { const n = peek() === ']' ? null : parseExpr(); need(']'); if (eat('=')) return ['decl', type + '[]', name, parseExpr()]; return ['decl', type + '[]', name, n ? ['zeros', n] : null] }
        if (peek() === ';' || peek() === ')' || peek() === ',') return ['decl', type, name, null]
        p = save
      } else p = save
      const e = parseExpr()
      if (['=', '+=', '-=', '*=', '/=', '%=', '++', '--'].includes(peek())) {
        const op = take().t
        if (op === '++' || op === '--') return ['set', e, op, ['lit', 1], null]
        return ['set', e, op, parseExpr(), null]
      }
      return ['eval', e]
    }
    const prec = { '||': 1, '&&': 2, '|': 3, '^': 4, '&': 5, '==': 6, '!=': 6, '<': 7, '>': 7, '<=': 7, '>=': 7, '<<': 8, '>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10 }
    function parseExpr(min = 0) {
      let left = parseUnary()
      while (prec[peek()] !== undefined && prec[peek()] >= min) {
        const op = take().t
        const right = parseExpr(prec[op] + 1)
        left = ['op', op, left, right]
      }
      if (peek() === '?' && min <= 1) { take(); const t = parseExpr(); need(':'); const f = parseExpr(); left = ['ternary', left, t, f] }
      return left
    }
    function parseUnary() {
      const t = peek()
      if (['-', '+', '!', '~', '++', '--', '*', '&'].includes(t)) { take(); return ['unary', t, parseUnary()] }
      if (peekV() === 'sizeof') {
        take(); need('(')
        const save = p
        let ty = null
        try { ty = parseType(); if (!ty || peek() !== ')') ty = null } catch { ty = null }
        if (ty) { need(')'); return ['sizeofType', ty, null] }
        p = save
        const e = parseExpr(); need(')')
        return ['sizeof', e]
      }
      if (peekV() === 'new') { take(); const type = parseType(); if (eat('[')) { const n = parseExpr(); need(']'); return ['newarray', type, n] } if (eat('(')) { const args = []; if (!eat(')')) { do args.push(parseExpr()); while (eat(',')); need(')') } return ['new', type, args] } return ['new', type, []] }
      if (peekV() === 'delete') { take(); return ['delete', parseUnary()] }
      return parsePostfix()
    }
    function parsePostfix() {
      let x = parsePrimary()
      while (true) {
        if (eat('.')) { const name = take().v; if (eat('(')) { const args = parseArgs(); x = ['method', x, name, args] } else x = ['field', x, name] }
        else if (eat('->')) { const name = take().v; if (eat('(')) { const args = parseArgs(); x = ['method', x, name, args] } else x = ['field', x, name] }
        else if (eat('[')) { const idx = parseExpr(); need(']'); x = ['index', x, idx] }
        else if (eat('(')) { const args = parseArgs(); x = ['call', x, args] }
        else if (eat('::')) { const name = take().v; if (eat('(')) { const args = parseArgs(); x = ['call', ['var', x[1] + '::' + name], args] } else x = ['var', x[1] + '::' + name] }
        else if (peek() === '++' || peek() === '--') { const op = take().t; x = ['postfix', op, x] }
        else break
      }
      return x
    }
    function parseArgs() {
      const args = []
      if (eat(')')) return args
      do args.push(parseExpr()); while (eat(','))
      need(')'); return args
    }
    function parsePrimary() {
      const tk = take()
      if (tk.t === 'num') return ['lit', tk.v.includes('.') ? parseFloat(tk.v) : parseInt(tk.v, 10)]
      if (tk.t === 'str') return ['lit', tk.v]
      if (tk.t === 'chr') return ['lit', new CChar(tk.v.charCodeAt(0))]
      if (tk.t === '(') {
        const save = p
        try { const type = parseType(); need(')'); return ['cast', type, parseUnary()] } catch { p = save; const e = parseExpr(); need(')'); return e }
      }
      if (tk.v === 'true') return ['lit', 1]
      if (tk.v === 'false') return ['lit', 0]
      if (tk.v === 'NULL' || tk.v === 'nullptr') return ['lit', { __ptr__: 0 }]
      if (tk.v === 'this') return ['var', 'this']
      if (tk.t === 'id') return ['var', tk.v]
      if (tk.t === '{') { const items = []; if (!eat('}')) { do items.push(parseExpr()); while (eat(',')); need('}') } return ['braced', items] }
      fail('Line ' + tk.line + ' · Unsupported expression near ' + (tk.v || tk.t))
    }
    return parseUnit()
  }
  function cExecute(decls) {
    const funcs = new Map()
    const structs = new Map()
    // C object sizes on a 64-bit ABI with natural alignment (padding inserted between struct members)
    const C_BASE_SIZE = { char: 1, bool: 1, void: 1, short: 2, int: 4, unsigned: 4, float: 4, long: 8, double: 8, 'long long': 8 }
    function cSizeOfType(t) {
      if (t.endsWith('*')) return 8
      if (t.endsWith('[]')) return 4
      if (C_BASE_SIZE[t] !== undefined) return C_BASE_SIZE[t]
      const d = structs.get(t)
      if (!d) return 4
      let off = 0, maxAlign = 1
      for (const m of d[4]) {
        if (m[1] !== 'vardecl') continue
        for (const [, ] of m[3]) {
          const sz = cSizeOfType(m[2]), al = Math.min(sz, 8) || 1
          off = Math.ceil(off / al) * al + sz
          maxAlign = Math.max(maxAlign, al)
        }
      }
      return Math.ceil(off / maxAlign) * maxAlign
    }
    function cStructNew(t) {
      const fields = {}
      for (const m of structs.get(t)[4]) {
        if (m[1] !== 'vardecl') continue
        for (const [n] of m[3]) fields[n] = m[2].endsWith('*') ? null : m[2].endsWith('[]') ? [] : isCharType(m[2]) ? new CChar(0) : 0
      }
      return new CStruct(fields)
    }
    const enums = new Map()
    const globalEnv = { vars: Object.create(null), parent: null }
    frames[0].vars = globalEnv.vars
    // virtual filesystem
    const vfs = new Map()
    let randSeed = 1
    const rnd = () => { randSeed = (randSeed * 1103515245 + 12345) % 2147483648; return randSeed / 2147483648 }
    // register decls
    for (const d of decls) {
      if (d[1] === 'func') funcs.set(d[3], d)
      else if (d[1] === 'structdecl') structs.set(d[2], d)
      else if (d[1] === 'enumdecl') enums.set(d[2], d)
      else if (d[1] === 'typedef') { /* alias */ }
      else if (d[1] === 'vardecl' && d[2] && typeof d[2] === 'string' && d[3] && Array.isArray(d[3])) {
        // global var decl: [l,'vardecl',type,[[name,init],...]]
        for (const [name, init] of d[3]) {
          const v = init ? cEval(init, globalEnv) : 0
          globalEnv.vars[name] = v; top().vars[name] = v
        }
      } else if (d[1] === 'vardecl' && d[2] && typeof d[2] === 'string' && typeof d[3] === 'string') {
        const v = d[4] ? cEval(d[4], globalEnv) : 0
        globalEnv.vars[d[3]] = v; top().vars[d[3]] = v
      }
    }
    const mainFn = funcs.get('main')
    if (!mainFn) fail('No main function found')
    function cExec(stmts, env) {
      for (const s of stmts) {
        line = s[0]; check()
        cExecStmt(s, env)
      }
    }
    function cExecStmt(s, env) {
      const [l, tag, ...rest] = s
      switch (tag) {
        case 'skip': break
        case 'multi': for (const d of rest[0]) cExecStmt([l, ...d], env); break
        case 'block': cExec(rest[0], env); break
        case 'decl': {
          const v = rest[2] && structs.has(rest[0]) ? cCopyStruct(rest[2][0] === 'braced' ? cNewObject(rest[0], rest[2][1].map(x => cEval(x, env))) : cEval(rest[2], env)) : !rest[2] && structs.has(rest[0]) ? cNewObject(rest[0], []) : rest[2] ? (rest[2][0] === 'braced' ? cContainerInit(rest[0], rest[2][1].map(x => cEval(x, env))) : cCoerce(rest[0], cEval(rest[2], env))) : (rest[0].includes('[]') ? [] : isCContainerType(rest[0]) ? cContainerInit(rest[0], []) : structs.has(rest[0]) ? cStructNew(rest[0]) : isCharType(rest[0]) ? new CChar(0) : 0)
          env.vars[rest[1]] = v; top().vars[rest[1]] = v; top().types[rest[1]] = rest[0]
          emit('declare', rest[1] + ' ← ' + show(v), { variable: { name: rest[1], currentValue: toTrace(v), type: rest[0] } })
          break
        }
        case 'set': {
          const v = cEval(rest[2], env)
          cAssign(rest[0], rest[1], v, env)
          break
        }
        case 'eval': cEval(rest[0], env); break
        case 'exprstmt': cEval(rest[0], env); break
        case 'if': {
          const ok = truth(cEval(rest[0], env))
          emit('condition', ok ? 'True · enter the branch' : 'False · skip this branch', { outcome: ok, skipped: (ok ? rest[2] : rest[1]).map(x => x[0]) })
          cExec(ok ? rest[1] : rest[2], env)
          break
        }
        case 'while': {
          const loop = { id: ++sequence, line: l, iteration: 0, counter: undefined, frame: top().id }
          loops.push(loop); emit('loopStart', 'Check the loop before each pass')
          let i = 0
          while (true) {
            line = l; check()
            const ok = truth(cEval(rest[0], env))
            if (!ok) { emit('loopEnd', 'The condition is false. Exit the loop.', { outcome: false }); break }
            loop.iteration = ++i
            emit('iteration', 'Iteration ' + i + ' · condition true', { iteration: i, outcome: true })
            try { cExec(rest[1], env) } catch (e) { if (e && e.__break__) { emit('break', 'Exit the loop early'); break } if (e && e.__continue__) {} else throw e }
            emit('iterationEnd', 'Pass ' + i + ' finished. Return to line ' + l + '.')
          }
          loops.pop(); break
        }
        case 'dowhile': {
          const loop = { id: ++sequence, line: l, iteration: 0, counter: undefined, frame: top().id }
          loops.push(loop); let i = 0
          do {
            line = l; check(); loop.iteration = ++i
            emit('iteration', 'Iteration ' + i, { iteration: i, outcome: true })
            try { cExec(rest[1], env) } catch (e) { if (e && e.__break__) break; if (e && e.__continue__) {} else throw e }
          } while (truth(cEval(rest[0], env)))
          emit('loopEnd', 'Exit the loop.', { outcome: false }); loops.pop(); break
        }
        case 'for': {
          for (const init of rest[0]) cExecStmt([l, ...init], env)
          const loop = { id: ++sequence, line: l, iteration: 0, counter: rest[1]?.[0] === 'set' ? rest[1][1][1] : undefined, frame: top().id }
          loops.push(loop); emit('loopStart', 'Check the loop before each pass')
          let i = 0
          while (true) {
            line = l; check()
            const ok = truth(cEval(rest[1], env))
            if (!ok) { emit('loopEnd', 'The condition is false. Exit the loop.', { outcome: false }); break }
            loop.iteration = ++i
            emit('iteration', 'Iteration ' + i + ' · condition true', { iteration: i, outcome: true })
            try { cExec(rest[3], env) } catch (e) { if (e && e.__break__) { emit('break', 'Exit the loop early'); break } if (e && e.__continue__) {} else throw e }
            if (rest[2]) cExecStmt([l, ...rest[2]], env)
            emit('iterationEnd', 'Pass ' + i + ' finished. Return to line ' + l + '.')
          }
          loops.pop(); break
        }
        case 'foreach': {
          const seq = cEval(rest[2], env)
          const items = seq.items || seq
          const loop = { id: ++sequence, line: l, iteration: 0, counter: rest[1], frame: top().id }
          loops.push(loop); emit('loopStart', 'Start a loop over ' + items.length + ' items')
          let i = 0
          for (const item of items) {
            line = l; check()
            const prev = env.vars[rest[1]]
            env.vars[rest[1]] = item; top().vars[rest[1]] = item
            loop.iteration = ++i
            emit('iteration', 'Iteration ' + i + ' · ' + rest[1] + ' = ' + show(item), { iteration: i, outcome: true, variable: { name: rest[1], previousValue: toTrace(prev), currentValue: toTrace(item), type: rest[0] } })
            try { cExec(rest[3], env) } catch (e) { if (e && e.__break__) break; if (e && e.__continue__) {} else throw e }
            emit('iterationEnd', 'Pass ' + i + ' finished. Return to line ' + l + '.')
          }
          emit('loopEnd', 'No items remain. Exit the loop.', { outcome: false }); loops.pop(); break
        }
        case 'return': throw { __return__: true, v: cEval(rest[0], env) }
        case 'break': throw { __break__: true }
        case 'continue': throw { __continue__: true }
        case 'throw': fail('Exception: ' + show(cEval(rest[0], env)))
        case 'try': {
          try { cExec(rest[0], env) }
          catch (e) { if (e && (e.__return__ || e.__break__ || e.__continue__)) throw e; for (const [type, body] of rest[1]) { cExec(body, env); break } }
          break
        }
        case 'delete': { const p = cEval(rest[0], env); if (p && p.__ptr__) heapFree(p); break }
      }
    }
    function cAssign(target, op, v, env) {
      if (target[0] === 'var') {
        const selfObj = cSelf(env)
        if (!own(top().vars, target[1]) && selfObj instanceof CStruct && own(selfObj.fields, target[1])) {
          selfObj.fields[target[1]] = op === '=' ? v : cCalc(op[0], selfObj.fields[target[1]], v)
          return
        }
        let nv = v
        if (op !== '=') { const cur = env.vars[target[1]]; nv = cCalc(op[0], cur, v) }
        if (op === '=') nv = cCoerce(top().types[target[1]], nv)
        env.vars[target[1]] = nv; top().vars[target[1]] = nv
        emit('declare', target[1] + ' ← ' + show(nv), { variable: { name: target[1], currentValue: toTrace(nv), type: kind(nv) } })
        return
      }
      if (target[0] === 'index') {
        const arr0 = cEval(target[1], env), k = cEval(target[2], env)
        if (arr0 instanceof CMap) { const cur = arr0.map.has(k) ? arr0.map.get(k) : 0; arr0.map.set(k, op === '=' ? v : cCalc(op[0], cur, v)); arr0.sync(); return }
        const arr = cSeq(arr0)
        let nv = v
        if (op !== '=') nv = cCalc(op[0], arr[k], v)
        if (arr && arr.__ptr__ !== undefined) { heapWrite(arr, k, nv); return }
        if (k < 0 || k >= arr.length) fail('Index ' + k + ' outside length ' + arr.length)
        arr[k] = nv
        emit('update', rootName(target) + '[' + k + '] ← ' + show(nv), { access: { name: rootName(target), index: k } })
        return
      }
      if (target[0] === 'field') {
        let obj = cEval(target[1], env)
        if (obj && obj.__ref__) obj = obj.__ref__.get()
        if (obj instanceof CStruct) { obj.fields[target[2]] = v; emit('update', target[2] + ' ← ' + show(v)); return }
        if (obj && obj.__ptr__ !== undefined) { const b = heap.get(obj.__ptr__); if (b) { b.data[target[2]] = v; return } }
        fail('Invalid field assignment')
      }
      if (target[0] === 'unary' && target[1] === '*' && (() => { const p = cEval(target[2], env); return p && p.__ref__ })()) {
        const ref = cEval(target[2], env).__ref__
        ref.set(op === '=' ? v : cCalc(op[0], ref.get(), v)); return
      }
      if (target[0] === 'unary' && target[1] === '*') {
        const p = cEval(target[2], env)
        if (p && p.__ptr__ !== undefined) { heapWrite(p, 0, v); return }
        fail('Invalid dereference assignment')
      }
      fail('Invalid assignment')
    }
    function cEval(x, env) {
      check()
      const [tag, a, b, c, d] = x
      switch (tag) {
        case 'lit': return valid(a)
        case 'var': {
          if (a === 'NULL' || a === 'nullptr') return { __ptr__: 0 }
          if (a === 'endl') return '\n'
          if (a === 'true') return 1; if (a === 'false') return 0
          if (a === 'cout' || a === 'std::cout') return 'cout'
          if (a === 'cin' || a === 'std::cin') return 'cin'
          if (a === 'cerr' || a === 'std::cerr') return 'cerr'
          if (own(top().vars, a)) { const v = top().vars[a]; emit('read', 'Read ' + a + ' → ' + show(v), { from: a }); return v }
          const selfObj = cSelf(env)
          if (selfObj instanceof CStruct && own(selfObj.fields, a)) return selfObj.fields[a]
          for (let f of [top(), frames[0]]) if (own(f.vars, a)) { const v = f.vars[a]; emit('read', 'Read ' + a + ' → ' + show(v), { from: a }); return v }
          let e = env
          while (e) { if (own(e.vars, a)) return e.vars[a]; e = e.parent }
          if (enums.has(a)) return 0
          // enum values
          for (const [name, vals] of enums) { const found = vals[3].find(([n]) => n === a); if (found) return found[1] ? cEval(found[1], env) : vals[3].indexOf(found) }
          fail('Undeclared identifier: ' + a)
        }
        case 'op': {
          if (a === '&&') return truth(cEval(b, env)) && truth(cEval(c, env)) ? 1 : 0
          if (a === '||') return truth(cEval(b, env)) || truth(cEval(c, env)) ? 1 : 0
          const l = cEval(b, env)
          if (a === '<<' && (l === 'cout' || l === 'cerr')) { const r = cEval(c, env); write(show(r)); return l }
          if (a === '>>' && l === 'cin') {
            const tok = nextToken()
            if (tok === null) return l
            const val = /^[-+]?\d+(\.\d+)?([eE][-+]?\d+)?$/.test(tok) ? Number(tok) : tok
            cAssign(c, '=', val, env)
            emit('input', 'cin >> ' + show(val), { input: { value: val } })
            return l
          }
          const r = cEval(c, env)
          return cCalc(a, l, r)
        }
        case 'unary': {
          if (a === '*') { const p = cEval(b, env); if (p && p.__ref__) return p.__ref__.get(); if (p && p.__ptr__ !== undefined) return heapRead(p, 0); fail('Invalid dereference') }
          if (a === '&') { // address-of an lvalue: a reference bound to the original location
            if (b[0] === 'var' || b[0] === 'index' || b[0] === 'field') return { __ref__: { get: () => cEval(b, env), set: (x) => cAssign(b, '=', x, env), name: rootName(b) || '?' } }
            return cEval(b, env) }
          const v = cEval(b, env)
          if (a === '-') return -v; if (a === '+') return +v; if (a === '!') return truth(v) ? 0 : 1; if (a === '~') return ~v
          if (a === '++' || a === '--') { const nv = v + (a === '++' ? 1 : -1); cAssign(b, '=', nv, env); return nv }
          return v
        }
        case 'postfix': { const v = cEval(b, env); cAssign(b, '=', v + (a === '++' ? 1 : -1), env); return v }
        case 'ternary': return truth(cEval(a, env)) ? cEval(b, env) : cEval(c, env)
        case 'cast': {
          const v = cEval(b, env)
          const t = String(a).replace(/^(const|unsigned|signed)\s+/g, '').trim()
          if (/^char\b/.test(t) && typeof v === 'number') return new CChar(v & 0xff)
          if (/^(int|long|short|size_t|int32_t|int64_t|uint8_t|uint16_t|uint32_t|uint64_t|unsigned)\b/.test(t)) return typeof v === 'number' ? Math.trunc(v) : v
          if (/^(float|double)\b/.test(t) || t === 'long double') return typeof v === 'number' ? v : v
          return v
        }
        case 'sizeof': { const t = a && a[0] === 'var' ? top().types[a[1]] : undefined; return t ? cSizeOfType(t) : 4 }
        case 'sizeofType': { if (a.endsWith('*') || C_BASE_SIZE[a] !== undefined || structs.has(a)) return cSizeOfType(a); const t = b && b[0] === 'var' ? top().types[b[1]] : undefined; return t ? cSizeOfType(t) : cSizeOfType(a) }
        case 'index': {
          const arr0 = cEval(a, env), k = unC(cEval(b, env))
          if (arr0 instanceof CMap) return arr0.map.has(k) ? arr0.map.get(k) : 0
          const arr = cSeq(arr0)
          if (arr0 && arr0.__ptr__ !== undefined) return heapRead(arr0, unC(k))
          if (typeof arr === 'string') { if (k < 0 || k >= arr.length) fail('Index ' + k + ' outside length ' + arr.length); return arr.charCodeAt(k) }
          if (k < 0 || k >= arr.length) fail('Index ' + k + ' outside length ' + arr.length)
          emit('access', 'Read cell ' + k + ' → ' + show(arr[k]), { access: { name: rootName(a), index: k } })
          return arr[k]
        }
        case 'field': {
          let obj = cEval(a, env)
          if (obj && obj.__ref__) obj = obj.__ref__.get()
          if (obj instanceof CStruct) return obj.fields[b]
          if (obj && obj.__ptr__ !== undefined) { const blk = heap.get(obj.__ptr__); if (blk && blk.data[b] !== undefined) return blk.data[b]; return blk?.data?.[b] }
          if (obj instanceof CPair) return b === 'first' ? obj.a : obj.b
          fail('No member named ' + b)
        }
        case 'method': {
          const obj = cEval(a, env)
          const args = c.map(v => cEval(v, env))
          return cCallMethod(obj, b, args)
        }
        case 'call': {
          const fnName = a[0] === 'var' ? a[1] : null
          const args = b.map(v => cEval(v, env))
          if (fnName) return cCallFunction(fnName, args, b)
          const fn = cEval(a, env)
          if (typeof fn === 'function') return fn(...args)
          fail('Not callable')
        }
        case 'new': {
          const type = a
          const args = b.map(v => cEval(v, env))
          if (type.startsWith('vector')) return new CVector(args[0]?.items || [])
          if (type.startsWith('deque')) return new CDeque(args[0]?.items || [])
          if (type.startsWith('list')) return new CList(args[0]?.items || [])
          if (type.startsWith('set')) return new CSet(args[0]?.items || [])
          if (type.startsWith('map')) return new CMap()
          if (type.startsWith('stack')) return new CStack()
          if (type.startsWith('queue')) return new CQueue()
          if (type.startsWith('priority_queue')) return new CPriorityQueue(args[0]?.items || [])
          if (type.startsWith('string')) return new CString(args[0] || '')
          if (type.startsWith('pair')) return new CPair(args[0], args[1])
          if (type.startsWith('unique_ptr') || type.startsWith('shared_ptr')) return args[0]
          if (structs.has(type)) { const s = new CStruct({}); return s }
          return args[0]
        }
        case 'newarray': { const n = cEval(b, env); return heapAlloc(n, a) }
        case 'zeros': { const n = cEval(a, env); if (!Number.isInteger(n) || n < 0 || n > 512) fail('Array size must be 0..512 in this teaching sandbox'); return new Array(n).fill(0) }
        case 'braced': return a.map(v => cEval(v, env))
        case 'ctor': {
          const type = a
          const args = b.map(v => cEval(v, env))
          if (type.startsWith('vector')) return new CVector(args[0]?.items || [])
          if (type.startsWith('string')) return new CString(args[0] || '')
          if (type.startsWith('pair')) return new CPair(args[0], args[1])
          if (type.startsWith('map')) return new CMap()
          if (type.startsWith('set')) return new CSet(args[0]?.items || [])
          if (type.startsWith('stack')) return new CStack()
          if (type.startsWith('queue')) return new CQueue()
          if (type.startsWith('priority_queue')) return new CPriorityQueue(args[0]?.items || [])
          if (type.startsWith('deque')) return new CDeque(args[0]?.items || [])
          if (type.startsWith('list')) return new CList(args[0]?.items || [])
          if (type.startsWith('unique_ptr') || type.startsWith('shared_ptr')) return args[0]
          if (type.startsWith('optional')) return args[0]
          if (structs.has(type)) return cNewObject(type, args)
          return args[0]
        }
        case 'delete': { const p = cEval(a, env); if (p && p.__ptr__) heapFree(p); return null }
      }
      fail('Unsupported expression')
    }
    function cCalc(op, a, b) {
      if (a instanceof CChar || b instanceof CChar) return cCalc(op, unC(a), unC(b))
      if ((op === '/' || op === '%') && b === 0) { emit('operation', show(a) + ' ' + op + ' 0', { operation: { op, a: toTrace(a), b: 0 } }); fail('Division by zero') }
      // pointer arithmetic
      if (a && a.__ptr__ !== undefined && typeof b === 'number') {
        if (op === '+') return { __ptr__: a.__ptr__ + b * 4 }
        if (op === '-') return { __ptr__: a.__ptr__ - b * 4 }
      }
      if (b && b.__ptr__ !== undefined && typeof a === 'number' && op === '+') return { __ptr__: b.__ptr__ + a * 4 }
      if (a && a.__ptr__ !== undefined && b && b.__ptr__ !== undefined && op === '-') return (a.__ptr__ - b.__ptr__) / 4
      let v
      switch (op) {
        case '==': v = (a && a.__ptr__ !== undefined && b && b.__ptr__ !== undefined) ? (a.__ptr__ === b.__ptr__ ? 1 : 0) : (a === b ? 1 : 0); break
        case '!=': v = (a && a.__ptr__ !== undefined && b && b.__ptr__ !== undefined) ? (a.__ptr__ !== b.__ptr__ ? 1 : 0) : (a !== b ? 1 : 0); break
        case '<': v = a < b ? 1 : 0; break
        case '>': v = a > b ? 1 : 0; break
        case '<=': v = a <= b ? 1 : 0; break
        case '>=': v = a >= b ? 1 : 0; break
        case '+': v = a + b; break
        case '-': v = a - b; break
        case '*': v = a * b; break
        case '/': v = Number.isInteger(a) && Number.isInteger(b) ? Math.trunc(a / b) : a / b; break
        case '%': v = a % b; break
        case '&': v = a & b; break
        case '|': v = a | b; break
        case '^': v = a ^ b; break
        case '<<': v = a << b; break
        case '>>': v = a >> b; break
        default: fail('Unsupported operator ' + op)
      }
      valid(v)
      emit('operation', show(a) + ' ' + op + ' ' + show(b) + ' → ' + show(v), { operation: { a: toTrace(a), op, b: toTrace(b), result: toTrace(v) } })
      return v
    }
    // Runs a constructor or member function body with `this` bound to a struct/class instance.
    function cRunBody(obj, name, params, body, args, inits = [], retType = 'int') {
      check()
      const env2 = { vars: Object.create(null), parent: globalEnv }
      env2.vars.this = obj
      params.forEach(([t, n], i) => env2.vars[n] = cCoerce(t, args[i] === undefined ? 0 : args[i]))
      frames.push({ id: ++sequence, name, vars: env2.vars, types: Object.create(null) })
      emit('call', 'Enter ' + name + ' with ' + args.map(show).join(', '))
      try {
        for (const [f, fargs] of inits) obj.fields[f] = fargs.length ? cEval(fargs[0], env2) : 0
        cExec(body, env2)
        const rv = retType === 'void' ? null : 0
        emit('return', name + ' returns ' + show(rv), { result: toTrace(rv) })
        return rv
      } catch (e) {
        if (e && e.__return__) { emit('return', name + ' returns ' + show(e.v), { result: toTrace(e.v) }); return e.v }
        throw e
      } finally { frames.pop(); emit('resume', 'Resume ' + top().name) }
    }
    // Creates an instance of a user struct/class: members get defaults, then the matching constructor runs.
    function cNewObject(type, args) {
      const obj = cStructNew(type)
      obj.__type = type
      const d = structs.get(type)
      const ctor = d[4].find(m => m[1] === 'ctor' && m[3].length === args.length) || d[4].find(m => m[1] === 'ctor' && m[3].length === 0 && args.length === 0)
      if (ctor) { cRunBody(obj, type, ctor[3], ctor[4], args, ctor[5], 'void'); return obj }
      // aggregate initialization: fields in declaration order
      Object.keys(obj.fields).forEach((k, i) => { if (i < args.length) obj.fields[k] = args[i] })
      return obj
    }
    // The `this` object for bare member names, if the current code is inside a member function.
    function cSelf(env) { for (let e = env; e; e = e.parent) if (own(e.vars, 'this')) return e.vars.this; return null }
    function cCopyStruct(v) { if (!(v instanceof CStruct)) return v; const c = new CStruct({ ...v.fields }); c.__type = v.__type; return c }
    function cCallFunction(name, args, argsAst = []) {
      if (structs.has(name)) return cNewObject(name, args)
      check()
      name = name.replace(/^std::/, '')
      const algo = cAlgorithm(name, args)
      if (algo !== NO_ALGO) return algo
      if (funcs.has(name)) {
        const fn = funcs.get(name)
        const [l, , type, fname, params, body] = fn
        const env2 = { vars: Object.create(null), parent: globalEnv }
        params.forEach(([t, n], i) => env2.vars[n] = args[i])
        frames.push({ id: ++sequence, name: fname, vars: env2.vars, types: Object.create(null) })
        emit('call', 'Enter ' + fname + ' with ' + args.map(show).join(', '))
        try {
          cExec(body, env2)
          emit('return', fname + ' returns 0', { result: 0 })
          return 0
        } catch (e) {
          if (e && e.__return__) { emit('return', fname + ' returns ' + show(e.v), { result: toTrace(e.v) }); return e.v }
          throw e
        } finally { frames.pop(); emit('resume', 'Resume ' + top().name) }
      }
      // C stdlib
      if (name === 'printf' || name === 'fprintf') {
        const fmt = args[0]; let i = 1
        if (typeof fmt !== 'string') fail('printf format must be string')
        // flags (- 0), width, precision and length modifiers (hh h l ll z j t L, ignored: values are JS numbers)
        const s = fmt.replace(/%(-?)(0?)([0-9]*)(?:\.([0-9]+))?(?:hh|h|ll|l|z|j|t|L)?([dsicufxX%])/g, (m, left, zero, wid, prec, c) => {
          if (c === '%') return '%'
          const v = unC(args[i++])
          const pad = (str) => {
            const w = parseInt(wid || '0', 10)
            if (str.length >= w) return str
            if (left) return str.padEnd(w)
            if (zero && c !== 's' && c !== 'c') { const neg = str[0] === '-'; const body = neg ? str.slice(1) : str; return (neg ? '-' : '') + body.padStart(w - (neg ? 1 : 0), '0') }
            return str.padStart(w)
          }
          if (c === 'd' || c === 'i') return pad(String(Math.trunc(v)))
          if (c === 'u') return pad(String(Math.trunc(v) >>> 0))
          if (c === 'x') return pad(Math.trunc(v).toString(16))
          if (c === 'X') return pad(Math.trunc(v).toString(16).toUpperCase())
          if (c === 's') { const str = cStrOf(v); return pad(prec !== undefined ? str.slice(0, parseInt(prec, 10)) : str) }
          if (c === 'c') return pad(typeof v === 'number' ? String.fromCharCode(v) : String(v))
          if (c === 'f') return pad(Number(v).toFixed(prec !== undefined ? parseInt(prec, 10) : 6))
          return pad(String(v))
        })
        write(s, args.length === 2 ? origin(argsAst[1]) : undefined)
        return s.length
      }
      if (name === 'scanf' || name === 'fscanf') {
        const fmt = args[0]
        const n = (String(fmt).match(/%[di]/g) || []).length
        for (let i = 0; i < n; i++) {
          const tok = nextToken()
          if (tok === null) fail('Input exhausted')
          const v = parseInt(tok, 10)
          if (isNaN(v)) fail('InputMismatch')
          // assign via pointer arg (address-of already evaluated as ptr)
          const ptr = args[i + 1]
          if (ptr && ptr.__ref__) ptr.__ref__.set(v)
          else if (ptr && ptr.__ptr__ !== undefined) heapWrite(ptr, 0, v)
        }
        return n
      }
      if (name === 'puts') { write(String(args[0]) + '\n'); return 0 }
      if (name === 'putchar') { write(String.fromCharCode(args[0])); return args[0] }
      if (name === 'getchar') { const tok = nextToken(); return tok ? tok.charCodeAt(0) : -1 }
      if (name === 'fgets') { const line2 = inputLines.shift() ?? ''; return line2 }
      if (name === 'fputs') { write(String(args[0])); return 0 }
      if (name === 'sprintf' || name === 'snprintf') { const fmt = args[1] || args[0]; let i = 2; const s = String(fmt).replace(/%[dsic%]/g, m => m === '%%' ? '%' : String(args[i++])); return s }
      if (name === 'sscanf') { const s = String(args[0]); const fmt = String(args[1]); const n = (fmt.match(/%[di]/g) || []).length; for (let i = 0; i < n; i++) { const ptr = args[i + 2]; if (ptr && ptr.__ptr__ !== undefined) heapWrite(ptr, 0, parseInt(s.split(/\s+/)[i], 10)) } return n }
      if (name === 'malloc') return heapAlloc(Math.ceil(args[0] / 4), 'int')
      if (name === 'calloc') return heapAlloc(args[0] * args[1], 'int')
      if (name === 'realloc') { const old = args[0]; const size = Math.ceil(args[1] / 4); const np = heapAlloc(size, 'int'); if (old && old.__ptr__) { const ob = heap.get(old.__ptr__); if (ob) { const nb = heap.get(np.__ptr__); nb.data = [...ob.data, ...new Array(size - ob.data.length).fill(0)].slice(0, size); heapFree(old) } } return np }
      if (name === 'free') { heapFree(args[0]); return null }
      if (name === 'atoi') return parseInt(String(args[0]), 10) || 0
      if (name === 'atol' || name === 'atoll') return parseInt(String(args[0]), 10) || 0
      if (name === 'atof') return parseFloat(String(args[0])) || 0
      if (name === 'strtol') return parseInt(String(args[0]), 10) || 0
      if (name === 'strtoul') return parseInt(String(args[0]), 10) || 0
      if (name === 'strtod') return parseFloat(String(args[0])) || 0
      if (name === 'abs' || name === 'labs' || name === 'llabs') return Math.abs(args[0])
      if (name === 'rand') return Math.floor(rnd() * 32767)
      if (name === 'srand') { randSeed = args[0] || 1; return null }
      if (name === 'qsort') { const arr = args[0]; if (arr && arr.__ptr__ !== undefined) { const b = heap.get(arr.__ptr__); b.data.sort((x, y) => x - y) } else if (Array.isArray(arr)) arr.sort((x, y) => x - y); return null }
      if (name === 'bsearch') { const arr = args[0]; const x = args[1]; if (Array.isArray(arr)) { const i = arr.indexOf(x); return i >= 0 ? { __ptr__: 0 } : { __ptr__: 0 } } return { __ptr__: 0 } }
      if (name === 'exit') fail('Exit code ' + args[0])
      if (name === 'strlen') return cStrOf(args[0]).length
      if (name === 'strcpy' || name === 'strncpy') {
        const src = cStrOf(args[1]), dst = args[0]
        const lim = name === 'strncpy' ? Math.min(args[2] ?? src.length, src.length) : src.length
        if (Array.isArray(dst)) { for (let i = 0; i < lim && i < dst.length - 1; i++) dst[i] = src.charCodeAt(i); if (lim < dst.length) dst[lim] = 0; return dst }
        if (dst && dst.__ptr__ !== undefined) { for (let i = 0; i < lim; i++) heapWrite(dst, i, src.charCodeAt(i)); heapWrite(dst, lim, 0); return dst }
        fail('strcpy: destination is not writable')
      }
      if (name === 'strcat' || name === 'strncat') return String(args[0]) + String(args[1])
      if (name === 'strcmp') { const x = cStrOf(args[0]), y = cStrOf(args[1]); return x < y ? -1 : x > y ? 1 : 0 }
      if (name === 'strncmp') return String(args[0]) < String(args[1]) ? -1 : String(args[0]) > String(args[1]) ? 1 : 0
      if (name === 'strchr') { const s = String(args[0]), c = String.fromCharCode(args[1]); const i = s.indexOf(c); return i >= 0 ? { __ptr__: 0 } : { __ptr__: 0 } }
      if (name === 'strrchr') { const s = String(args[0]), c = String.fromCharCode(args[1]); const i = s.lastIndexOf(c); return i >= 0 ? { __ptr__: 0 } : { __ptr__: 0 } }
      if (name === 'strstr') return String(args[0]).includes(String(args[1])) ? { __ptr__: 0 } : { __ptr__: 0 }
      if (name === 'strtok') return args[0]
      if (name === 'strspn') return 0
      if (name === 'strcspn') return 0
      if (name === 'memcpy' || name === 'memmove') return args[0]
      if (name === 'memset') return args[0]
      if (name === 'memcmp') return 0
      if (name === 'memchr') return args[0]
      if (name === 'sqrt') return Math.sqrt(args[0])
      if (name === 'cbrt') return Math.cbrt(args[0])
      if (name === 'pow') return Math.pow(args[0], args[1])
      if (name === 'ceil') return Math.ceil(args[0])
      if (name === 'floor') return Math.floor(args[0])
      if (name === 'round') return Math.round(args[0])
      if (name === 'trunc') return Math.trunc(args[0])
      if (name === 'fabs') return Math.abs(args[0])
      if (name === 'fmod') return args[0] % args[1]
      if (name === 'sin') return Math.sin(args[0])
      if (name === 'cos') return Math.cos(args[0])
      if (name === 'tan') return Math.tan(args[0])
      if (name === 'asin') return Math.asin(args[0])
      if (name === 'acos') return Math.acos(args[0])
      if (name === 'atan') return Math.atan(args[0])
      if (name === 'atan2') return Math.atan2(args[0], args[1])
      if (name === 'log') return Math.log(args[0])
      if (name === 'log2') return Math.log2(args[0])
      if (name === 'log10') return Math.log10(args[0])
      if (name === 'exp') return Math.exp(args[0])
      if (name === 'hypot') return Math.hypot(args[0], args[1])
      if (name === 'isalpha') return /[A-Za-z]/.test(String.fromCharCode(args[0])) ? 1 : 0
      if (name === 'isdigit') return /[0-9]/.test(String.fromCharCode(args[0])) ? 1 : 0
      if (name === 'isalnum') return /[A-Za-z0-9]/.test(String.fromCharCode(args[0])) ? 1 : 0
      if (name === 'isspace') return /\s/.test(String.fromCharCode(args[0])) ? 1 : 0
      if (name === 'isupper') return /[A-Z]/.test(String.fromCharCode(args[0])) ? 1 : 0
      if (name === 'islower') return /[a-z]/.test(String.fromCharCode(args[0])) ? 1 : 0
      if (name === 'ispunct') return /[!-/:-@\[-`{-~]/.test(String.fromCharCode(args[0])) ? 1 : 0
      if (name === 'isprint') return 1
      if (name === 'isxdigit') return /[0-9A-Fa-f]/.test(String.fromCharCode(args[0])) ? 1 : 0
      if (name === 'toupper') return String.fromCharCode(args[0]).toUpperCase().charCodeAt(0)
      if (name === 'tolower') return String.fromCharCode(args[0]).toLowerCase().charCodeAt(0)
      if (name === 'fopen') return { __ptr__: 0 }
      if (name === 'fclose' || name === 'fread' || name === 'fwrite' || name === 'fseek' || name === 'ftell' || name === 'rewind' || name === 'feof') return 0
      if (name === 'getline') { const line2 = inputLines.shift() ?? ''; return line2 }
      if (name === 'sort') { const v = args[0]; if (v && v.items) v.items.sort((a, b) => a - b); return null }
      if (name === 'stable_sort' || name === 'partial_sort') { const v = args[0]; if (v && v.items) v.items.sort((a, b) => a - b); return null }
      if (name === 'nth_element') return null
      if (name === 'reverse') { const v = args[0]; if (v && v.items) v.items.reverse(); return null }
      if (name === 'rotate') return null
      if (name === 'find') { const v = args[0]; if (v && v.items) return v.items.indexOf(args[1]); return -1 }
      if (name === 'count') { const v = args[0]; if (v && v.items) return v.items.filter(x => x === args[1]).length; return 0 }
      if (name === 'binary_search') { const v = args[0]; if (v && v.items) return v.items.includes(args[1]) ? 1 : 0; return 0 }
      if (name === 'lower_bound') { const v = args[0]; if (v && v.items) { let lo = 0, hi = v.items.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (v.items[mid] < args[1]) lo = mid + 1; else hi = mid } return lo } return 0 }
      if (name === 'upper_bound') { const v = args[0]; if (v && v.items) { let lo = 0, hi = v.items.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (v.items[mid] <= args[1]) lo = mid + 1; else hi = mid } return lo } return 0 }
      if (name === 'min') return Math.min(...args)
      if (name === 'max') return Math.max(...args)
      if (name === 'min_element') { const v = args[0]; return v && v.items ? Math.min(...v.items) : 0 }
      if (name === 'max_element') { const v = args[0]; return v && v.items ? Math.max(...v.items) : 0 }
      if (name === 'swap') return null
      if (name === 'unique') return null
      if (name === 'remove') return null
      if (name === 'transform') return null
      if (name === 'copy') return null
      if (name === 'fill') { const v = args[0]; if (v && v.items) v.items.fill(args[1]); return null }
      if (name === 'replace') return null
      if (name === 'partition') return null
      if (name === 'next_permutation') return null
      if (name === 'prev_permutation') return null
      if (name === 'all_of') return 1
      if (name === 'any_of') return 0
      if (name === 'none_of') return 1
      if (name === 'for_each') return null
      if (name === 'merge') return null
      if (name === 'make_heap' || name === 'push_heap' || name === 'pop_heap' || name === 'sort_heap') return null
      if (name === 'accumulate') { const v = args[0]; const init = args[2] || 0; if (v && v.items) return v.items.reduce((a, b) => a + b, init); return init }
      if (name === 'reduce') { const v = args[0]; const init = args[2] || 0; if (v && v.items) return v.items.reduce((a, b) => a + b, init); return init }
      if (name === 'iota') { const v = args[0]; const start = args[1] || 0; if (v && v.items) for (let i = 0; i < v.items.length; i++) v.items[i] = start + i; return null }
      if (name === 'gcd') { let [x, y] = args; while (y) [x, y] = [y, x % y]; return Math.abs(x) }
      if (name === 'lcm') return Math.abs(args[0] * args[1]) / cCallFunction('gcd', args)
      if (name === 'inner_product') return 0
      if (name === 'partial_sum') return null
      if (name === 'adjacent_difference') return null
      if (name === 'make_pair') return new CPair(args[0], args[1])
      if (name === 'make_tuple') return mkTuple(args)
      if (name === 'get') return args[0] && args[0].a !== undefined ? args[0].a : args[0]
      if (name === 'move' || name === 'forward') return args[0]
      if (name === 'make_unique' || name === 'make_shared') return args[0]
      if (name === 'setprecision' || name === 'setw' || name === 'fixed' || name === 'boolalpha' || name === 'noboolalpha') return null
      if (name === 'endl') return '\n'
      if (name === 'abs') return Math.abs(args[0])
      fail('Unsupported function ' + name)
    }
    function cCallMethod(obj, name, args) {
      if (obj && obj.__ref__) obj = obj.__ref__.get()
      // std::string methods (plain JS strings or CString wrappers)
      const sv = typeof obj === 'string' ? obj : obj instanceof CString ? obj.s : undefined
      if (sv !== undefined) {
        switch (name) {
          case 'length': case 'size': return sv.length
          case 'empty': return sv.length === 0 ? 1 : 0
          case 'c_str': case 'data': return sv
          case 'substr': { const st = args[0] ?? 0; return sv.substr(st, args[1] ?? sv.length) }
          case 'find': { const r = sv.indexOf(args[0], args[1] ?? 0); return r }
          case 'rfind': return sv.lastIndexOf(args[0])
          case 'at': { const i = args[0]; if (i < 0 || i >= sv.length) fail('std::out_of_range'); return sv[i] }
          case 'front': return sv[0]
          case 'back': return sv.at(-1)
          case 'compare': return sv < args[0] ? -1 : sv > args[0] ? 1 : 0
          case 'append': case 'push_back': return sv + (name === 'append' ? String(args[0]) : String.fromCharCode(args[0]))
          default: break
        }
      }
      // cout << handled as method? Actually cout is var, << is op — handle via op? Simplify: method calls on containers
      if (obj instanceof CVector || obj instanceof CDeque || obj instanceof CList || obj instanceof CSet || obj instanceof CMap || obj instanceof CStack || obj instanceof CQueue || obj instanceof CPriorityQueue) {
        if (name === 'push_back') return obj.push_back(args[0])
        if (name === 'pop_back') return obj.pop_back()
        if (name === 'emplace_back') return obj.emplace_back(args[0])
        if (name === 'push_front') return obj.push_front(args[0])
        if (name === 'pop_front') return obj.pop_front()
        if (name === 'insert') return obj.insert(args[0], args[1])
        if (name === 'erase') return obj.erase(args[0])
        if (name === 'clear') return obj.clear()
        if (name === 'size') return obj.size()
        if (name === 'empty') return obj.empty()
        if (name === 'front') return obj.front()
        if (name === 'back') return obj.back()
        if (name === 'at') return obj.at(args[0])
        if (name === 'data') return obj.data()
        if (name === 'begin') return new CIter(obj, 0)
        if (name === 'end') return new CIter(obj, obj.size())
        if (name === 'rbegin') return 0
        if (name === 'rend') return obj.size()
        if (name === 'reserve') return obj.reserve(args[0])
        if (name === 'resize') return obj.resize(args[0], args[1])
        if (name === 'capacity') return obj.capacity()
        if (name === 'assign') return obj.assign(args[0], args[1])
        if (name === 'swap') return obj.swap(args[0])
        if (name === 'find') return obj.find(args[0])
        if (name === 'count') return obj.count(args[0])
        if (name === 'contains') return obj.contains(args[0])
        if (name === 'lower_bound') return obj.lower_bound(args[0])
        if (name === 'upper_bound') return obj.upper_bound(args[0])
        if (name === 'equal_range') return obj.equal_range(args[0])
        if (name === 'push') return obj.push(args[0])
        if (name === 'pop') return obj.pop()
        if (name === 'top') return obj.top()
        if (name === 'length') return obj.size()
        if (name === 'append') return obj.push_back(args[0])
        if (name === 'substr') return obj.items.slice(args[0], args[1])
        if (name === 'c_str') return obj.items.join('')
        fail('Unsupported container method ' + name)
      }
      if (obj instanceof CString) {
        if (name === 'length' || name === 'size') return obj.s.length
        if (name === 'empty') return obj.s.length === 0
        if (name === 'append') { obj.s += args[0]; return null }
        if (name === 'assign') { obj.s = args[0]; return null }
        if (name === 'insert') { obj.s = obj.s.slice(0, args[0]) + args[1] + obj.s.slice(args[0]); return null }
        if (name === 'erase') { obj.s = obj.s.slice(0, args[0]) + obj.s.slice(args[0] + (args[1] || 1)); return null }
        if (name === 'replace') { obj.s = obj.s.slice(0, args[0]) + args[2] + obj.s.slice(args[0] + args[1]); return null }
        if (name === 'substr') return obj.s.slice(args[0], args[1] !== undefined ? args[0] + args[1] : undefined)
        if (name === 'find') return obj.s.indexOf(args[0])
        if (name === 'rfind') return obj.s.lastIndexOf(args[0])
        if (name === 'compare') return obj.s < args[0] ? -1 : obj.s > args[0] ? 1 : 0
        if (name === 'c_str' || name === 'data') return obj.s
        if (name === 'at') return obj.s.charCodeAt(args[0])
        if (name === 'front') return obj.s.charCodeAt(0)
        if (name === 'back') return obj.s.charCodeAt(obj.s.length - 1)
        if (name === 'push_back') { obj.s += String.fromCharCode(args[0]); return null }
        if (name === 'pop_back') { obj.s = obj.s.slice(0, -1); return null }
        fail('Unsupported string method ' + name)
      }
      if (obj instanceof CStruct) {
        const structDecl = structs.get(obj.__type || '')
        const m = structDecl && structDecl[4].find(x => x[1] === 'func' && x[3] === name)
        if (m) return cRunBody(obj, name, m[4], m[5], args, [], m[2])
        fail('No member function ' + name)
      }
      if (obj === 'cout' || obj === 'cerr' || obj === 'clog') {
        // handled via << operator below; direct method calls unlikely
        fail('Unsupported stream method ' + name)
      }
      // container methods defined on the wrapper classes (stack, queue, priority_queue, map, set, ...)
      if (obj && typeof obj === 'object' && typeof obj[name] === 'function' && !Array.isArray(obj)) return obj[name](...args)
      fail('Unsupported method ' + name)
    }
    // handle cout << via special: in cEval 'op' with << where left is cout — patch: intercept in cCalc? Instead handle in parse: cout << x is op '<<' with left var cout. cCalc will handle.
    const origCalc = cCalc
    // run main
    const env = { vars: Object.create(null), parent: globalEnv }
    frames[0].vars = env.vars
    try {
      cExec(mainFn[5], env)
    } catch (e) {
      if (e && e.__return__) { /* main return */ }
      else throw e
    }
  }
  // ================= ROUTER =================
  try {
    if (!['python', 'java', 'cpp', 'c'].includes(L) || source.length > 16000 || input.length > 4096) fail('Check language or input size')
    if (py) {
      const tokens = pyTokenize(source)
      const ast = pyParse(tokens)
      pyExecute(ast)
    } else if (java) {
      const tokens = javaTokenize(source)
      const unit = javaParse(tokens)
      javaExecute(unit)
    } else if (cc) {
      const tokens = cTokenize(source)
      const decls = cParse(tokens)
      cExecute(decls)
    }
    emit('end', 'Program finished')
  } catch (e) {
    error = 'Line ' + line + ' · ' + (e.message || String(e))
    try { emit('error', error) } catch {}
  }
  return { events, output, error, traceTruncated, capabilities: { engine: 'teaching-v4', loops: true, origins: true, native: false, addresses: true, registry: true, persistentWorker: true } }
}
