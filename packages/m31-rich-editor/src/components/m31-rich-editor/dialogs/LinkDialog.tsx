'use client'

import {richDialogText as tr} from '../dialog-copy'
import type {M31RichEditorLocale} from '../copy'

import { X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'

import { isMailtoOrTel, normalizeEditorLinkHref } from '../../../lib/editor-link-href'

export function LinkDialog({
  locale = 'en',
  open,
  initialUrl,
  initialText,
  initialOpenInNew,
  linkPicker,
  internalLinkPicker,
  onClose,
  onSave,
}: {
  locale?: M31RichEditorLocale
  open: boolean
  initialUrl: string
  initialText: string
  initialOpenInNew: boolean
  linkPicker?: (ctx: { onPickHref: (href: string) => void }) => ReactNode
  /** @deprecated Use linkPicker */
  internalLinkPicker?: (ctx: { onPickHref: (href: string) => void }) => ReactNode
  onClose: () => void
  onSave: (url: string, text: string, openInNew: boolean) => void
}) {
  const [url, setUrl] = useState(initialUrl)
  const [text, setText] = useState(initialText)
  const [openInNew, setOpenInNew] = useState(initialOpenInNew)
  const [linkMode, setLinkMode] = useState<'web' | 'mailto' | 'tel'>('web')

  useEffect(() => {
    if (!open) return
    setUrl(initialUrl)
    setText(initialText)
    setOpenInNew(initialOpenInNew)
    if (/^mailto:/i.test(initialUrl)) setLinkMode('mailto')
    else if (/^tel:/i.test(initialUrl)) setLinkMode('tel')
    else setLinkMode('web')
  }, [open, initialUrl, initialText, initialOpenInNew])

  if (!open) return null

  const resolvedLinkPicker = linkPicker ?? internalLinkPicker

  const save = () => {
    let href = url.trim()
    if (linkMode === 'mailto') {
      href = href.startsWith('mailto:') ? href : `mailto:${href.replace(/^mailto:/i, '')}`
    } else if (linkMode === 'tel') {
      href = href.startsWith('tel:') ? href : `tel:${href.replace(/^tel:/i, '')}`
    } else {
      href = normalizeEditorLinkHref(href)
    }
    if (!href) return
    const newTab = isMailtoOrTel(href) ? false : openInNew
    onSave(href, text.trim(), newTab)
  }

  return (
    <div className="m31-re-modal-backdrop" onClick={onClose}>
      <div className="m31-re-modal m31-re-modal--wide" onClick={(e) => e.stopPropagation()} role="dialog" aria-labelledby="m31-link-title">
        <div className="m31-re-modal-head">
          <h2 id="m31-link-title">{tr(locale, "Insert link")}</h2>
          <button type="button" className="m31-re-btn" onClick={onClose} aria-label={tr(locale, "Close")}>
            <X className="m31-re-icon" />
          </button>
        </div>
        <div className="m31-re-modal-body">
          <div className="m31-re-modal-tabs m31-re-modal-tabs--compact">
            <button type="button" className={linkMode === 'web' ? 'is-active' : undefined} onClick={() => setLinkMode('web')}>
              {tr(locale, "Web / internal")}
            </button>
            <button type="button" className={linkMode === 'mailto' ? 'is-active' : undefined} onClick={() => setLinkMode('mailto')}>
              {tr(locale, "Email")}
            </button>
            <button type="button" className={linkMode === 'tel' ? 'is-active' : undefined} onClick={() => setLinkMode('tel')}>
              {tr(locale, "Phone")}
            </button>
          </div>
          <label className="m31-re-field">
            <span>{tr(locale, "Link to")}</span>
            <input
              className="m31-re-input"
              value={url}
              placeholder={
                linkMode === 'mailto' ? 'name@example.com' : linkMode === 'tel' ? '+66…' : 'https:// or /products/handle'
              }
              onChange={(e) => setUrl(e.target.value)}
            />
          </label>
          {linkMode === 'web' && resolvedLinkPicker ? (
            <div className="m31-re-internal-link">{resolvedLinkPicker({ onPickHref: setUrl })}</div>
          ) : null}
          <label className="m31-re-field">
            <span>{tr(locale, "Display text")}</span>
            <input className="m31-re-input" value={text} onChange={(e) => setText(e.target.value)} />
          </label>
          {!isMailtoOrTel(url) && linkMode === 'web' ? (
            <label className="m31-re-check">
              <input type="checkbox" checked={openInNew} onChange={(e) => setOpenInNew(e.target.checked)} />
              {tr(locale, "Open in new window")}
            </label>
          ) : null}
        </div>
        <div className="m31-re-modal-foot">
          <button type="button" className="m31-re-btn m31-re-btn--ghost" onClick={onClose}>
            {tr(locale, "Cancel")}
          </button>
          <button type="button" className="m31-re-btn m31-re-btn--primary" onClick={save}>
            {tr(locale, "Save")}
          </button>
        </div>
      </div>
    </div>
  )
}
