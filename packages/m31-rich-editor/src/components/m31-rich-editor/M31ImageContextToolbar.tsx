'use client'

import type { Editor } from '@tiptap/react'
import { AlignCenter, AlignLeft, AlignRight, Settings2 } from 'lucide-react'

import type { M31ImageAlign, M31ImageLayout } from './extensions/m31-image-wrapper'

const WIDTH_PRESETS = [25, 50, 75, 100] as const

const LAYOUTS: { id: M31ImageLayout; labelEn: string; labelTh: string }[] = [
  { id: 'break-text', labelEn: 'Break', labelTh: 'แยกบรรทัด' },
  { id: 'wrap-left', labelEn: 'Wrap L', labelTh: 'ข้อความห่อซ้าย' },
  { id: 'wrap-right', labelEn: 'Wrap R', labelTh: 'ข้อความห่อขวา' },
  { id: 'inline', labelEn: 'Inline', labelTh: 'ในบรรทัด' },
]

type Props = {
  editor: Editor
  selectionRevision?: number
  onAdvancedEdit?: () => void
}

export function M31ImageContextToolbar({ editor, selectionRevision = 0, onAdvancedEdit }: Props) {
  void selectionRevision
  if (!editor.isActive('m31ImageWrapper')) return null

  const attrs = editor.getAttributes('m31ImageWrapper')
  const widthPercent = Number(attrs.widthPercent) || 100
  const dataAlign = (attrs.dataAlign as M31ImageAlign) || 'center'
  const dataLayout = (attrs.dataLayout as M31ImageLayout) || 'break-text'

  const patch = (next: Record<string, unknown>) => {
    editor.chain().focus().updateAttributes('m31ImageWrapper', next).run()
  }

  return (
    <div className="m31-re-toolbar m31-re-toolbar--image" role="toolbar" aria-label="Image">
      <span className="m31-re-image-bar-label">Image</span>
      <span className="m31-re-image-bar-label-th">รูปภาพ</span>
      <span className="m31-re-sep" />
      <div className="m31-re-group">
        {WIDTH_PRESETS.map((pct) => (
          <button
            key={pct}
            type="button"
            className={`m31-re-btn m31-re-btn--chip${widthPercent === pct ? ' is-active' : ''}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => patch({ widthPercent: pct, widthPx: null, heightPx: null })}
          >
            {pct}%
          </button>
        ))}
      </div>
      <span className="m31-re-sep" />
      <div className="m31-re-group">
        {LAYOUTS.map((l) => (
          <button
            key={l.id}
            type="button"
            className={`m31-re-btn m31-re-btn--chip${dataLayout === l.id ? ' is-active' : ''}`}
            title={`${l.labelEn} / ${l.labelTh}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => patch({ dataLayout: l.id })}
          >
            <span>{l.labelEn}</span>
            <span className="m31-re-btn-th">{l.labelTh}</span>
          </button>
        ))}
      </div>
      <span className="m31-re-sep" />
      <div className="m31-re-group">
        <button
          type="button"
          className={`m31-re-btn${dataAlign === 'left' ? ' is-active' : ''}`}
          title="Align left"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => patch({ dataAlign: 'left' })}
        >
          <AlignLeft className="m31-re-icon" />
        </button>
        <button
          type="button"
          className={`m31-re-btn${dataAlign === 'center' ? ' is-active' : ''}`}
          title="Align center"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => patch({ dataAlign: 'center' })}
        >
          <AlignCenter className="m31-re-icon" />
        </button>
        <button
          type="button"
          className={`m31-re-btn${dataAlign === 'right' ? ' is-active' : ''}`}
          title="Align right"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => patch({ dataAlign: 'right' })}
        >
          <AlignRight className="m31-re-icon" />
        </button>
      </div>
      {onAdvancedEdit ? (
        <>
          <span className="m31-re-sep" />
          <button
            type="button"
            className="m31-re-btn m31-re-btn--chip"
            onMouseDown={(e) => e.preventDefault()}
            onClick={onAdvancedEdit}
          >
            <Settings2 className="m31-re-icon-sm" />
            More
          </button>
        </>
      ) : null}
    </div>
  )
}
