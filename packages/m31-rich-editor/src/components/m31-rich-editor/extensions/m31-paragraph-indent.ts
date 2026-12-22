import Paragraph from '@tiptap/extension-paragraph'

const STEP_PX = 40
const MAX_INDENT = 12

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    m31ParagraphIndent: {
      indentParagraph: () => ReturnType
      outdentParagraph: () => ReturnType
    }
  }
}

export const M31Paragraph = Paragraph.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      indent: {
        default: 0,
        parseHTML: (element) => {
          const pl = (element as HTMLElement).style.paddingLeft
          if (!pl) return 0
          const px = parseInt(pl, 10)
          if (!Number.isFinite(px) || px <= 0) return 0
          return Math.min(MAX_INDENT, Math.round(px / STEP_PX))
        },
        renderHTML: (attributes) => {
          const level = Number(attributes.indent) || 0
          if (level <= 0) return {}
          return { style: `padding-left: ${level * STEP_PX}px` }
        },
      },
    }
  },
  addCommands() {
    return {
      indentParagraph:
        () =>
        ({ editor, commands }) => {
          if (editor.isActive('listItem')) {
            return commands.sinkListItem('listItem')
          }
          const cur = Number(editor.getAttributes('paragraph').indent) || 0
          return commands.updateAttributes('paragraph', { indent: Math.min(MAX_INDENT, cur + 1) })
        },
      outdentParagraph:
        () =>
        ({ editor, commands }) => {
          if (editor.isActive('listItem')) {
            return commands.liftListItem('listItem')
          }
          const cur = Number(editor.getAttributes('paragraph').indent) || 0
          return commands.updateAttributes('paragraph', { indent: Math.max(0, cur - 1) })
        },
    }
  },
})
