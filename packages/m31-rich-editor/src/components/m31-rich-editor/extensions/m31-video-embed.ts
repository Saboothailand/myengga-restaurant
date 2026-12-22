import { Node, mergeAttributes } from '@tiptap/core'

import { M31_VIDEO_WRAPPER_CLASS, isAllowedM31VideoEmbedSrc } from '../../../lib/video-embed'

export const M31VideoEmbed = Node.create({
  name: 'm31VideoEmbed',
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return {
      src: { default: null as string | null },
      title: { default: 'Embedded video' },
      width: { default: null as number | null },
      height: { default: null as number | null },
    }
  },

  parseHTML() {
    return [
      {
        tag: `div.${M31_VIDEO_WRAPPER_CLASS}`,
        getAttrs: (dom) => {
          const el = dom as HTMLElement
          const iframe = el.querySelector('iframe')
          const src = iframe?.getAttribute('src') ?? ''
          if (!isAllowedM31VideoEmbedSrc(src)) return false
          const title = iframe?.getAttribute('title') ?? 'Embedded video'
          const w = iframe?.getAttribute('width')
          const h = iframe?.getAttribute('height')
          return {
            src,
            title,
            width: w ? Number.parseInt(w, 10) : null,
            height: h ? Number.parseInt(h, 10) : null,
          }
        },
      },
      {
        tag: 'iframe',
        getAttrs: (dom) => {
          const src = (dom as HTMLElement).getAttribute('src') ?? ''
          if (!isAllowedM31VideoEmbedSrc(src)) return false
          return {
            src,
            title: (dom as HTMLElement).getAttribute('title') ?? 'Embedded video',
            width: null,
            height: null,
          }
        },
      },
    ]
  },

  renderHTML({ HTMLAttributes }) {
    const src = String(HTMLAttributes.src ?? '')
    if (!isAllowedM31VideoEmbedSrc(src)) return ['div', {}]
    const title = String(HTMLAttributes.title ?? 'Embedded video')
    const w = HTMLAttributes.width ? String(HTMLAttributes.width) : '560'
    const h = HTMLAttributes.height ? String(HTMLAttributes.height) : '315'
    return [
      'div',
      mergeAttributes({ class: M31_VIDEO_WRAPPER_CLASS, 'data-m31-video': '1' }),
      [
        'iframe',
        mergeAttributes({
          src,
          title,
          width: w,
          height: h,
          frameborder: '0',
          allow:
            'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share',
          allowfullscreen: 'true',
        }),
      ],
    ]
  },
})
