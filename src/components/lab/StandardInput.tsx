import { useEffect, useMemo, useRef, useState } from 'react'
import { TerminalSquare } from 'lucide-react'
import type { Program, Recording } from '../../model'
import { getInputPrompts } from './inputPrompts'
import { Button } from '../ui/Primitives'

type Mode = 'run' | 'trace'
type Finish = (r: Recording) => void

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
  const prompts = useMemo(
    () => [program.source, ...Object.values(program.files || {})].flatMap(source => getInputPrompts(program.language, source)),
    [program.language, program.source, program.files]
  )
  const required = prompts.length > 0
  const heading = prompts[0] || 'Standard input'
  const laterPrompts = prompts.slice(1).filter((prompt): prompt is string => !!prompt)
  const key = JSON.stringify([version, program.language, program.source, program.files])
  const [pending, setPending] = useState<{ key: string; mode: Mode; onFinish?: Finish } | null>(null)
  const field = useRef<HTMLTextAreaElement>(null)
  const waiting = pending?.key === key ? pending : null
  const visible = required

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
    field.current?.blur()
    execute({ ...program, input }, waiting?.mode ?? 'run', waiting?.onFinish)
  }

  return {
    required, visible, waiting, field, requestRun, submit, onInput, heading, laterPrompts,
    value: program.input,
    focus() {
      field.current?.focus()
      field.current?.scrollIntoView({ block: 'nearest' })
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
        <TerminalSquare size={16} aria-hidden="true" /> {input.heading}
      </label>
      {input.laterPrompts.length > 0 && (
        <div className="cl-standard-input-prompts">
          <span>Additional prompts (in code order):</span>
          <ol>{input.laterPrompts.map((prompt, index) => <li key={index}>{prompt}</li>)}</ol>
        </div>
      )}
      <p id="standard-input-help" role="status">
        {input.waiting ? 'Waiting for input. ' : ''}
        Enter values separated by spaces or lines. Enter submits; Shift+Enter adds a line.
      </p>
      <div className="cl-standard-input-row">
        <textarea
          id="standard-input"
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
