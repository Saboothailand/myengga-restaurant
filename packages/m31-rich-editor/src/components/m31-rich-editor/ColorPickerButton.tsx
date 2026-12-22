'use client'

import { ChevronDown, Palette } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { m31RichEditorCopy, type M31RichEditorLocale } from './copy'

const PALETTE = [
  '#000000', '#434343', '#666666', '#999999', '#b7b7b7', '#cccccc', '#d9d9d9', '#efefef', '#f3f3f3', '#ffffff',
  '#980000', '#ff0000', '#ff9900', '#ffff00', '#00ff00', '#00ffff', '#4a86e8', '#0000ff', '#9900ff', '#ff00ff',
  '#e6b8af', '#f4cccc', '#fce5cd', '#fff2cc', '#d9ead3', '#d0e0e3', '#c9daf8', '#cfe2f3', '#d9d2e9', '#ead1dc',
]

function normalizeHex(input: string): string | null {
  const v = input.trim().replace(/^#/, '')
  if (/^[0-9a-fA-F]{6}$/.test(v)) return `#${v.toLowerCase()}`
  if (/^[0-9a-fA-F]{3}$/.test(v)) {
    const e = v.split('').map((c) => c + c).join('')
    return `#${e.toLowerCase()}`
  }
  return null
}

type ColorTab = 'text' | 'background'

export function ColorPickerButton({
  locale,
  lastTextColor,
  lastBgColor,
  onApplyText,
  onApplyBackground,
  onClearText,
  onClearBackground,
  textActive,
  bgActive,
}: {
  locale: M31RichEditorLocale
  lastTextColor: string
  lastBgColor: string
  onApplyText: (color: string) => void
  onApplyBackground: (color: string) => void
  onClearText: () => void
  onClearBackground: () => void
  textActive?: boolean
  bgActive?: boolean
}) {
  const copy = m31RichEditorCopy(locale)
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<ColorTab>('text')
  const [hexInput, setHexInput] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)
  const activeColor = tab === 'text' ? lastTextColor : lastBgColor
  const panelActive = tab === 'text' ? textActive : bgActive

  useEffect(() => {
    if (!open) return
    setHexInput(activeColor.replace(/^#/, ''))
  }, [open, activeColor, tab])

  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  const apply = (color: string) => {
    if (tab === 'text') onApplyText(color)
    else onApplyBackground(color)
  }

  const clear = () => {
    if (tab === 'text') onClearText()
    else onClearBackground()
    setOpen(false)
  }

  return (
    <div className="m31-re-color-split" ref={rootRef}>
      <button
        type="button"
        className={`m31-re-btn m31-re-color-main${panelActive ? ' is-active' : ''}`}
        title={copy.textColor}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => onApplyText(lastTextColor)}
      >
        <Palette className="m31-re-icon" />
        <span className="m31-re-color-bar" style={{ backgroundColor: lastTextColor }} />
      </button>
      <button
        type="button"
        className="m31-re-btn m31-re-color-caret"
        title={copy.textColor}
        aria-expanded={open}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen((v) => !v)}
      >
        <ChevronDown className="m31-re-icon-sm" />
      </button>
      {open ? (
        <div className="m31-re-color-panel m31-re-color-panel--tabs">
          <div className="m31-re-modal-tabs m31-re-modal-tabs--compact">
            <button
              type="button"
              className={tab === 'text' ? 'is-active' : undefined}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setTab('text')}
            >
              Text
            </button>
            <button
              type="button"
              className={tab === 'background' ? 'is-active' : undefined}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setTab('background')}
            >
              Background
            </button>
          </div>
          <button type="button" className="m31-re-dd-item" onMouseDown={(e) => e.preventDefault()} onClick={clear}>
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
                  apply(c)
                  setOpen(false)
                }}
              />
            ))}
          </div>
          <label className="m31-re-field m31-re-field--inline">
            <span>Hex</span>
            <div className="m31-re-hex-row">
              <span>#</span>
              <input
                className="m31-re-input"
                value={hexInput}
                onChange={(e) => setHexInput(e.target.value.replace(/[^0-9a-fA-F]/g, '').slice(0, 6))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    const hex = normalizeHex(hexInput)
                    if (hex) {
                      apply(hex)
                      setOpen(false)
                    }
                  }
                }}
              />
              <button
                type="button"
                className="m31-re-btn m31-re-btn--ghost"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  const hex = normalizeHex(hexInput)
                  if (hex) {
                    apply(hex)
                    setOpen(false)
                  }
                }}
              >
                Apply
              </button>
            </div>
          </label>
        </div>
      ) : null}
    </div>
  )
}
