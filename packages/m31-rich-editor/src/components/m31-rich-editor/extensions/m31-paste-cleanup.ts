import { Extension } from '@tiptap/core'
import { Plugin } from '@tiptap/pm/state'

import { cleanPastedHtml } from '../../../lib/paste-allowlist'

export const M31PasteCleanup = Extension.create({
  name: 'm31PasteCleanup',
  addProseMirrorPlugins() {
    return [
      new Plugin({
        props: {
          transformPastedHTML(html) {
            return cleanPastedHtml(html)
          },
        },
      }),
    ]
  },
})
