import { lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import {
  Bookmark,
  ChevronDown,
  Code2,
  FolderOpen,
  Lightbulb,
  Maximize2,
  Minimize2,
  PanelTop,
  Play,
  Plus,
  ScanLine,
  TerminalSquare,
  Undo2,
  X
} from 'lucide-react'
import { LAB_TOOLS, type LabTool } from '../config/navigation'
import { files, labels, languages, learning, lesson, patterns, type Lang, type Program, type Recording } from '../model'
import { topics, example } from '../course'
import { allowSend, runtimeLabel, type Engine } from '../runtime'
import { useTrace } from '../useTrace'
import { Stage, type StageTab } from '../Stage'
import { Playback } from '../Playback'
import { TutorPanel } from '../components/lab/TutorPanel'
import { CompareLabView, FunctionExplorerView, StructuresLabView } from '../components/lab/LabSubViews'
import { Button, SmallDialog } from '../components/ui/Primitives'
import { classTarget } from '../Mobile'
import { navigateTo } from '../router'
import type { EditorHandle } from '../Editor'

const Editor = lazy(() => import('../Editor'))

export const LOOP_WALKTHROUGH =
  'numbers = [2, 4, 6, 8]\ntotal = 0\n\nfor n in numbers:\n    total += n\n\nprint(total)'

export const DIJKSTRA_PROGRAM = `import heapq
graph = {
    'A': [('B', 4), ('C', 2)],
    'B': [('A', 4), ('C', 1), ('D', 5)],
    'C': [('A', 2), ('B', 1), ('D', 8)],
    'D': [('B', 5), ('C', 8)]
}
def shortest(start):
    dist = {v: float('inf') for v in graph}
    dist[start] = 0
    heap = [(0, start)]
    while heap:
        cost, node = heapq.heappop(heap)
        if cost > dist[node]:
            continue
        for nxt, weight in graph[node]:
            if cost + weight < dist[nxt]:
                dist[nxt] = cost + weight
                heapq.heappush(heap, (dist[nxt], nxt))
    return dist
print(shortest('A'))`

function needsStandardInput(language: Lang, source: string) {
  const code = language === 'python'
    ? source.replace(/#[^\\n]*/g, '')
    : source.replace(/\\/\\*[\\s\\S]*?\\*\\/|\\/\\/[^\\n]*/g, '')

  if (language === 'python') return /\\binput\\s*\\(|\\bsys\\s*\\.\\s*stdin\\b/.test(code)
  if (language === 'java') {
    return /\\bSystem\\s*\\.\\s*in\\b|\\bSystem\\s*\\.\\s*console\\s*\\(\\s*\\)\\s*\\.\\s*readLine\\s*\\(|\\b(?:nextInt|nextLine|nextDouble|nextLong|nextFloat|nextBoolean)\\s*\\(/.test(code)
  }
  if (language === 'c') {
    return /\\bscanf(?:_[a-z]+)?\\s*\\(|\\bgetchar\\s*\\(|\\bfgets\\s*\\([^)]*\\bstdin\\b|\\bread\\s*\\(\\s*0\\s*,/.test(code)
  }
  return /\\b(?:std\\s*::\\s*)?cin\\b|\\bgetline\\s*\\(\\s*(?:std\\s*::\\s*)?cin\\b|\\bscanf\\s*\\(|\\bgetchar\\s*\\(/.test(code)
}

interface CodeLabPageProps {
  tool: LabTool
  language: Lang
  engine: Engine
  onEngineChange: (engine: Engine) => void
  tabSize: number
  program: Program
  version: number
  sample: number
  pattern: number
  rows: number
  onSelectLanguage: (lang: Lang) => void
  onUpdateProgram: (p: Program) => void
  onLoadProgram: (p: Program, sampleIndex: number, patternIndex?: number, autoplay?: boolean) => void
  onSetRows: (r: number) => void
  onSaveDraft: () => void
  onSaveProject: (name: string, overwriteIndex?: number) => { ok: boolean; error?: string }
  focusMode: boolean
  onToggleFocus: () => void
  reviewStep: number
  onClearReviewStep: () => void
  onDismissAssignment: () => void
}

export function CodeLabPage({
  tool,
  language,
  engine,
  onEngineChange,
  tabSize,
  program,
  version,
  sample,
  pattern,
  rows,
  onSelectLanguage,
  onUpdateProgram,
  onLoadProgram,
  onSetRows,
  onSaveDraft,
  onSaveProject,
  focusMode,
  onToggleFocus,
  reviewStep,
  onClearReviewStep,
  onDismissAssignment
}: CodeLabPageProps) {
  const real = engine === 'server'
  const t = useTrace(engine)
  const editorRef = useRef<EditorHandle>(null)
  const trial = useRef<Worker | null>(null)
  const touch = useRef([0, 0])
  const setReviewCursor = useRef(0)

  const [file, setFile] = useState('')
  const [grid, setGrid] = useState(false)
  const [showInput, setShowInput] = useState(false)
  const [inputReadyFor, setInputReadyFor] = useState('')
  const [hint, setHint] = useState('')
  const [target, setTarget] = useState<string | null>(null)
  const [tutorOpen, setTutorOpen] = useState(false)
  const [mobileTab, setMobileTab] = useState<'editor' | 'visualize' | 'variables' | 'console'>('editor')
  const [split, setSplit] = useState(() => Math.min(62, Math.max(28, Number(learning.read('split')) || 45)))
  const [helperDialog, setHelperDialog] = useState(false)
  const [helperName, setHelperName] = useState('')
  const [helperError, setHelperError] = useState('')
  const [saveDialog, setSaveDialog] = useState(false)
  const [projectTitle, setProjectTitle] = useState('')
  const [overwriteIdx, setOverwriteIdx] = useState<string>('')
  const [saveError, setSaveError] = useState('')

  useEffect(() => {
    learning.write('split', String(split))
  }, [split])

  useEffect(() => {
    if (setReviewCursor.current) {
      t.jump(setReviewCursor.current)
      setReviewCursor.current = 0
    }
  }, [t.data])

  // Initial subtle preview in step-model mode on default sample
  useEffect(() => {
    if (tool === 'syntax' && !real && program.source === example(language, 11) && !t.total) {
      t.run(program, 'preview')
    }
  }, [tool, language, real])

  // Auto-load Loop walkthrough or Dijkstra when visiting /lab/loops or /lab/algorithms
  useEffect(() => {
    if (tool === 'loops' && program.source !== LOOP_WALKTHROUGH) {
      const next: Program = { language: 'python', source: LOOP_WALKTHROUGH, input: '' }
      onLoadProgram(next, 97, -1, false)
      onEngineChange('teacher')
      learning.write('v3-mode', 'teacher')
      t.run(next, 'trace', r => {
        const entry = r.events.find(e => {
          const v = e.stackFrames.at(-1)?.vars
          return v?.total === 6 && v?.n === 4
        })
        if (entry) {
          t.pause()
          setReviewCursor.current = entry.step
        }
      })
    } else if (tool === 'algorithms' && program.source !== DIJKSTRA_PROGRAM) {
      const next: Program = { language: 'python', source: DIJKSTRA_PROGRAM, input: '' }
      onLoadProgram(next, 98, -1, false)
      onEngineChange('teacher')
      learning.write('v3-mode', 'teacher')
      t.run(next, 'trace', r => {
        const entry = r.events.find(e => {
          const v = e.stackFrames.at(-1)?.vars
          return v?.node === 'C' && v?.dist
        })
        if (entry) {
          t.pause()
          setReviewCursor.current = entry.step
        }
      })
    }
  }, [tool])

  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        onSaveDraft()
        return
      }
      if (document.querySelector('[role="dialog"]')) return
      if (e.key === 'Escape' && focusMode) {
        onToggleFocus()
        return
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault()
        start()
        return
      }
      if ((e.target as HTMLElement).closest('input,textarea,button,select,summary,[contenteditable]')) return
      if (e.key === ' ') {
        e.preventDefault()
        t.total ? t.toggle() : start()
      }
      if (e.key === 'ArrowLeft') t.jump(t.at - 1)
      if (e.key === 'ArrowRight') t.jump(t.at + 1)
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  })

  useEffect(() => () => trial.current?.terminate(), [])

  const lines = useMemo(() => program.source.split('\n'), [program.source])
  const inputKey = JSON.stringify([language, program.source])
  const baseline =
    pattern >= 0
      ? lesson(language, 0, pattern, rows)
      : sample === 97
      ? LOOP_WALKTHROUGH
      : sample === 98
      ? DIJKSTRA_PROGRAM
      : example(language, sample)

  function start(mode: 'run' | 'trace' = 'trace', onFinish?: (r: Recording) => void) {
    if (needsStandardInput(language, program.source)) {
      setShowInput(true)
      if (!program.input && inputReadyFor !== inputKey) {
        setHint('This program reads input. Enter values below, then choose Run or Visualize again.')
        if (matchMedia('(max-width: 800px)').matches) setMobileTab('editor')
        requestAnimationFrame(() => document.getElementById('standard-input')?.focus())
        return
      }
    }
    if (engine === 'server' && !allowSend(mode === 'trace')) {
      onFinish?.({ events: [], output: '', error: 'Cancelled' })
      return
    }
    setHint(engine === 'teacher' ? 'Teacher · offline' : real ? runtimeLabel(language) : 'Server · disabled')
    setFile('')
    t.run(program, mode, r => {
      if (mode === 'trace' && reviewStep && r.events.length) {
        t.pause()
        setReviewCursor.current = Math.min(reviewStep, r.events.length)
        onClearReviewStep()
      }
      onFinish?.(r)
    })
    if (matchMedia('(max-width: 800px)').matches) {
      setMobileTab(mode === 'run' ? 'console' : 'visualize')
    }
  }

  function setExample(j: number, n = rows) {
    const a = j >= 100 ? j - 100 : -1
    const next: Program = {
      language,
      source: a >= 0 ? lesson(language, 0, a, n) : j === 97 ? LOOP_WALKTHROUGH : j === 98 ? DIJKSTRA_PROGRAM : example(language, j),
      input: ''
    }
    setFile('')
    setTarget(null)
    t.clear(true)
    onLoadProgram(next, a >= 0 ? 0 : j, a)
    onSetRows(n)
  }

  function reverseChallenge() {
    trial.current?.terminate()
    const w = (trial.current = new Worker('/worker.js'))
    const kill = () => {
      w.terminate()
      if (trial.current === w) trial.current = null
    }
    const timeout = window.setTimeout(() => {
      if (trial.current === w) {
        kill()
        setHint('Prediction timed out')
      }
    }, 3000)
    w.onmessage = ({ data }) => {
      clearTimeout(timeout)
      if (trial.current !== w) return
      kill()
      onLoadProgram({ ...program, source: '' }, sample, pattern)
      setTarget(data.output)
    }
    w.onerror = () => {
      clearTimeout(timeout)
      kill()
      setHint('Worker unavailable')
    }
    w.postMessage({ ...program, source: baseline, mode: 'run' })
  }

  function openHelperModal() {
    const ext = { python: 'py', java: 'java', cpp: 'hpp', c: 'h' }[language]
    setHelperName((language === 'java' ? 'Helper' : 'helper') + '.' + ext)
    setHelperError('')
    setHelperDialog(true)
  }

  function confirmAddHelper(e: React.FormEvent) {
    e.preventDefault()
    const ext = { python: 'py', java: 'java', cpp: 'hpp', c: 'h' }[language]
    const name = helperName.trim()
    if (
      !/^[a-zA-Z][a-zA-Z0-9_]{0,38}\.[a-z]+$/.test(name) ||
      name.split('.')[1] !== ext ||
      /^main\./i.test(name) ||
      name in (program.files || {}) ||
      Object.keys(program.files || {}).length >= 6
    ) {
      setHelperError(`Use a unique filename ending in .${ext} (up to 6 helpers).`)
      return
    }
    t.clear()
    onUpdateProgram({ ...program, files: { ...program.files, [name]: '' } })
    setFile(name)
    setHelperDialog(false)
  }

  function walkLoop() {
    navigateTo('/lab/loops')
  }

  const forcedStageTab: StageTab | undefined =
    typeof matchMedia === 'function' && matchMedia('(max-width: 800px)').matches
      ? mobileTab === 'variables'
        ? 'variables'
        : mobileTab === 'console'
        ? 'output'
        : mobileTab === 'visualize'
        ? 'execution'
        : undefined
      : undefined

  return (
    <div className={`cl-codelab-page ${focusMode ? 'is-focus' : ''}`} style={{ '--split': split + '%' } as CSSProperties}>
      {/* Contextual Code Lab Tool Switcher */}
      {!focusMode && (
        <div className="cl-lab-subnav" role="tablist" aria-label="Code Lab tools">
          {LAB_TOOLS.map(item => {
            const Icon = item.icon
            const active = tool === item.id
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`cl-lab-subtab ${active ? 'is-active' : ''}`}
                onClick={() => navigateTo(item.path)}
              >
                <Icon size={15} />
                <span>{item.label}</span>
              </button>
            )
          })}
        </div>
      )}

      {/* Non-IDE Sub-Views */}
      {tool === 'functions' ? (
        <FunctionExplorerView
          initialLang={language}
          onOpenInLab={p => {
            onLoadProgram(p, 11, -1, false)
            navigateTo('/lab/syntax')
          }}
        />
      ) : tool === 'data-structures' ? (
        <StructuresLabView />
      ) : tool === 'compare' ? (
        <CompareLabView
          currentProgram={program}
          onSelectLessonLanguage={(l, idx) => {
            onSelectLanguage(l)
            navigateTo(`/learn/${l}/${idx}`)
          }}
        />
      ) : (
        /* Main 3-Region Code Lab IDE */
        <div className="cl-ide-shell" data-mobile-tab={mobileTab}>
          {classTarget.back && learning.address && (
            <div className="assignmentBar">
              <details>
                <summary>Problem · {classTarget.back.title}</summary>
                <article>
                  <p>{classTarget.back.description}</p>
                  {classTarget.back.due && <small>Due {new Date(classTarget.back.due).toLocaleString()}</small>}
                  {classTarget.back.hint && (
                    <details>
                      <summary>Hint</summary>
                      {classTarget.back.hint}
                    </details>
                  )}
                  {classTarget.back.cases.map((item, idx) => (
                    <div key={idx}>
                      <b>Case {idx + 1}</b>
                      <pre>Input{'\n' + item.input}</pre>
                      <pre>Expected{'\n' + item.output}</pre>
                    </div>
                  ))}
                </article>
              </details>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  const back = classTarget.back!
                  navigateTo(`/classroom/${back.room}/assignments/${back.id}`)
                }}
              >
                Return to assignment · {classTarget.back.title}
              </Button>
              <button type="button" className="cl-icon-btn" aria-label="Dismiss assignment" onClick={onDismissAssignment}>
                <X size={16} />
              </button>
            </div>
          )}

          {/* Execution & Editor Toolbar */}
          <div className="toolsRow">
            <label className="picker">
              <Code2 size={16} />
              <select aria-label="Language" value={language} onChange={e => onSelectLanguage(e.target.value as Lang)}>
                {languages.map(v => (
                  <option key={v} value={v}>
                    {labels[v]}
                  </option>
                ))}
              </select>
              <ChevronDown size={15} />
            </label>

            <label className="picker examples">
              <FolderOpen size={16} />
              <select
                aria-label="Examples"
                value={program.source === baseline ? (pattern >= 0 ? pattern + 100 : sample) : -1}
                onChange={e => setExample(+e.target.value)}
              >
                <option value="-1" disabled>
                  My program
                </option>
                <optgroup label="Programs">
                  {real && language === 'python' && (
                    <>
                      <option value="97">Loop walkthrough</option>
                      <option value="98">Dijkstra · heapq</option>
                    </>
                  )}
                  {topics.map((x, j) => (
                    <option value={j} key={x}>
                      {x}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Pattern lab">
                  {patterns.map((x, j) => (
                    <option value={100 + j} key={x}>
                      {x}
                    </option>
                  ))}
                </optgroup>
              </select>
              <ChevronDown size={15} />
            </label>

            {pattern >= 0 && (
              <>
                <label className="cl-rows-pick">
                  Rows
                  <select aria-label="Rows" value={rows} onChange={e => setExample(pattern + 100, +e.target.value)}>
                    {[1, 2, 3, 4, 5, 6].map(n => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </label>
                <Button variant="secondary" size="sm" onClick={reverseChallenge}>
                  Reverse challenge
                </Button>
              </>
            )}

            <select
              className="engineSelect"
              aria-label="Mode"
              title="Teacher runs offline in your browser. Server mode is disabled."
              value={engine}
              onChange={e => {
                const value = e.target.value as Engine
                if (value !== 'teacher') return
                t.clear()
                onEngineChange(value)
                setHint('')
                learning.write('v3-mode', value)
              }}
            >
              <option value="teacher">Teacher · offline</option>
              <option value="server" disabled>Server · disabled</option>
            </select>

            <div className="actions">
              <Button
                variant="secondary"
                size="sm"
                title="Save copy to My Work"
                aria-label="Save copy"
                onClick={() => {
                  setProjectTitle((program.name || files[language]).slice(0, 60))
                  const existing = program.name ? learning.state.projects.findIndex(p => p.name === program.name) : -1
                  setOverwriteIdx(existing >= 0 ? String(existing) : '')
                  setSaveError('')
                  setSaveDialog(true)
                }}
              >
                <Bookmark size={15} />
              </Button>
              <Button variant="secondary" className="run" onClick={() => start('run')}>
                <Play size={14} /> Run
              </Button>
              <Button variant="primary" className="primary" onClick={() => start('trace')}>
                <ScanLine size={15} /> Visualize
              </Button>
              <Button
                variant={tutorOpen ? 'primary' : 'secondary'}
                size="sm"
                aria-expanded={tutorOpen}
                onClick={() => setTutorOpen(v => !v)}
              >
                <Lightbulb size={15} /> Tutor
              </Button>
              <button
                type="button"
                className="cl-icon-btn"
                aria-label={focusMode ? 'Exit focus' : 'Focus mode'}
                onClick={onToggleFocus}
              >
                {focusMode ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
              </button>
            </div>
          </div>

          {target !== null && (
            <div className="target">
              <pre>{target}</pre>
              <span>
                Reproduce this pattern. {t.data.output === target && !t.data.error ? 'Matched!' : 'Edit the program and run to compare.'}
              </span>
              <Button variant="secondary" size="sm" onClick={() => setTarget(null)}>
                Close
              </Button>
            </div>
          )}

          {/* Mobile Contextual Code Lab Tabs: Editor, Visualize, Variables, Console */}
          <div className="mobileTabs" role="tablist" aria-label="Mobile lab panels">
            <button type="button" role="tab" aria-pressed={mobileTab === 'editor'} onClick={() => setMobileTab('editor')}>
              <Code2 size={15} /> Editor
            </button>
            <button type="button" role="tab" aria-pressed={mobileTab === 'visualize'} onClick={() => setMobileTab('visualize')}>
              <PanelTop size={15} /> Visualize
            </button>
            <button type="button" role="tab" aria-pressed={mobileTab === 'variables'} onClick={() => setMobileTab('variables')}>
              Variables
            </button>
            <button type="button" role="tab" aria-pressed={mobileTab === 'console'} onClick={() => setMobileTab('console')}>
              Console
            </button>
          </div>

          {/* 3-Region Desktop Grid (Editor + Resizable Divider + Stage + Optional Tutor) */}
          <div
            className={`cl-lab-regions ${tutorOpen ? 'has-tutor' : ''}`}
            onTouchStart={e => {
              touch.current = [e.touches[0].clientX, e.touches[0].clientY]
            }}
            onTouchEnd={e => {
              const dx = e.changedTouches[0].clientX - touch.current[0]
              const dy = e.changedTouches[0].clientY - touch.current[1]
              if (Math.abs(dx) > 85 && Math.abs(dy) < 40) {
                setMobileTab(dx < 0 ? 'visualize' : 'editor')
              }
            }}
          >
            <div className="panes">
              <section className="sourcePane" aria-label="Code editor">
                <div className="filename">
                  <span className="fileDot" />
                  {Object.keys(program.files || {}).length ? (
                    <select aria-label="Project file" value={file} onChange={e => setFile(e.target.value)}>
                      <option value="">{files[language]}</option>
                      {Object.keys(program.files || {}).map(k => (
                        <option key={k}>{k}</option>
                      ))}
                    </select>
                  ) : (
                    <b>{program.name || files[language]}</b>
                  )}
                  <button type="button" title="Add helper file" aria-label="Add helper file" onClick={openHelperModal}>
                    + File
                  </button>
                  {file && (
                    <button
                      type="button"
                      title="Remove helper"
                      aria-label="Remove helper"
                      onClick={() => {
                        if (confirm('Remove ' + file + '?')) {
                          const nextFiles = { ...program.files }
                          delete nextFiles[file]
                          setFile('')
                          t.clear()
                          onUpdateProgram({ ...program, files: nextFiles })
                        }
                      }}
                    >
                      <X size={14} />
                    </button>
                  )}
                  <span className="spacer" />
                  <button type="button" className="draftSave" title="Save draft · Ctrl S" onClick={onSaveDraft}>
                    Save
                  </button>
                  <button
                    type="button"
                    title="Reset to example"
                    aria-label="Reset to example"
                    onClick={() => {
                      if (confirm('Replace this draft with the original example?')) {
                        const x: Program = { language, source: baseline, input: '' }
                        t.clear(true)
                        onLoadProgram(x, sample, pattern)
                      }
                    }}
                  >
                    <Undo2 size={14} />
                  </button>
                  <button
                    type="button"
                    title="New blank program"
                    aria-label="New blank program"
                    onClick={() => {
                      if (
                        (!program.source.trim() && !Object.keys(program.files || {}).length) ||
                        confirm('Clear this editor? Save any work you need in My Work first.')
                      ) {
                        t.clear(true)
                        onLoadProgram({ language, source: '', input: '' }, 11)
                      }
                    }}
                  >
                    <Plus size={15} />
                  </button>
                </div>

                {!!Object.keys(program.files || {}).length && (
                  <div className="fileTabs">
                    {['', ...Object.keys(program.files || {})].map(name => (
                      <button key={name} type="button" aria-pressed={file === name} onClick={() => setFile(name)}>
                        {name || files[language]}
                      </button>
                    ))}
                  </div>
                )}

                <Suspense fallback={<div className="loading">Loading editor…</div>}>
                  <Editor
                    tabSize={tabSize}
                    ref={editorRef}
                    key={version + ':' + file}
                    source={file ? program.files?.[file] || '' : program.source}
                    language={language}
                    line={file ? 0 : t.s?.sourceLine || 0}
                    error={t.s?.eventType === 'error'}
                    points={file ? [] : t.points}
                    toggle={file ? () => setHint('Breakpoints are available in the entry file') : t.point}
                    onEdit={source => {
                      t.clear()
                      onUpdateProgram(
                        file ? { ...program, files: { ...program.files, [file]: source } } : { ...program, source }
                      )
                    }}
                  />
                </Suspense>

                <div className="symbols">
                  {['    ', ':', '(', ')', '{', '}', '[', ']', '=', ';'].map(x => (
                    <button key={x} type="button" onClick={() => editorRef.current?.insert(x)}>
                      {x.trim() || 'Tab'}
                    </button>
                  ))}
                </div>

                {showInput && (
                  <textarea
                    id="standard-input"
                    aria-label="Standard input"
                    placeholder="One value per line"
                    value={program.input}
                    onFocus={() => {
                      setInputReadyFor(inputKey)
                      setHint('Input box ready. Enter values, then choose Run or Visualize again.')
                    }}
                    onChange={e => {
                      t.clear()
                      setInputReadyFor(inputKey)
                      setHint('Input saved. Choose Run or Visualize to proceed.')
                      onUpdateProgram({ ...program, input: e.target.value })
                    }}
                  />
                )}

                <div className="sourceFoot">
                  <button type="button" aria-expanded={showInput} onClick={() => setShowInput(!showInput)}>
                    <TerminalSquare size={14} /> Input{program.input ? ' •' : ''}
                    <ChevronDown size={14} />
                  </button>
                  <div className="editActions">
                    {['Undo', 'Redo', 'Indent'].map(a => (
                      <button key={a} type="button" onClick={() => editorRef.current?.action(a)}>
                        {a}
                      </button>
                    ))}
                  </div>
                  <span>
                    {lines.length} ln · {t.points.length ? t.points.length + ' bp' : 'Click line #'}
                  </span>
                </div>
              </section>

              <div
                className="divider"
                aria-valuemin={28}
                aria-valuemax={62}
                title="Drag to resize or double-click to reset"
                onDoubleClick={() => setSplit(45)}
                role="separator"
                aria-label="Resize panes"
                aria-valuenow={Math.round(split)}
                aria-orientation="vertical"
                tabIndex={0}
                onKeyDown={e => {
                  if (e.key.startsWith('Arrow')) {
                    e.stopPropagation()
                    setSplit(Math.min(62, Math.max(28, split + (e.key === 'ArrowLeft' ? -2 : 2))))
                  }
                }}
                onPointerDown={e => e.currentTarget.setPointerCapture(e.pointerId)}
                onPointerMove={e => {
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                    const r = e.currentTarget.parentElement!.getBoundingClientRect()
                    setSplit(Math.max(28, Math.min(62, ((e.clientX - r.left) / r.width) * 100)))
                  }
                }}
              />

              <Stage
                source={program.source}
                walk={walkLoop}
                native={real}
                activeLine={lines[(t.s?.sourceLine || 0) - 1] || ''}
                t={t}
                pattern={pattern >= 0}
                grid={grid}
                setGrid={setGrid}
                forcedTab={forcedStageTab}
              />
            </div>

            {tutorOpen && (
              <TutorPanel
                source={program.source}
                language={language}
                t={t}
                activeLine={lines[(t.s?.sourceLine || 0) - 1] || ''}
                contextKey={`lab-${language}`}
                onClose={() => setTutorOpen(false)}
              />
            )}
          </div>

          <Playback t={t} start={() => start('trace')} />

          <div className="cl-lab-status-bar">
            <span>{learning.warning || hint || `${runtimeLabel(language)} · Ready`}</span>
            <div className="cl-lab-status-links">
              <button type="button" onClick={() => navigateTo('/practice')}>Practice exercises</button>
              <button type="button" onClick={() => navigateTo('/lab/compare')}>Compare languages</button>
              <button type="button" onClick={() => navigateTo('/settings')}>Runtime guide</button>
            </div>
          </div>
        </div>
      )}

      {/* Small Dialog: Add Helper File */}
      <SmallDialog open={helperDialog} title="Add helper file" onClose={() => setHelperDialog(false)}>
        <form onSubmit={confirmAddHelper} className="cl-dialog-form">
          <p>Create a helper module or header. Tracing observes execution inside the entry file.</p>
          <label className="cl-field-label" htmlFor="helper-filename">Filename</label>
          <input
            id="helper-filename"
            className="cl-input"
            autoFocus
            value={helperName}
            onChange={e => setHelperName(e.target.value)}
          />
          {helperError && <p className="cl-text-error">{helperError}</p>}
          <div className="cl-dialog-actions">
            <Button type="button" variant="secondary" onClick={() => setHelperDialog(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Create file</Button>
          </div>
        </form>
      </SmallDialog>

      {/* Small Dialog: Save Copy to My Work */}
      <SmallDialog open={saveDialog} title="Save program to My Work" onClose={() => setSaveDialog(false)}>
        <form
          onSubmit={e => {
            e.preventDefault()
            if (!projectTitle.trim()) return
            const idx = overwriteIdx !== '' ? Number(overwriteIdx) : undefined
            const res = onSaveProject(projectTitle.trim(), idx)
            if (!res.ok) {
              setSaveError(res.error || 'Could not save program.')
              return
            }
            setSaveDialog(false)
            setHint(
              learning.address
                ? `Saved "${projectTitle.trim()}" (${learning.state.projects.length}/20) · Syncing to Firestore`
                : `Saved "${projectTitle.trim()}" (${learning.state.projects.length}/20) on this device`
            )
          }}
          className="cl-dialog-form"
        >
          <p>
            {learning.state.projects.length} / 20 programs used
            {learning.address ? ' · Synced with Firebase Firestore.' : ' · Sign in to sync across devices.'}
          </p>
          <label className="cl-field-label" htmlFor="save-proj-name">Program title</label>
          <input
            id="save-proj-name"
            className="cl-input"
            maxLength={60}
            autoFocus
            value={projectTitle}
            onChange={e => { setProjectTitle(e.target.value); setSaveError('') }}
          />
          {learning.state.projects.length > 0 && (
            <>
              <label className="cl-field-label" htmlFor="save-overwrite-select">Save mode</label>
              <select
                id="save-overwrite-select"
                className="cl-select"
                value={overwriteIdx}
                onChange={e => {
                  setOverwriteIdx(e.target.value)
                  setSaveError('')
                  if (e.target.value !== '') {
                    const p = learning.state.projects[Number(e.target.value)]
                    if (p) setProjectTitle(p.name)
                  }
                }}
              >
                <option value="">Save as new program ({learning.state.projects.length}/20)</option>
                {learning.state.projects.map((p, idx) => (
                  <option key={idx} value={String(idx)}>
                    Overwrite: {p.name} ({labels[p.language]})
                  </option>
                ))}
              </select>
            </>
          )}
          {saveError && <p className="cl-text-error">{saveError}</p>}
          <div className="cl-dialog-actions">
            <Button type="button" variant="secondary" onClick={() => setSaveDialog(false)}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={!projectTitle.trim() || !program.source.trim()}>
              Save program
            </Button>
          </div>
        </form>
      </SmallDialog>
    </div>
  )
}
