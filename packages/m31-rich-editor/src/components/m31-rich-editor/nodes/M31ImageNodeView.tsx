'use client'

import { NodeViewWrapper, type NodeViewProps } from '@tiptap/react'
import { useCallback, useEffect, useRef, useState } from 'react'

import { useM31ImageEditRequest } from '../M31ImageEditContext'
import {
  applyImageWrapperStyles,
  type DcImageAlign,
  type DcImageLayout,
} from '../../../lib/image-wrapper-styles'

const SIZE_PRESETS = [25, 50, 75, 100] as const

export function M31ImageNodeView(props: NodeViewProps) {
  const { node, updateAttributes, selected, editor, getPos } = props
  const wrapperRef = useRef<HTMLDivElement>(null)
  const [resizing, setResizing] = useState(false)

  const src = node.attrs.src as string
  const alt = node.attrs.alt as string
  const dataAlign = (node.attrs.dataAlign as DcImageAlign) || 'center'
  const dataLayout = (node.attrs.dataLayout as DcImageLayout) || 'break-text'
  const widthPercent = Number(node.attrs.widthPercent) || 100
  const widthPx = node.attrs.widthPx != null ? Number(node.attrs.widthPx) : null
  const heightPx = node.attrs.heightPx != null ? Number(node.attrs.heightPx) : null
  const marginPx = Number(node.attrs.marginPx) || 10
  const requestEdit = useM31ImageEditRequest()

  const syncWrapperStyles = useCallback(() => {
    const wrapper = wrapperRef.current
    if (!wrapper) return
    applyImageWrapperStyles(wrapper, {
      align: dataAlign,
      layout: dataLayout,
      widthPercent,
      marginPx,
    })
  }, [dataAlign, dataLayout, marginPx, widthPercent])

  useEffect(() => {
    syncWrapperStyles()
  }, [syncWrapperStyles])

  useEffect(() => {
    const img = wrapperRef.current?.querySelector('img')
    if (!img || resizing) return

    const corners = ['nw', 'ne', 'sw', 'se'] as const
    const cleanups: (() => void)[] = []

    corners.forEach((corner) => {
      const handle = document.createElement('span')
      handle.className = `m31-re-img-handle m31-re-img-handle--${corner}`
      handle.contentEditable = 'false'
      wrapperRef.current?.appendChild(handle)

      let startX = 0
      let startWidth = 0

      const onMove = (e: PointerEvent) => {
        e.preventDefault()
        const diff = e.clientX - startX
        let newW = startWidth
        if (corner === 'se' || corner === 'ne') newW = startWidth + diff
        else newW = startWidth - diff
        const containerW =
          wrapperRef.current?.closest('.ProseMirror')?.clientWidth
          || wrapperRef.current?.parentElement?.clientWidth
          || 1
        let pct = (newW / containerW) * 100
        pct = Math.max(5, Math.min(100, pct))
        updateAttributes({ widthPercent: Math.round(pct) })
      }

      const onUp = () => {
        setResizing(false)
        document.removeEventListener('pointermove', onMove)
        document.removeEventListener('pointerup', onUp)
      }

      handle.addEventListener('pointerdown', (e) => {
        e.preventDefault()
        e.stopPropagation()
        setResizing(true)
        startX = e.clientX
        startWidth = img.offsetWidth
        document.addEventListener('pointermove', onMove)
        document.addEventListener('pointerup', onUp)
      })

      cleanups.push(() => handle.remove())
    })

    return () => cleanups.forEach((fn) => fn())
  }, [resizing, updateAttributes, src])

  return (
    <NodeViewWrapper as="div" className="m31-re-image-host">
      <div
        ref={wrapperRef}
        className={`image-wrapper${selected ? ' is-selected' : ''}`}
        style={{ position: 'relative' }}
        data-align={dataAlign}
        data-layout={dataLayout}
        data-margin={String(marginPx)}
        contentEditable={false}
        onClick={(e) => {
          e.preventDefault()
          const pos = typeof getPos === 'function' ? getPos() : null
          if (typeof pos === 'number') {
            editor.chain().focus().setNodeSelection(pos).run()
          }
        }}
        onDoubleClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          requestEdit?.({
            src,
            alt,
            dataAlign,
            dataLayout,
            widthPercent,
            widthPx: Number.isFinite(widthPx as number) ? widthPx : null,
            heightPx: Number.isFinite(heightPx as number) ? heightPx : null,
            marginPx,
            updateAttributes,
          })
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="resizable-image"
          src={src}
          alt={alt}
          data-width-percent={String(widthPercent)}
          draggable={false}
        />
      </div>
      {selected ? (
        <div className="m31-re-image-quick">
          {SIZE_PRESETS.map((pct) => (
            <button
              key={pct}
              type="button"
              className={widthPercent === pct ? 'is-active' : undefined}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => updateAttributes({ widthPercent: pct })}
            >
              {pct}%
            </button>
          ))}
        </div>
      ) : null}
    </NodeViewWrapper>
  )
}
