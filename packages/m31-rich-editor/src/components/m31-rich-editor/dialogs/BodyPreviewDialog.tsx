'use client'

import {richDialogText as tr} from '../dialog-copy'
import type {M31RichEditorLocale} from '../copy'

import { X } from 'lucide-react'

export function BodyPreviewDialog({
  locale = 'en',
  open,
  html,
  onClose,
}: {
  locale?: M31RichEditorLocale
  open: boolean
  html: string
  onClose: () => void
}) {
  if (!open) return null
  return (
    <div className="m31-re-modal-backdrop" onClick={onClose}>
      <div className="m31-re-modal m31-re-modal--wide m31-re-modal--preview" onClick={(e) => e.stopPropagation()} role="dialog">
        <div className="m31-re-modal-head">
          <h2>{tr(locale, "Preview")}</h2>
          <button type="button" className="m31-re-btn" onClick={onClose} aria-label={tr(locale, "Close")}>
            <X className="m31-re-icon" />
          </button>
        </div>
        <div className="m31-re-modal-body m31-re-preview-body">
          <div className="m31-board-body m31-re-content" dangerouslySetInnerHTML={{ __html: html }} />
        </div>
      </div>
    </div>
  )
}
