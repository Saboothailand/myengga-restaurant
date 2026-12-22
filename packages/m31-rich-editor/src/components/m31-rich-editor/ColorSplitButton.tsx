'use client'

import { ChevronDown, Highlighter, Palette } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { m31RichEditorCopy, type M31RichEditorLocale } from './copy'

const PALETTE = [
  '#000000', '#434343', '#666666', '#999999', '#b7b7b7', '#cccccc', '#d9d9d9', '#efefef', '#f3f3f3', '#ffffff',
  '#980000', '#ff0000', '#ff9900', '#ffff00', '#00ff00', '#00ffff', '#4a86e8', '#0000ff', '#9900ff', '#ff00ff',
  '#e6b8af', '#f4cccc', '#fce5cd', '#fff2cc', '#d9ead3', '#d0e0e3', '#c9daf8', '#cfe2f3', '#d9d2e9', '#ead1dc',
]

export function ColorSplitButton({
  kind,
  locale,
  lastColor,
  onApply,
  onClear,
  active,
}: {
  kind: 'text' | 'highlight'
  locale: M31RichEditorLocale
  lastColor: string
  onApply: (color: string) => void
  onClear: () => void
  active?: boolean
}) {
  const copy = m31RichEditorCopy(locale)
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const title = kind === 'text' ? copy.textColor : copy.highlightColor

  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  return (
    <div className="m31-re-color-split" ref={rootRef}>
      <button
        type="button"
        className={`m31-re-btn m31-re-color-main${active ? ' is-active' : ''}`}
        title={title}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => onApply(lastColor)}
      >
        {kind === 'text' ? <Palette className="m31-re-icon" /> : <Highlighter className="m31-re-icon" />}
        <span className="m31-re-color-bar" style={{ backgroundColor: lastColor }} />
      </button>
      <button
        type="button"
        className="m31-re-btn m31-re-color-caret"
        title={title}
        aria-expanded={open}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen((v) => !v)}
      >
        <ChevronDown className="m31-re-icon-sm" />
      </button>
      {open ? (
        <div className="m31-re-color-panel">
          <button type="button" className="m31-re-dd-item" onClick={() => { onClear(); setOpen(false) }}>
            {copy.noColor}
          </button>
          <div className="m31-re-color-grid">
            {PALETTE.map((c) => (
              <button
                key={c}
                type="button"
                className="m31-re-color-swatch"
                style={{ backgroundColor: c }}
                title={c}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onApply(c)
                  setOpen(false)
                }}
              />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  )
}
