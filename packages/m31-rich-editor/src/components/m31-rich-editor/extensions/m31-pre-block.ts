import CodeBlock from '@tiptap/extension-code-block'

/** Legacy `<pre>` blocks (plain pre, not only fenced code). */
export const M31PreBlock = CodeBlock.extend({
  parseHTML() {
    return [
      { tag: 'pre', preserveWhitespace: 'full' },
      { tag: 'pre code' },
    ]
  },
})
