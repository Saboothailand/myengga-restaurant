import { Extension } from '@tiptap/core'

/** Theme section body (basic preset): Enter inserts a visible line break; Shift+Enter starts a new paragraph. */
export const M31BasicEnterLineBreak = Extension.create({
  name: 'm31BasicEnterLineBreak',
  priority: 1000,
  addKeyboardShortcuts() {
    return {
      Enter: ({ editor }) => editor.commands.setHardBreak(),
      'Shift-Enter': ({ editor }) => editor.commands.splitBlock(),
    }
  },
})
