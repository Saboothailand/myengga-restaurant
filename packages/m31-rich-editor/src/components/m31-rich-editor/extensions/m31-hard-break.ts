import HardBreak from '@tiptap/extension-hard-break'

/** Shift+Enter — soft line break with board-compatible class. */
export const M31HardBreak = HardBreak.extend({
  renderHTML() {
    return ['br', { class: 'm31-br lh-br' }]
  },
  parseHTML() {
    return [{ tag: 'br' }]
  },
})
