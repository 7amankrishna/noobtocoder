import type { Lang } from '../../model'

type Literal = { start: number; end: number; text: string }
type InputSite = { start: number; end: number; prompt?: string }
type PrintSite = { start: number; end: number; prompt: string }

function literalText(value: string) {
  const quoteLength = value.startsWith('"""') || value.startsWith("'''") ? 3 : 1
  const escapes: Record<string, string> = { n: '\n', r: '\r', t: '\t', '\\': '\\', '"': '"', "'": "'" }
  return value.slice(quoteLength, -quoteLength)
    .replace(/\\(u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|[nrt\\'"])/g, (_, escape: string) =>
      escape.startsWith('u') || escape.startsWith('x')
        ? String.fromCharCode(parseInt(escape.slice(1), 16))
        : escapes[escape] ?? escape
    )
}

function lex(language: Lang, source: string) {
  const tokens = language === 'python'
    ? /"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*'|#[^\n]*/g
    : /\/\*[\s\S]*?\*\/|\/\/[^\n]*|"""[\s\S]*?"""|"(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*'/g
  const literals: Literal[] = []
  const code = source.replace(tokens, (match, start: number) => {
    if (match[0] === '"' || match[0] === "'") {
      literals.push({ start, end: start + match.length, text: literalText(match) })
    }
    return match.replace(/[^\n]/g, ' ')
  })
  return { code, literals }
}

function cleanPrompt(text: string) {
  return text.replace(/\s+/g, ' ').trim()
}

function closingParen(code: string, open: number) {
  let depth = 0
  for (let i = open; i < code.length; i++) {
    if (code[i] === '(') depth++
    else if (code[i] === ')' && --depth === 0) return i
  }
  return code.length
}

// Only use literal text. Never execute source or evaluate formatting expressions.
function firstArgument(code: string, literals: Literal[], open: number, end: number) {
  const inside = literals.filter(l => l.start > open && l.end <= end)
  let pos = open + 1
  let text = ''
  for (const literal of inside) {
    // Allow adjacent literal strings and simple literal concatenation.
    if (!/^[\s+]*$/.test(code.slice(pos, literal.start))) break
    text += literal.text
    pos = literal.end
  }
  return cleanPrompt(text)
}

function inputSites(language: Lang, code: string, literals: Literal[]): InputSite[] {
  const result: InputSite[] = []
  function add(regex: RegExp, promptArgument = false) {
    for (const match of code.matchAll(regex)) {
      const start = match.index!
      const open = start + match[0].lastIndexOf('(')
      const call = match[0].endsWith('(')
      const end = call ? closingParen(code, open) + 1 : start + match[0].length
      const prompt = call && promptArgument ? firstArgument(code, literals, open, end) : undefined
      result.push({ start, end, prompt })
    }
  }
  if (language === 'python') {
    add(/\b(?:input|raw_input)\s*\(/g, true)
    add(/\b(?:sys\s*\.\s*)?stdin\s*\.\s*read(?:line|lines)?\s*\(/g)
    add(/\b(?:for\s+\w+\s+in|list\s*\(|iter\s*\(|next\s*\()\s*(?:sys\s*\.\s*)?stdin\b/g)
    add(/\bopen\s*\(\s*0\b/g)
  } else if (language === 'java') {
    // A Scanner/reader constructor alone does not read user input. Track
    // variables backed by System.in or System.console(), then locate reads.
    const direct = /\bSystem\s*\.\s*(?:in\b|console\s*\(\s*\))/
    const streams = new Set<string>()
    // Java locals are normally initialized in source order. Recognize aliases
    // and reader wrappers without treating values returned by a read as streams.
    for (const [, name, rhs] of code.matchAll(/\b([A-Za-z_$][\w$]*)\s*=\s*([^;]+);/g)) {
      const wrapsStream = /^\s*(?:new\b|[\w$]+\s*$)/.test(rhs) &&
        (rhs.match(/[A-Za-z_$][\w$]*/g) || []).some(token => streams.has(token))
      if (direct.test(rhs) || wrapsStream) streams.add(name)
    }
    const methods = '(?:next(?:Int|Long|Double|Float|Boolean|Short|Byte|BigInteger|BigDecimal|Line)?|hasNext(?:Int|Long|Double|Float|Boolean|Short|Byte|BigInteger|BigDecimal|Line)?|read(?:Line|Password|Int|Long|Double|Float|Boolean|Byte|Short|Char|UTF|AllBytes|NBytes|Fully)?)'
    // Direct calls and calls on stream-backed variables.
    add(new RegExp('\\bSystem\\s*\\.\\s*in\\s*\\.\\s*' + methods + '\\s*\\(', 'g'))
    add(new RegExp('\\bSystem\\s*\\.\\s*console\\s*\\(\\s*\\)\\s*\\.\\s*' + methods + '\\s*\\(', 'g'), true)
    add(new RegExp('\\bnew\\s+(?:java\\s*\\.\\s*util\\s*\\.\\s*)?Scanner\\s*\\(\\s*System\\s*\\.\\s*in\\s*\\)\\s*\\.\\s*' + methods + '\\s*\\(', 'g'))
    for (const stream of streams) {
      const escaped = stream.replace(/[$]/g, '\\$&')
      add(new RegExp('(?:\\b|(?<=\\W))' + escaped + '\\s*\\.\\s*' + methods + '\\s*\\(', 'g'))
    }
  } else {
    add(/\b(?:scanf(?:_s)?|getchar(?:_unlocked)?|gets(?:_s)?)\s*\(/g)
    add(/\b(?:[fv]?scanf(?:_s)?|fgets|fgetc|getc|fread|getline|getdelim)\s*\([^;]*?\bstdin\b/g)
    add(/\bread\s*\(\s*(?:0|STDIN_FILENO)\s*,/g)
    if (language === 'cpp') {
      add(/\bcin\s*(?:>>|\.\s*(?:get|getline|read|readsome|ignore|peek)\s*\()/g)
      add(/\bgetline\s*\(\s*(?:std\s*::\s*)?cin\b/g)
    }
  }
  return result.sort((a, b) => a.start - b.start)
}

function printSites(language: Lang, code: string, literals: Literal[]): PrintSite[] {
  const result: PrintSite[] = []
  const calls = language === 'python'
    ? /\bprint\s*\(/g
    : language === 'java'
      ? /\bSystem\s*\.\s*out\s*\.\s*(?:print|println|printf|format)\s*\(/g
      : /\b(?:printf|puts)\s*\(/g
  for (const match of code.matchAll(calls)) {
    const start = match.index!
    const open = start + match[0].length - 1
    const end = closingParen(code, open) + 1
    result.push({ start, end, prompt: firstArgument(code, literals, open, end) })
  }
  if (language === 'cpp') {
    for (const match of code.matchAll(/\bcout\s*<</g)) {
      const start = match.index!
      const semicolon = code.indexOf(';', start)
      const end = semicolon < 0 ? code.length : semicolon + 1
      const prompt = cleanPrompt(literals.filter(l => l.start >= start && l.end <= end).map(l => l.text).join(''))
      result.push({ start, end, prompt })
    }
  }
  return result.sort((a, b) => a.start - b.start)
}

/** One entry per statically recognized stdin read, with its nearby literal prompt if available. */
export function getInputPrompts(language: Lang, source: string): (string | undefined)[] {
  const { code, literals } = lex(language, source)
  const reads = inputSites(language, code, literals)
  const prints = printSites(language, code, literals)
  let previousReadEnd = 0
  return reads.map(read => {
    const previousPrint = prints.findLast(print => print.start >= previousReadEnd && print.end <= read.start)
    previousReadEnd = read.end
    return read.prompt || previousPrint?.prompt || undefined
  })
}
