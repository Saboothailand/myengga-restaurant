import { Extension } from '@tiptap/core'

export type FontSizeOptions = {
  types: string[]
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    m31FontSize: {
      setFontSize: (size: string) => ReturnType
      unsetFontSize: () => ReturnType
    }
  }
}

export const M31FontSize = Extension.create<FontSizeOptions>({
  name: 'm31FontSize',
  addOptions() {
    return { types: ['textStyle'] }
  },
  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          fontSize: {
            default: null,
            parseHTML: (el) => {
              const node = el as HTMLElement
              const fromStyle = node.style.fontSize?.replace(/['"]+/g, '')
              if (fromStyle) return fromStyle
              if (node.classList.contains('m31-copy-fs')) {
                return node.style.fontSize?.replace(/['"]+/g, '') || null
              }
              return null
            },
            renderHTML: (attrs) => {
              if (!attrs.fontSize) return {}
              return {
                class: 'm31-copy-fs',
                style: `font-size: ${attrs.fontSize}`,
              }
            },
          },
        },
      },
    ]
  },
  addCommands() {
    return {
      setFontSize:
        (size) =>
        ({ chain }) =>
          chain().setMark('textStyle', { fontSize: size }).run(),
      unsetFontSize:
        () =>
        ({ chain }) =>
          chain().setMark('textStyle', { fontSize: null }).removeEmptyTextStyle().run(),
    }
  },
})
