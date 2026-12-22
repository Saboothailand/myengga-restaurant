'use client'

import {richDialogText as tr} from '../dialog-copy'
import type {M31RichEditorLocale} from '../copy'

import { Upload, X } from 'lucide-react'
import { useEffect, useState } from 'react'

type Tab = 'upload' | 'product' | 'url'

export type M31RichEditorProductImage = { url: string; alt?: string }

export function ImageDialog({
  locale = 'en',
  open,
  busy,
  productImages,
  onClose,
  onSaveUrl,
  onPickProductImage,
  onUploadFile,
}: {
  locale?: M31RichEditorLocale
  open: boolean
  busy: boolean
  productImages?: M31RichEditorProductImage[]
  onClose: () => void
  onSaveUrl: (url: string, alt: string) => void
  onPickProductImage: (url: string, alt: string) => void
  onUploadFile: (file: File) => void
}) {
  const showProductTab = Boolean(productImages && productImages.length > 0)
  const [tab, setTab] = useState<Tab>('upload')
  const [url, setUrl] = useState('https://')
  const [alt, setAlt] = useState('')
  const [drag, setDrag] = useState(false)

  useEffect(() => {
    if (!open) return
    setTab('upload')
    setUrl('https://')
    setAlt('')
  }, [open])

  if (!open) return null

  const takeFile = (file: File | undefined) => {
    if (!file || busy) return
    if (!file.type.startsWith('image/')) return
    onUploadFile(file)
  }

  return (
    <div className="m31-re-modal-backdrop" onClick={onClose}>
      <div className="m31-re-modal m31-re-modal--wide" onClick={(e) => e.stopPropagation()} role="dialog">
        <div className="m31-re-modal-head">
          <h2>{tr(locale, "Insert image")}</h2>
          <button type="button" className="m31-re-btn" onClick={onClose} aria-label={tr(locale, "Close")}>
            <X className="m31-re-icon" />
          </button>
        </div>
        <div className="m31-re-modal-tabs">
          <button
            type="button"
            className={tab === 'upload' ? 'is-active' : undefined}
            onClick={() => setTab('upload')}
          >
            {tr(locale, "Upload")}
          </button>
          {showProductTab ? (
            <button
              type="button"
              className={tab === 'product' ? 'is-active' : undefined}
              onClick={() => setTab('product')}
            >
              {tr(locale, "Product images")}
            </button>
          ) : null}
          <button type="button" className={tab === 'url' ? 'is-active' : undefined} onClick={() => setTab('url')}>
            {tr(locale, "URL")}
          </button>
        </div>
        <div className="m31-re-modal-body">
          {tab === 'url' ? (
            <>
              <label className="m31-re-field">
                <span>{tr(locale, "Source")}</span>
                <input className="m31-re-input" value={url} onChange={(e) => setUrl(e.target.value)} />
              </label>
              <label className="m31-re-field">
                <span>{tr(locale, "Alternative description")}</span>
                <input className="m31-re-input" value={alt} onChange={(e) => setAlt(e.target.value)} />
              </label>
            </>
          ) : null}
          {tab === 'upload' ? (
            <div
              className={`m31-re-dropzone${drag ? ' is-drag' : ''}`}
              onDragOver={(e) => {
                e.preventDefault()
                setDrag(true)
              }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => {
                e.preventDefault()
                setDrag(false)
                takeFile(e.dataTransfer.files?.[0])
              }}
            >
              <Upload className="m31-re-icon" aria-hidden />
              <p>{tr(locale, busy ? 'Uploading…' : 'Drag & drop image here or choose a file')}</p>
              <label className="m31-re-btn m31-re-btn--primary">
                {tr(locale, "Choose file")}
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  disabled={busy}
                  onChange={(e) => takeFile(e.target.files?.[0])}
                />
              </label>
            </div>
          ) : null}
          {tab === 'product' && showProductTab ? (
            <div className="m31-re-product-images">
              {productImages!.map((img) => (
                <button
                  key={img.url}
                  type="button"
                  className="m31-re-product-image-btn"
                  title={img.alt || tr(locale, 'Product image')}
                  onClick={() => onPickProductImage(img.url, img.alt || '')}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.url} alt={img.alt || ''} />
                </button>
              ))}
            </div>
          ) : null}
        </div>
        <div className="m31-re-modal-foot">
          <button type="button" className="m31-re-btn m31-re-btn--ghost" onClick={onClose}>
            {tr(locale, "Cancel")}
          </button>
          {tab === 'url' ? (
            <button
              type="button"
              className="m31-re-btn m31-re-btn--primary"
              disabled={busy}
              onClick={() => onSaveUrl(url.trim(), alt.trim())}
            >
              {tr(locale, "Save")}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  )
}
