import { Node, mergeAttributes } from '@tiptap/core'
import { ReactNodeViewRenderer } from '@tiptap/react'

import { M31ImageNodeView } from '../nodes/M31ImageNodeView'

export type M31ImageAlign = 'left' | 'center' | 'right'
export type M31ImageLayout =
  | 'inline'
  | 'wrap-left'
  | 'wrap-right'
  | 'break-text'
  | 'behind'
  | 'infront'

export const M31ImageWrapper = Node.create({
  name: 'm31ImageWrapper',
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return {
      src: { default: null },
      alt: { default: '' },
      dataAlign: {
        default: 'center' as M31ImageAlign,
        parseHTML: (el) => (el as HTMLElement).getAttribute('data-align') || 'center',
        renderHTML: (attrs) => ({ 'data-align': attrs.dataAlign }),
      },
      dataLayout: {
        default: 'break-text' as M31ImageLayout,
        parseHTML: (el) => (el as HTMLElement).getAttribute('data-layout') || 'break-text',
        renderHTML: (attrs) => ({ 'data-layout': attrs.dataLayout }),
      },
      widthPercent: {
        default: 100,
        parseHTML: (el) => {
          const img = (el as HTMLElement).querySelector('img')
          const raw = img?.getAttribute('data-width-percent')
          const n = raw ? Number(raw) : 100
          return Number.isFinite(n) ? n : 100
        },
      },
      marginPx: {
        default: 10,
        parseHTML: (el) => {
          const raw = (el as HTMLElement).getAttribute('data-margin')
          const n = raw ? Number(raw) : 10
          return Number.isFinite(n) ? n : 10
        },
        renderHTML: (attrs) => ({ 'data-margin': String(attrs.marginPx ?? 10) }),
      },
      widthPx: {
        default: null as number | null,
        parseHTML: (el) => {
          const img = (el as HTMLElement).querySelector('img')
          const w = img?.style.width || img?.getAttribute('width')
          const n = w ? parseInt(String(w), 10) : NaN
          return Number.isFinite(n) ? n : null
        },
      },
      heightPx: {
        default: null as number | null,
        parseHTML: (el) => {
          const img = (el as HTMLElement).querySelector('img')
          const h = img?.style.height || img?.getAttribute('height')
          const n = h ? parseInt(String(h), 10) : NaN
          return Number.isFinite(n) ? n : null
        },
      },
    }
  },

  parseHTML() {
    return [
      {
        tag: 'div.image-wrapper',
        getAttrs: (dom) => {
          const el = dom as HTMLElement
          const img = el.querySelector('img')
          if (!img) return false
          return {
            src: img.getAttribute('src'),
            alt: img.getAttribute('alt') ?? '',
            dataAlign: el.getAttribute('data-align') ?? 'center',
            dataLayout: el.getAttribute('data-layout') ?? 'break-text',
            widthPercent: img.getAttribute('data-width-percent') ?? '100',
            marginPx: el.getAttribute('data-margin') ?? '10',
          }
        },
      },
    ]
  },

  renderHTML({ HTMLAttributes }) {
    const pct = HTMLAttributes.widthPercent ?? 100
    const marginPx = HTMLAttributes.marginPx ?? 10
    const widthPx = HTMLAttributes.widthPx as number | null
    const heightPx = HTMLAttributes.heightPx as number | null
    const { src, alt, dataAlign, dataLayout, widthPercent: _w, marginPx: _m, widthPx: _wp, heightPx: _hp, ...rest } =
      HTMLAttributes
    const imgStyle =
      widthPx && heightPx
        ? `width:${widthPx}px;height:${heightPx}px`
        : widthPx
          ? `width:${widthPx}px`
          : undefined
    return [
      'div',
      mergeAttributes(rest, {
        class: 'image-wrapper',
        'data-align': dataAlign,
        'data-layout': dataLayout,
        'data-margin': String(marginPx),
        'data-width-percent': String(Math.round(Number(pct) || 100)),
        contenteditable: 'false',
      }),
      [
        'img',
        {
          class: 'resizable-image',
          src,
          alt: alt || undefined,
          'data-width-percent': String(pct),
          style: imgStyle,
          draggable: 'false',
        },
      ],
    ]
  },

  addNodeView() {
    return ReactNodeViewRenderer(M31ImageNodeView)
  },
})
