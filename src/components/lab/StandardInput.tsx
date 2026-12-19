import { useEffect, useMemo, useRef, useState } from 'react'
import { TerminalSquare } from 'lucide-react'
import type { Lang, Program, Recording } from '../../model'
import { Button } from '../ui/Primitives'

type Mode = 'run' | 'trace'
type Finish = (r: Recording) => void

// Mask comments and string literals before looking for standard-input APIs.
// Keep line breaks and whitespace so calls split across lines can still match.
export function needsStandardInput(language: Lang, source: string): boolean {
  const literals = language === 'python'
    ? /"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*'|#[^\n]*/g
    : /\/\*[\s\S]*?\*\/|\/\/[^\n]*|"""[\s\S]*?"""|"(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*'/g
  const code = source.replace(literals, match => match.replace(/[^\n]/g, ' '))
  if (language === 'python') {
    return /\b(?:input|raw_input)\s*\(|\bstdin\b|\bopen\s*\(\s*0\b/.test(code)
  }
  if (language === 'java') {
    return /\bSystem\s*\.\s*(?:in\b|console\s*\()/.test(code)
  }
  const cInput = /\b(?:scanf(?:_s)?|getchar(?:_unlocked)?|gets(?:_s)?)\s*\(|\b(?:[fv]?scanf(?:_s)?|fgets|fgetc|getc|fread|getline|getdelim)\s*\([^;]*?\bstdin\b|\bread\s*\(\s*(?:0|STDIN_FILENO)\s*,/
  return cInput.test(code) || (language === 'cpp' && /\bcin\b/.test(code))
}

function submittedInput(value: string) {
  // Enter sends the final line (including an intentionally empty line).
  return value.endsWith('\n') || value.length >= 4096 ? value : value + '\n'
}

/** Shared input workflow for the Code Lab and embedded lesson editor. */
export function useStandardInput(
  program: Program,
  version: number,
  onInput: (value: string) => void,
  execute: (p: Program, mode: Mode, onFinish?: Finish) => void
) {
  const required = useMemo(
    () => [program.source, ...Object.values(program.files || {})].some(source => needsStandardInput(program.language, source)),
    [program.language, program.source, program.files]
  )
  const key = JSON.stringify([version, program.language, program.source, program.files])
  const [manual, setManual] = useState(false)
  const [pending, setPending] = useState<{ key: string; mode: Mode; onFinish?: Finish } | null>(null)
  const field = useRef<HTMLTextAreaElement>(null)
  const waiting = pending?.key === key ? pending : null
  const visible = required || manual || !!waiting

  useEffect(() => {
    setPending(null)
  }, [key])

  function requestRun(mode: Mode = 'trace', onFinish?: Finish) {
    if (required && program.input === '') {
      setPending({ key, mode, onFinish })
      // The automatically detected panel is already mounted; no focus is
      // stolen from the editor while the user is merely typing source code.
      field.current?.focus()
      field.current?.scrollIntoView({ block: 'nearest' })
      return
    }
    setPending(null)
    execute(required ? { ...program, input: submittedInput(program.input) } : program, mode, onFinish)
  }

  function submit() {
    const value = field.current?.value ?? program.input
    const input = submittedInput(value)
    setPending(null)
    execute({ ...program, input }, waiting?.mode ?? 'run', waiting?.onFinish)
  }

  return {
    required, visible, waiting, field, requestRun, submit, onInput,
    value: program.input,
    toggle() {
      if (required) {
        field.current?.focus()
        field.current?.scrollIntoView({ block: 'nearest' })
      } else {
        setManual(v => !v)
      }
    }
  }
}

export function StandardInputPanel({ input }: { input: ReturnType<typeof useStandardInput> }) {
  if (!input.visible) return null
  return (
    <form
      className="cl-standard-input"
      aria-label="Program input"
      onSubmit={event => {
        event.preventDefault()
        input.submit()
      }}
    >
      <label htmlFor="standard-input" className="cl-standard-input-label">
        <TerminalSquare size={16} aria-hidden="true" /> Standard input
      </label>
      <p id="standard-input-help" role="status">
        {input.waiting ? 'Waiting for input. ' : ''}
        Enter values separated by spaces or lines. Enter submits; Shift+Enter adds a line.
      </p>
      <div className="cl-standard-input-row">
        <textarea
          id="standard-input"
          aria-label="Standard input"
          aria-describedby="standard-input-help"
          ref={input.field}
          placeholder="Type program input here…"
          value={input.value}
          rows={2}
          maxLength={4096}
          enterKeyHint="go"
          onChange={event => input.onInput(event.target.value)}
          onKeyDown={event => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault()
              event.stopPropagation()
              input.submit()
            }
          }}
        />
        <Button type="submit" variant="primary">
          {input.waiting?.mode === 'trace' ? 'Visualize with input' : 'Run with input'}
        </Button>
      </div>
    </form>
  )
}
