/* Centralized design token references for JS/SVG/CodeMirror consumers */

export const DESIGN_THEME = {
  editorSyntax: {
    keyword: 'var(--editor-keyword)',
    literal: 'var(--editor-literal)',
    comment: 'var(--editor-comment)',
    functionOrOp: 'var(--editor-function)',
    variable: 'var(--editor-foreground)',
    type: 'var(--editor-type)'
  },
  viz: {
    gold: 'var(--accent-gold)',
    goldInk: 'var(--text-on-gold)',
    emerald: 'var(--accent-primary)',
    emeraldBright: 'var(--accent-primary-hover)',
    sage: 'var(--accent-soft)'
  }
} as const
