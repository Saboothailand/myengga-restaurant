'use client'

import './m31-rich-editor.css'
import '../../styles/m31-board-body.css'

import { EditorContent, useEditor } from '@tiptap/react'
import { AlertTriangle } from 'lucide-react'
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'

import { buildM31RichEditorExtensions, type M31RichEditorPreset } from './build-extensions'
import { m31RichEditorCopy, type M31RichEditorLocale } from './copy'
import { BodyPreviewDialog } from './dialogs/BodyPreviewDialog'
import { ImageEditDialog } from './dialogs/ImageEditDialog'
import {
  ImageDialog,
  type M31RichEditorProductImage,
} from './dialogs/ImageDialog'
import { LinkDialog } from './dialogs/LinkDialog'
import { MediaDialog } from './dialogs/MediaDialog'
import type { M31ImageEditPayload } from './M31ImageEditContext'
import { M31ImageEditProvider } from './M31ImageEditContext'
import { M31RichToolbar } from './M31RichToolbar'
import { analyzeM31RichEditorHtmlCompat } from '../../lib/html-editor-compat'
import { normalizeM31RichEditorHtml } from '../../lib/normalize-editor-html'
import type { M31VideoEmbedAttrs } from '../../lib/video-embed'

export type M31RichEditorHandle = {
  getHTML: () => string
  setContent: (html: string) => void
  flush: () => string
  hasPendingUploads: () => boolean
}

export type M31RichEditorProps = {
  value: string
  onChange: (html: string) => void
  placeholder?: string
  minHeight?: number
  locale?: M31RichEditorLocale
  imageUpload?: (file: File) => Promise<string>
  contentKey?: string
  /** Enables media embed, HTML source, preview, fullscreen, and compat guard. */
  enableHtmlSource?: boolean
  /** Allowed heading levels in the paragraph dropdown (existing out-of-range headings stay as-is). */
  headingLevels?: readonly (1 | 2 | 3 | 4 | 5 | 6)[]
  /** When set (e.g. product edit), shows Product images tab in insert dialog. */
  productImages?: M31RichEditorProductImage[]
  /** Optional internal link picker (wired in commerce Stage 4). */
  linkPicker?: (ctx: { onPickHref: (href: string) => void }) => ReactNode
  /** @deprecated Use linkPicker */
  internalLinkPicker?: (ctx: { onPickHref: (href: string) => void }) => ReactNode
  /** `basic`: paragraph, bold, italic, underline, link, lists only. */
  preset?: M31RichEditorPreset
}

export type { M31RichEditorProductImage }

const M31RichEditor = forwardRef<M31RichEditorHandle, M31RichEditorProps>(function M31RichEditor(
  props,
  ref,
) {
  const {
    value,
    onChange,
    placeholder = 'Enter content…',
    minHeight = 280,
    locale = 'en',
    imageUpload,
    contentKey,
    productImages,
    linkPicker,
    internalLinkPicker,
    enableHtmlSource = false,
    headingLevels,
    preset = 'full',
  } = props

  const resolvedLinkPicker = linkPicker ?? internalLinkPicker
  const stage3 = enableHtmlSource && preset === 'full'

  const copy = m31RichEditorCopy(locale)
  const lastEmittedRef = useRef(value)
  const pendingUploadsRef = useRef(0)
  const contentKeyRef = useRef(contentKey)
  const [tick, setTick] = useState(0)
  const [editorHeight, setEditorHeight] = useState(minHeight)
  const [narrow, setNarrow] = useState(false)
  const [linkOpen, setLinkOpen] = useState(false)
  const [imageOpen, setImageOpen] = useState(false)
  const [imageBusy, setImageBusy] = useState(false)
  const [linkDraft, setLinkDraft] = useState({ url: '', text: '', openInNew: false })
  const [imageEdit, setImageEdit] = useState<M31ImageEditPayload | null>(null)
  const imageEditUpdaterRef = useRef<((attrs: Record<string, unknown>) => void) | null>(null)
  const [mediaOpen, setMediaOpen] = useState(false)
  const [mediaInitial, setMediaInitial] = useState<M31VideoEmbedAttrs | null>(null)
  const [htmlSourceMode, setHtmlSourceMode] = useState(false)
  const [htmlSourceDraft, setHtmlSourceDraft] = useState('')
  const [previewOpen, setPreviewOpen] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const [compatForcedEdit, setCompatForcedEdit] = useState(false)
  const [missingAltCount, setMissingAltCount] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const htmlSourceRef = useRef<HTMLTextAreaElement>(null)

  const compat = useMemo(() => analyzeM31RichEditorHtmlCompat(value), [value])
  const showCompatGate = stage3 && compat.needsCompatPreview && !compatForcedEdit

  const editor = useEditor({
    extensions: buildM31RichEditorExtensions({ placeholder, headingLevels, preset }),
    content: value || '<p></p>',
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: 'm31-re-content m31-board-body',
        spellcheck: 'true',
      },
    },
    onUpdate: ({ editor: ed }) => {
      const html = normalizeM31RichEditorHtml(ed.getHTML())
      const changed = html !== normalizeM31RichEditorHtml(lastEmittedRef.current || '<p></p>')
      lastEmittedRef.current = html
      if (changed) onChange(html)
    },
  })

  const insertImageUrl = useCallback(
    (url: string, alt: string) => {
      if (!editor) return
      editor
        .chain()
        .focus()
        .insertContent({
          type: 'm31ImageWrapper',
          attrs: { src: url, alt, widthPercent: 100 },
        })
        .run()
      setImageOpen(false)
    },
    [editor],
  )

  const uploadAndInsert = useCallback(
    async (file: File) => {
      if (!imageUpload || !editor) return
      pendingUploadsRef.current += 1
      setImageBusy(true)
      try {
        const url = await imageUpload(file)
        insertImageUrl(url, file.name)
      } catch {
        window.alert(copy.uploadFailed)
      } finally {
        pendingUploadsRef.current = Math.max(0, pendingUploadsRef.current - 1)
        setImageBusy(false)
      }
    },
    [copy.uploadFailed, editor, imageUpload, insertImageUrl],
  )

  useEffect(() => {
    if (!editor || !imageUpload) return
    const dom = editor.view.dom
    const onDrop = (event: DragEvent) => {
      const file = event.dataTransfer?.files?.[0]
      if (!file?.type.startsWith('image/')) return
      event.preventDefault()
      void uploadAndInsert(file)
    }
    const onPaste = (event: ClipboardEvent) => {
      const items = event.clipboardData?.items
      if (!items) return
      for (let i = 0; i < items.length; i++) {
        const item = items[i]
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile()
          if (file) {
            event.preventDefault()
            void uploadAndInsert(file)
            return
          }
        }
      }
    }
    dom.addEventListener('drop', onDrop)
    dom.addEventListener('paste', onPaste)
    return () => {
      dom.removeEventListener('drop', onDrop)
      dom.removeEventListener('paste', onPaste)
    }
  }, [editor, imageUpload, uploadAndInsert])

  const refreshMissingAlt = useCallback(() => {
    if (!editor) {
      setMissingAltCount(0)
      return
    }
    let n = 0
    editor.state.doc.descendants((node) => {
      if (node.type.name === 'm31ImageWrapper' && !String(node.attrs.alt ?? '').trim()) n += 1
    })
    setMissingAltCount(n)
  }, [editor])

  useEffect(() => {
    if (!editor) return
    const bump = () => {
      setTick((t) => t + 1)
      refreshMissingAlt()
    }
    editor.on('transaction', bump)
    editor.on('selectionUpdate', bump)
    refreshMissingAlt()
    return () => {
      editor.off('transaction', bump)
      editor.off('selectionUpdate', bump)
    }
  }, [editor, refreshMissingAlt])

  useEffect(() => {
    if (!editor) return
    if (contentKey !== undefined && contentKeyRef.current !== contentKey) {
      contentKeyRef.current = contentKey
      setCompatForcedEdit(false)
      setHtmlSourceMode(false)
      editor.commands.setContent(value || '<p></p>', { emitUpdate: false })
      lastEmittedRef.current = value
      return
    }
    if (value === lastEmittedRef.current) return
    const current = editor.getHTML()
    if (value === current) {
      lastEmittedRef.current = value
      return
    }
    editor.commands.setContent(value || '<p></p>', { emitUpdate: false })
    lastEmittedRef.current = value
  }, [contentKey, editor, value])

  useEffect(() => {
    if (!fullscreen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [fullscreen])

  useEffect(() => {
    const el = rootRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(([entry]) => {
      setNarrow(entry.contentRect.width < 720)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useImperativeHandle(
    ref,
    () => ({
      getHTML: () => normalizeM31RichEditorHtml(editor?.getHTML() ?? value),
      setContent: (html: string) => {
        editor?.commands.setContent(html || '<p></p>', { emitUpdate: false })
        lastEmittedRef.current = html
      },
      flush: () => {
        const html = normalizeM31RichEditorHtml(editor?.getHTML() ?? value)
        const changed = html !== normalizeM31RichEditorHtml(lastEmittedRef.current || '<p></p>')
        lastEmittedRef.current = html
        if (changed) onChange(html)
        return html
      },
      hasPendingUploads: () => pendingUploadsRef.current > 0,
    }),
    [editor, onChange, value],
  )

  const openLink = () => {
    if (!editor) return
    const linkAttrs = editor.getAttributes('link')
    const href = (linkAttrs.href as string | undefined) ?? ''
    const target = linkAttrs.target as string | undefined
    const selectedText = editor.state.doc.textBetween(editor.state.selection.from, editor.state.selection.to, ' ')
    setLinkDraft({
      url: href || 'https://',
      text: selectedText,
      openInNew: target === '_blank',
    })
    setLinkOpen(true)
  }

  const insertOrUpdateVideo = useCallback(
    (attrs: M31VideoEmbedAttrs) => {
      if (!editor) return
      const payload = {
        type: 'm31VideoEmbed',
        attrs: {
          src: attrs.src,
          title: attrs.title ?? 'Embedded video',
          width: attrs.width ?? null,
          height: attrs.height ?? null,
        },
      }
      if (editor.isActive('m31VideoEmbed')) {
        editor.chain().focus().updateAttributes('m31VideoEmbed', payload.attrs).run()
      } else {
        editor.chain().focus().insertContent(payload).run()
      }
      setMediaOpen(false)
      setMediaInitial(null)
    },
    [editor],
  )

  const openMediaDialog = useCallback(() => {
    if (!editor) return
    if (editor.isActive('m31VideoEmbed')) {
      const a = editor.getAttributes('m31VideoEmbed')
      setMediaInitial({
        src: String(a.src ?? ''),
        title: String(a.title ?? 'Embedded video'),
        width: a.width ? Number(a.width) : null,
        height: a.height ? Number(a.height) : null,
      })
    } else {
      setMediaInitial(null)
    }
    setMediaOpen(true)
  }, [editor])

  const openSelectedImageEdit = useCallback(() => {
    if (!editor) return
    if (!editor.isActive('m31ImageWrapper')) return
    const foundAttrs = { ...editor.getAttributes('m31ImageWrapper') }
    imageEditUpdaterRef.current = (next) => editor.commands.updateAttributes('m31ImageWrapper', next)
    setImageEdit({
      src: String(foundAttrs.src ?? ''),
      alt: String(foundAttrs.alt ?? ''),
      dataAlign: (foundAttrs.dataAlign as M31ImageEditPayload['dataAlign']) ?? 'center',
      dataLayout: (foundAttrs.dataLayout as M31ImageEditPayload['dataLayout']) ?? 'break-text',
      widthPercent: Number(foundAttrs.widthPercent ?? 100),
      widthPx: foundAttrs.widthPx ? Number(foundAttrs.widthPx) : null,
      heightPx: foundAttrs.heightPx ? Number(foundAttrs.heightPx) : null,
      marginPx: Number(foundAttrs.marginPx ?? 10),
      updateAttributes: (attrs) => editor.commands.updateAttributes('m31ImageWrapper', attrs),
    })
  }, [editor])

  const openFirstImageMissingAlt = useCallback(() => {
    if (!editor) return
    const hit: { pos: number | null; attrs: Record<string, unknown> | null } = {
      pos: null,
      attrs: null,
    }
    editor.state.doc.descendants((node, pos) => {
      if (hit.pos != null) return false
      if (node.type.name === 'm31ImageWrapper' && !String(node.attrs.alt ?? '').trim()) {
        hit.pos = pos
        hit.attrs = { ...node.attrs }
        return false
      }
      return true
    })
    const foundPos = hit.pos
    const foundAttrs = hit.attrs
    if (foundPos == null || !foundAttrs) return
    editor.chain().focus().setNodeSelection(foundPos).run()
    imageEditUpdaterRef.current = (next) => editor.commands.updateAttributes('m31ImageWrapper', next)
    setImageEdit({
      src: String(foundAttrs.src ?? ''),
      alt: String(foundAttrs.alt ?? ''),
      dataAlign: (foundAttrs.dataAlign as M31ImageEditPayload['dataAlign']) ?? 'center',
      dataLayout: (foundAttrs.dataLayout as M31ImageEditPayload['dataLayout']) ?? 'break-text',
      widthPercent: Number(foundAttrs.widthPercent ?? 100),
      widthPx: foundAttrs.widthPx ? Number(foundAttrs.widthPx) : null,
      heightPx: foundAttrs.heightPx ? Number(foundAttrs.heightPx) : null,
      marginPx: Number(foundAttrs.marginPx ?? 10),
      updateAttributes: (attrs) => editor.commands.updateAttributes('m31ImageWrapper', attrs),
    })
  }, [editor])

  const toggleHtmlSource = useCallback(() => {
    if (!editor) return
    if (!htmlSourceMode) {
      setHtmlSourceDraft(normalizeM31RichEditorHtml(editor.getHTML()))
      setHtmlSourceMode(true)
      requestAnimationFrame(() => htmlSourceRef.current?.focus())
      return
    }
    const html = normalizeM31RichEditorHtml(htmlSourceDraft)
    const changed = html !== normalizeM31RichEditorHtml(lastEmittedRef.current || '<p></p>')
    editor.commands.setContent(html || '<p></p>', { emitUpdate: false })
    lastEmittedRef.current = html
    if (changed) onChange(html)
    setHtmlSourceMode(false)
  }, [editor, htmlSourceDraft, htmlSourceMode, onChange])

  const applyHtmlSourceDraft = useCallback(() => {
    if (!editor) return
    const html = normalizeM31RichEditorHtml(htmlSourceDraft)
    const changed = html !== normalizeM31RichEditorHtml(lastEmittedRef.current || '<p></p>')
    editor.commands.setContent(html || '<p></p>', { emitUpdate: false })
    lastEmittedRef.current = html
    if (changed) onChange(html)
    setHtmlSourceMode(false)
  }, [editor, htmlSourceDraft, onChange])

  const saveLink = (url: string, text: string, openInNew: boolean) => {
    if (!editor || !url) {
      setLinkOpen(false)
      return
    }
    const linkMark = openInNew
      ? { href: url, target: '_blank', rel: 'noopener noreferrer' }
      : { href: url }
    if (text && editor.state.selection.empty) {
      editor
        .chain()
        .focus()
        .insertContent({
          type: 'text',
          text,
          marks: [{ type: 'link', attrs: linkMark }],
        })
        .run()
    } else {
      editor.chain().focus().extendMarkRange('link').setLink(linkMark).run()
    }
    setLinkOpen(false)
  }

  const onImageEditRequest = useCallback((payload: M31ImageEditPayload) => {
    imageEditUpdaterRef.current = payload.updateAttributes
    setImageEdit(payload)
  }, [])

  const selectionPath = () => {
    if (!editor) return 'p'
    const { $from } = editor.state.selection
    const names: string[] = []
    for (let d = $from.depth; d > 0; d--) {
      const key = $from.node(d).type.name
      const labels: Record<string, string[]> = { paragraph: ['Paragraph','문단','ย่อหน้า'], heading: ['Heading','제목','หัวเรื่อง'], bulletList: ['Bullet list','글머리 목록','รายการหัวข้อ'], orderedList: ['Numbered list','번호 목록','รายการลำดับ'], listItem: ['List item','목록 항목','รายการ'], blockquote: ['Quote','인용문','คำอ้างอิง'], table: ['Table','표','ตาราง'], tableRow: ['Row','행','แถว'], tableCell: ['Cell','셀','เซลล์'], tableHeader: ['Header cell','제목 셀','เซลล์หัวตาราง'], m31ImageWrapper: ['Image','이미지','รูปภาพ'] }
      names.unshift(labels[key]?.[locale === 'ko' ? 1 : locale === 'th' ? 2 : 0] || ({ko:'내용',th:'เนื้อหา',en:'Content'}[locale] || 'Content'))
    }
    return names.join(' › ') || 'p'
  }

  const wordCount = editor?.storage.characterCount?.words?.() ?? 0

  if (!editor) return null

  if (showCompatGate) {
    const issueLabel = (id: string) => {
      const row = compat.issues.find((i) => i.id === id)
      return locale === 'th' ? row?.labelTh : row?.labelEn
    }
    return (
      <div ref={rootRef} className="m31-rich-editor m31-rich-editor--compat">
        <div className="m31-re-compat-banner">
          <h3>{copy.compatPreviewTitle}</h3>
          <p>{copy.compatPreviewHint}</p>
          <p className="m31-re-compat-sub">{copy.compatMayLose}</p>
          <ul>
            {compat.issues.map((i) => (
              <li key={i.id}>{issueLabel(i.id)}</li>
            ))}
          </ul>
          <div className="m31-board-body m31-re-compat-preview" dangerouslySetInnerHTML={{ __html: value }} />
          <button type="button" className="m31-re-btn m31-re-btn--primary" onClick={() => setCompatForcedEdit(true)}>
            {copy.editAnyway}
          </button>
        </div>
      </div>
    )
  }

  const shellClass = [
    'm31-rich-editor-shell',
    fullscreen ? 'm31-rich-editor--fullscreen' : '',
    htmlSourceMode ? 'm31-rich-editor--html-source' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div ref={rootRef} className={shellClass}>
      <M31RichToolbar
        editor={editor}
        locale={locale}
        overflowMode={narrow}
        selectionRevision={tick}
        onLink={openLink}
        onImage={() => setImageOpen(true)}
        onMedia={stage3 ? openMediaDialog : undefined}
        showMedia={stage3}
        showStage3Tools={stage3}
        htmlSourceMode={htmlSourceMode}
        onHtmlSource={toggleHtmlSource}
        onPreview={() => setPreviewOpen(true)}
        onFullscreen={() => setFullscreen((v) => !v)}
        onImageAdvancedEdit={openSelectedImageEdit}
        headingLevels={headingLevels}
        preset={preset}
      />
      <div
        className="m31-rich-editor"
        style={{ '--m31-re-min-h': `${editorHeight}px` } as React.CSSProperties}
      >
      <M31ImageEditProvider onEdit={onImageEditRequest}>
        <div className="m31-re-body-wrap">
          {htmlSourceMode ? (
            <div className="m31-re-html-source">
              <textarea
                ref={htmlSourceRef}
                value={htmlSourceDraft}
                onChange={(e) => setHtmlSourceDraft(e.target.value)}
                spellCheck={false}
              />
              <div className="m31-re-html-source-actions">
                <button type="button" className="m31-re-btn m31-re-btn--primary" onClick={applyHtmlSourceDraft}>
                  {copy.applyHtml}
                </button>
                <button type="button" className="m31-re-btn" onClick={toggleHtmlSource}>
                  {copy.exitHtml}
                </button>
              </div>
            </div>
          ) : (
            <EditorContent editor={editor} />
          )}
        </div>
      </M31ImageEditProvider>
      <div className="m31-re-status">
        <span className="m31-re-path">{selectionPath()}</span>
        {missingAltCount > 0 ? (
          <button
            type="button"
            className="m31-re-alt-warn"
            title={copy.missingAltTitle}
            onClick={openFirstImageMissingAlt}
          >
            <AlertTriangle className="m31-re-icon" aria-hidden />
            {missingAltCount} {copy.missingAlt}
          </button>
        ) : null}
        <span className="m31-re-words">
          {wordCount} {copy.words}
        </span>
        <button
          type="button"
          className="m31-re-resize"
          aria-label={copy.resizeEditor}
          onMouseDown={(e) => {
            e.preventDefault()
            const startY = e.clientY
            const startH = editorHeight
            const onMove = (ev: MouseEvent) => {
              setEditorHeight(Math.max(minHeight, startH + (ev.clientY - startY)))
            }
            const onUp = () => {
              document.removeEventListener('mousemove', onMove)
              document.removeEventListener('mouseup', onUp)
            }
            document.addEventListener('mousemove', onMove)
            document.addEventListener('mouseup', onUp)
          }}
        />
      </div>
      <LinkDialog
        locale={locale}
        open={linkOpen}
        initialUrl={linkDraft.url}
        initialText={linkDraft.text}
        initialOpenInNew={linkDraft.openInNew}
        linkPicker={resolvedLinkPicker}
        onClose={() => setLinkOpen(false)}
        onSave={saveLink}
      />
      <ImageDialog
        locale={locale}
        open={imageOpen}
        busy={imageBusy}
        productImages={productImages}
        onClose={() => setImageOpen(false)}
        onSaveUrl={(url, alt) => {
          const u = url.trim()
          if (!/^https?:\/\//i.test(u) && !/^\//.test(u)) return
          insertImageUrl(u, alt)
        }}
        onPickProductImage={(url, alt) => insertImageUrl(url, alt)}
        onUploadFile={(file) => void uploadAndInsert(file)}
      />
      <MediaDialog
        locale={locale}
        open={mediaOpen}
        initial={mediaInitial}
        onClose={() => {
          setMediaOpen(false)
          setMediaInitial(null)
        }}
        onSave={insertOrUpdateVideo}
      />
      <BodyPreviewDialog
        locale={locale}
        open={previewOpen}
        html={normalizeM31RichEditorHtml(editor.getHTML())}
        onClose={() => setPreviewOpen(false)}
      />
      <ImageEditDialog
        locale={locale}
        open={Boolean(imageEdit)}
        initial={
          imageEdit
            ? {
                src: imageEdit.src,
                alt: imageEdit.alt,
                widthPercent: imageEdit.widthPercent,
                widthPx: imageEdit.widthPx,
                heightPx: imageEdit.heightPx,
                marginPx: imageEdit.marginPx,
                dataAlign: imageEdit.dataAlign,
                dataLayout: imageEdit.dataLayout,
              }
            : null
        }
        onClose={() => {
          setImageEdit(null)
          imageEditUpdaterRef.current = null
        }}
        onSave={(attrs) => {
          imageEditUpdaterRef.current?.(attrs)
          setImageEdit(null)
          imageEditUpdaterRef.current = null
        }}
      />
      </div>
    </div>
  )
})

export default M31RichEditor
