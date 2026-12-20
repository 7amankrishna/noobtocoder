import { useLayoutEffect, useRef, forwardRef, useImperativeHandle } from 'react'
import { EditorView, Decoration, ViewPlugin, lineNumbers, highlightSpecialChars, drawSelection, keymap, highlightActiveLine, highlightActiveLineGutter } from '@codemirror/view'
import { EditorState, StateEffect, Compartment } from '@codemirror/state'
import { defaultKeymap, history, historyKeymap, indentWithTab, undo, redo, indentSelection } from '@codemirror/commands'
import { indentOnInput, bracketMatching, syntaxHighlighting, HighlightStyle, indentUnit } from '@codemirror/language'
import { autocompletion, completionKeymap, closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete'
import { tags } from '@lezer/highlight'
import { python } from '@codemirror/lang-python'
import { java } from '@codemirror/lang-java'
import { cpp } from '@codemirror/lang-cpp'
import type { Lang } from './model'
import { usePreferences } from './preferences'
import { DESIGN_THEME } from './design/theme'

const forestSyntax = syntaxHighlighting(
  HighlightStyle.define([
    { tag: tags.keyword, color: DESIGN_THEME.editorSyntax.keyword, fontWeight: '600' },
    { tag: [tags.string, tags.number, tags.bool], color: DESIGN_THEME.editorSyntax.literal },
    { tag: tags.comment, color: DESIGN_THEME.editorSyntax.comment, fontStyle: 'italic' },
    { tag: [tags.function(tags.variableName), tags.operator], color: DESIGN_THEME.editorSyntax.functionOrOp },
    { tag: tags.typeName, color: DESIGN_THEME.editorSyntax.type },
    { tag: tags.variableName, color: DESIGN_THEME.editorSyntax.variable }
  ])
)

interface Props {
  tabSize: number
  language: Lang
  source: string
  line: number
  error: boolean
  points: number[]
  onEdit: (s: string) => void
  toggle: (line: number) => void
  readOnly?: boolean
}

export type EditorHandle = {
  action: (a: string) => void
  insert: (s: string) => void
  focusLine: (n: number) => void
}

const refresh = StateEffect.define<null>()

export default forwardRef<EditorHandle, Props>(function Editor(props, ref) {
  const { wordWrap, suggestions, theme } = usePreferences()
  const editable = useRef(new Compartment())
  const host = useRef<HTMLDivElement>(null)
  const instance = useRef<EditorView | null>(null)
  const live = useRef(props)
  live.current = props

  useImperativeHandle(ref, () => ({
    action(a) {
      const v = instance.current
      if (!v) return
      if (a === 'Undo') undo(v)
      else if (a === 'Redo') redo(v)
      else indentSelection(v)
      v.focus()
    },
    insert(text) {
      const v = instance.current
      if (v) {
        v.dispatch(v.state.replaceSelection(text))
        v.focus()
      }
    },
    focusLine(n) {
      const v = instance.current
      if (v && n > 0 && n <= v.state.doc.lines) {
        v.dispatch({ selection: { anchor: v.state.doc.line(n).from }, scrollIntoView: true })
        v.focus()
      }
    }
  }))

  useLayoutEffect(() => {
    function mark(v: EditorView) {
      const { line, error, points } = live.current
      const lines = new Set([...points, line])
      return Decoration.set(
        [...lines]
          .filter(i => i > 0 && i <= v.state.doc.lines)
          .map(i =>
            Decoration.line({
              class: (points.includes(i) ? 'break-line ' : '') + (i === line ? (error ? 'fault' : 'executing') : '')
            }).range(v.state.doc.line(i).from)
          ),
        true
      )
    }

    const markers = ViewPlugin.fromClass(
      class {
        decorations
        constructor(v: EditorView) {
          this.decorations = mark(v)
        }
        update(u: import('@codemirror/view').ViewUpdate) {
          if (u.docChanged || u.transactions.some(t => t.effects.some(e => e.is(refresh)))) {
            this.decorations = mark(u.view)
          }
        }
      },
      { decorations: p => p.decorations }
    )

    const view = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: props.source,
        extensions: [
          lineNumbers({
            domEventHandlers: {
              mousedown(v, line) {
                live.current.toggle(v.state.doc.lineAt(line.from).number)
                return true
              }
            }
          }),
          history(),
          drawSelection(),
          highlightSpecialChars(),
          highlightActiveLine(),
          highlightActiveLineGutter(),
          indentOnInput(),
          bracketMatching(),
          closeBrackets(),
          autocompletion({ activateOnTyping: suggestions }),
          ...(wordWrap ? [EditorView.lineWrapping] : []),
          forestSyntax,
          EditorView.theme({}, { dark: theme !== 'day' }),
          editable.current.of([EditorState.readOnly.of(!!props.readOnly), EditorView.editable.of(!props.readOnly)]),
          EditorState.tabSize.of(props.tabSize),
          indentUnit.of(' '.repeat(props.tabSize)),
          keymap.of([...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap, ...completionKeymap, indentWithTab]),
          props.language === 'python' ? python() : props.language === 'java' ? java() : cpp(),
          markers,
          EditorView.contentAttributes.of({ 'aria-label': 'Source code', autocapitalize: 'off', spellcheck: 'false' }),
          EditorView.updateListener.of(u => {
            if (u.docChanged) live.current.onEdit(u.state.doc.toString())
          })
        ]
      })
    })
    instance.current = view
    return () => {
      view.destroy()
      instance.current = null
    }
  }, [props.language, props.tabSize, wordWrap, suggestions, theme])

  useLayoutEffect(() => {
    instance.current?.dispatch({ effects: editable.current.reconfigure([EditorState.readOnly.of(!!props.readOnly), EditorView.editable.of(!props.readOnly)]) })
  }, [props.readOnly])

  useLayoutEffect(() => {
    const v = instance.current
    if (!v) return
    const n = props.line
    v.dispatch({
      effects: [
        refresh.of(null),
        ...(n > 0 && n <= v.state.doc.lines ? [EditorView.scrollIntoView(v.state.doc.line(n).from, { y: 'nearest', yMargin: 24 })] : [])
      ]
    })
  }, [props.line, props.points, props.error, props.tabSize])

  return <div className="editorHost" ref={host} />
})
