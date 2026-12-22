'use client'

import {richDialogText as tr} from '../dialog-copy'
import type {M31RichEditorLocale} from '../copy'

import { Lock, Unlock, X } from 'lucide-react'
import { useEffect, useState } from 'react'

import type { M31ImageAlign, M31ImageLayout } from '../extensions/m31-image-wrapper'

const WIDTH_PRESETS = [25, 50, 75, 100] as const

const LAYOUTS: { id: M31ImageLayout; label: string }[] = [
  { id: 'break-text', label: 'Break text' },
  { id: 'wrap-left', label: 'Wrap left' },
  { id: 'wrap-right', label: 'Wrap right' },
  { id: 'inline', label: 'Inline' },
]

export function ImageEditDialog({
  locale = 'en',
  open,
  initial,
  onClose,
  onSave,
}: {
  locale?: M31RichEditorLocale
  open: boolean
  initial: {
    src: string
    alt: string
    widthPercent: number
    widthPx: number | null
    heightPx: number | null
    marginPx: number
    dataAlign: M31ImageAlign
    dataLayout: M31ImageLayout
  } | null
  onClose: () => void
  onSave: (attrs: {
    alt: string
    widthPercent: number
    widthPx: number | null
    heightPx: number | null
    marginPx: number
    dataAlign: M31ImageAlign
    dataLayout: M31ImageLayout
  }) => void
}) {
  const [alt, setAlt] = useState('')
  const [widthPercent, setWidthPercent] = useState(100)
  const [widthPx, setWidthPx] = useState<number | ''>('')
  const [heightPx, setHeightPx] = useState<number | ''>('')
  const [aspectLocked, setAspectLocked] = useState(true)
  const [aspectRatio, setAspectRatio] = useState(1)
  const [marginPx, setMarginPx] = useState(10)
  const [dataAlign, setDataAlign] = useState<M31ImageAlign>('center')
  const [dataLayout, setDataLayout] = useState<M31ImageLayout>('break-text')

  useEffect(() => {
    if (!open || !initial) return
    setAlt(initial.alt)
    setWidthPercent(initial.widthPercent)
    setWidthPx(initial.widthPx ?? '')
    setHeightPx(initial.heightPx ?? '')
    setMarginPx(initial.marginPx)
    setDataAlign(initial.dataAlign)
    setDataLayout(initial.dataLayout)
    if (initial.widthPx && initial.heightPx) {
      setAspectRatio(initial.widthPx / initial.heightPx)
    } else {
      setAspectRatio(1)
    }
  }, [open, initial])

  if (!open || !initial) return null

  const onWidthPxChange = (raw: number | '') => {
    setWidthPx(raw)
    if (aspectLocked && typeof raw === 'number' && raw > 0 && aspectRatio > 0) {
      setHeightPx(Math.round(raw / aspectRatio))
    }
  }

  const onHeightPxChange = (raw: number | '') => {
    setHeightPx(raw)
    if (aspectLocked && typeof raw === 'number' && raw > 0 && aspectRatio > 0) {
      setWidthPx(Math.round(raw * aspectRatio))
    }
  }

  return (
    <div className="m31-re-modal-backdrop" onClick={onClose}>
      <div className="m31-re-modal m31-re-modal--wide" onClick={(e) => e.stopPropagation()} role="dialog">
        <div className="m31-re-modal-head">
          <h2>{tr(locale, "Edit image")}</h2>
          <button type="button" className="m31-re-btn" onClick={onClose} aria-label={tr(locale, "Close")}>
            <X className="m31-re-icon" />
          </button>
        </div>
        <div className="m31-re-modal-body m31-re-image-edit">
          <div className="m31-re-image-edit-preview">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={initial.src} alt={alt} />
          </div>
          <label className="m31-re-field">
            <span>{tr(locale, "Alternative description")}</span>
            <input className="m31-re-input" value={alt} onChange={(e) => setAlt(e.target.value)} />
          </label>
          <label className="m31-re-field">
            <span>{tr(locale, "Width (%)")}</span>
            <div className="m31-re-image-quick m31-re-image-quick--dialog">
              {WIDTH_PRESETS.map((pct) => (
                <button
                  key={pct}
                  type="button"
                  className={widthPercent === pct ? 'is-active' : undefined}
                  onClick={() => setWidthPercent(pct)}
                >
                  {pct}%
                </button>
              ))}
            </div>
            <input
              className="m31-re-input"
              type="number"
              min={5}
              max={100}
              value={widthPercent}
              onChange={(e) => setWidthPercent(Math.max(5, Math.min(100, Number(e.target.value) || 100)))}
            />
          </label>
          <div className="m31-re-field">
            <span>{tr(locale, "Width / Height (px)")}</span>
            <div className="m31-re-dim-row">
              <input
                className="m31-re-input"
                type="number"
                min={1}
                placeholder={tr(locale, "Width")}
                value={widthPx}
                onChange={(e) => onWidthPxChange(e.target.value === '' ? '' : Number(e.target.value))}
              />
              <button
                type="button"
                className="m31-re-btn"
                title={tr(locale, aspectLocked ? 'Unlock aspect ratio' : 'Lock aspect ratio')}
                onClick={() => setAspectLocked((v) => !v)}
              >
                {aspectLocked ? <Lock className="m31-re-icon-sm" /> : <Unlock className="m31-re-icon-sm" />}
              </button>
              <input
                className="m31-re-input"
                type="number"
                min={1}
                placeholder={tr(locale, "Height")}
                value={heightPx}
                onChange={(e) => onHeightPxChange(e.target.value === '' ? '' : Number(e.target.value))}
              />
            </div>
          </div>
          <label className="m31-re-field">
            <span>{tr(locale, "Margin (px)")}</span>
            <input
              className="m31-re-input"
              type="number"
              min={0}
              max={120}
              value={marginPx}
              onChange={(e) => setMarginPx(Math.max(0, Math.min(120, Number(e.target.value) || 0)))}
            />
          </label>
          <label className="m31-re-field">
            <span>{tr(locale, "Alignment")}</span>
            <select className="m31-re-input" value={dataAlign} onChange={(e) => setDataAlign(e.target.value as M31ImageAlign)}>
              <option value="left">{tr(locale, "Left")}</option>
              <option value="center">{tr(locale, "Center")}</option>
              <option value="right">{tr(locale, "Right")}</option>
            </select>
          </label>
          <label className="m31-re-field">
            <span>{tr(locale, "Text wrap")}</span>
            <select className="m31-re-input" value={dataLayout} onChange={(e) => setDataLayout(e.target.value as M31ImageLayout)}>
              {LAYOUTS.map((l) => (
                <option key={l.id} value={l.id}>
                  {tr(locale, l.label)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="m31-re-modal-foot">
          <button type="button" className="m31-re-btn m31-re-btn--ghost" onClick={onClose}>
            {tr(locale, "Cancel")}
          </button>
          <button
            type="button"
            className="m31-re-btn m31-re-btn--primary"
            onClick={() =>
              onSave({
                alt: alt.trim(),
                widthPercent,
                widthPx: widthPx === '' ? null : widthPx,
                heightPx: heightPx === '' ? null : heightPx,
                marginPx,
                dataAlign,
                dataLayout,
              })
            }
          >
            {tr(locale, "Save")}
          </button>
        </div>
      </div>
    </div>
  )
}
