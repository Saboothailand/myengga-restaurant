'use client'

import {richDialogText as tr} from '../dialog-copy'
import type {M31RichEditorLocale} from '../copy'

import { X } from 'lucide-react'
import { useEffect, useState } from 'react'

import {
  parseVideoEmbedFromHtml,
  resolveVideoEmbedSrc,
  type M31VideoEmbedAttrs,
} from '../../../lib/video-embed'

type Tab = 'general' | 'embed' | 'advanced'

export function MediaDialog({
  locale = 'en',
  open,
  initial,
  onClose,
  onSave,
}: {
  locale?: M31RichEditorLocale
  open: boolean
  initial: M31VideoEmbedAttrs | null
  onClose: () => void
  onSave: (attrs: M31VideoEmbedAttrs) => void
}) {
  const [tab, setTab] = useState<Tab>('general')
  const [source, setSource] = useState('')
  const [embedHtml, setEmbedHtml] = useState('')
  const [title, setTitle] = useState('Embedded video')
  const [width, setWidth] = useState('560')
  const [height, setHeight] = useState('315')
  const [lockAspect, setLockAspect] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setTab('general')
    setError('')
    setSource(initial?.src ?? '')
    setTitle(initial?.title ?? 'Embedded video')
    setWidth(initial?.width ? String(initial.width) : '560')
    setHeight(initial?.height ? String(initial.height) : '315')
    setEmbedHtml('')
  }, [open, initial])

  if (!open) return null

  const applyDims = (nextW: string, nextH: string) => {
    setWidth(nextW)
    setHeight(nextH)
  }

  const onWidthChange = (raw: string) => {
    const w = raw.replace(/\D/g, '')
    if (!lockAspect) {
      setWidth(w)
      return
    }
    const wn = Number(w) || 0
    const hn = Math.round((wn * 9) / 16)
    applyDims(w, hn ? String(hn) : '')
  }

  const onHeightChange = (raw: string) => {
    const h = raw.replace(/\D/g, '')
    if (!lockAspect) {
      setHeight(h)
      return
    }
    const hn = Number(h) || 0
    const wn = Math.round((hn * 16) / 9)
    applyDims(wn ? String(wn) : '', h)
  }

  const saveGeneral = () => {
    const src = resolveVideoEmbedSrc(source)
    if (!src) {
      setError(tr(locale, 'Only YouTube or Vimeo URLs are allowed.'))
      return
    }
    onSave({
      src,
      title: title.trim() || 'Embedded video',
      width: Number(width) || null,
      height: Number(height) || null,
    })
  }

  const saveEmbed = () => {
    const parsed = parseVideoEmbedFromHtml(embedHtml)
    if (!parsed) {
      setError(tr(locale, 'Paste a YouTube or Vimeo iframe embed code.'))
      return
    }
    onSave({
      src: parsed.src,
      title: parsed.title ?? (title.trim() || 'Embedded video'),
      width: parsed.width ?? (Number(width) || null),
      height: parsed.height ?? (Number(height) || null),
    })
  }

  return (
    <div className="m31-re-modal-backdrop" onClick={onClose}>
      <div className="m31-re-modal m31-re-modal--wide" onClick={(e) => e.stopPropagation()} role="dialog">
        <div className="m31-re-modal-head">
          <h2>{tr(locale, initial ? 'Edit media' : 'Insert media')}</h2>
          <button type="button" className="m31-re-btn" onClick={onClose} aria-label={tr(locale, "Close")}>
            <X className="m31-re-icon" />
          </button>
        </div>
        <div className="m31-re-modal-tabs">
          <button type="button" className={tab === 'general' ? 'is-active' : undefined} onClick={() => setTab('general')}>
            {tr(locale, "General")}
          </button>
          <button type="button" className={tab === 'embed' ? 'is-active' : undefined} onClick={() => setTab('embed')}>
            {tr(locale, "Embed")}
          </button>
          <button type="button" className={tab === 'advanced' ? 'is-active' : undefined} onClick={() => setTab('advanced')}>
            {tr(locale, "Advanced")}
          </button>
        </div>
        <div className="m31-re-modal-body">
          {error ? <p className="m31-re-field-error">{error}</p> : null}
          {tab === 'general' ? (
            <>
              <label className="m31-re-field">
                <span>{tr(locale, "Source URL")}</span>
                <input
                  type="url"
                  value={source}
                  placeholder={tr(locale, "https://www.youtube.com/watch?v=… or Vimeo URL")}
                  onChange={(e) => {
                    setError('')
                    setSource(e.target.value)
                  }}
                />
              </label>
              <div className="m31-re-field-row">
                <label className="m31-re-field">
                  <span>{tr(locale, "Width")}</span>
                  <input type="text" inputMode="numeric" value={width} onChange={(e) => onWidthChange(e.target.value)} />
                </label>
                <label className="m31-re-field">
                  <span>{tr(locale, "Height")}</span>
                  <input type="text" inputMode="numeric" value={height} onChange={(e) => onHeightChange(e.target.value)} />
                </label>
              </div>
              <label className="m31-re-check">
                <input type="checkbox" checked={lockAspect} onChange={(e) => setLockAspect(e.target.checked)} />
                {tr(locale, "Lock 16:9 aspect ratio")}
              </label>
            </>
          ) : null}
          {tab === 'embed' ? (
            <label className="m31-re-field">
              <span>{tr(locale, "Embed code")}</span>
              <textarea
                rows={6}
                value={embedHtml}
                placeholder='<iframe src="https://www.youtube.com/embed/…" …></iframe>'
                onChange={(e) => {
                  setError('')
                  setEmbedHtml(e.target.value)
                }}
              />
            </label>
          ) : null}
          {tab === 'advanced' ? (
            <label className="m31-re-field">
              <span>{tr(locale, "Title (accessibility)")}</span>
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} />
            </label>
          ) : null}
        </div>
        <div className="m31-re-modal-foot">
          <button type="button" className="m31-re-btn m31-re-btn--ghost" onClick={onClose}>
            {tr(locale, "Cancel")}
          </button>
          <button
            type="button"
            className="m31-re-btn m31-re-btn--primary"
            onClick={() => {
              setError('')
              if (tab === 'embed') saveEmbed()
              else saveGeneral()
            }}
          >
            {tr(locale, initial ? 'Update' : 'Insert')}
          </button>
        </div>
      </div>
    </div>
  )
}
