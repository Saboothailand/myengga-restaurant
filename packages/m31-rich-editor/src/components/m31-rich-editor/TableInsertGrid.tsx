'use client'

import { useState } from 'react'

import type { M31RichEditorLocale } from './copy'
import { m31RichEditorCopy } from './copy'

const MAX = 8

export function TableInsertGrid({
  open,
  locale,
  onClose,
  onInsert,
}: {
  open: boolean
  locale: M31RichEditorLocale
  onClose: () => void
  onInsert: (rows: number, cols: number) => void
}) {
  const copy = m31RichEditorCopy(locale)
  const [hover, setHover] = useState({ rows: 0, cols: 0 })

  if (!open) return null

  return (
    <div className="m31-re-table-grid-pop" role="dialog" aria-label={copy.table}>
      <div className="m31-re-table-grid-head">
        <span>
          {hover.rows > 0 ? `${hover.rows} × ${hover.cols}` : copy.tableInsertHint}
        </span>
        <button type="button" className="m31-re-btn" onClick={onClose} aria-label="Close">
          ×
        </button>
      </div>
      <div className="m31-re-table-grid">
        {Array.from({ length: MAX }, (_, r) =>
          Array.from({ length: MAX }, (_, c) => {
            const row = r + 1
            const col = c + 1
            const active = row <= hover.rows && col <= hover.cols
            return (
              <button
                key={`${row}-${col}`}
                type="button"
                className={`m31-re-table-grid-cell${active ? ' is-active' : ''}`}
                onMouseEnter={() => setHover({ rows: row, cols: col })}
                onClick={() => {
                  onInsert(row, col)
                  onClose()
                }}
              />
            )
          }),
        )}
      </div>
    </div>
  )
}
