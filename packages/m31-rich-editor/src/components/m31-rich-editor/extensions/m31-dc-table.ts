import { Table } from '@tiptap/extension-table'
import TableCell from '@tiptap/extension-table-cell'
import TableHeader from '@tiptap/extension-table-header'
import TableRow from '@tiptap/extension-table-row'
import type { DOMOutputSpec } from '@tiptap/pm/model'

export const M31DcTable = Table.extend({
  parseHTML() {
    return [
      {
        tag: 'table',
        getAttrs: (node: HTMLElement | DOMOutputSpec) => {
          const el = node as HTMLElement
          return el.classList.contains('dc-resizable-table') || el.querySelector('colgroup') ? {} : {}
        },
      },
    ]
  },
}).configure({
  resizable: true,
  HTMLAttributes: { class: 'dc-resizable-table' },
})

export const M31TableRow = TableRow

export const M31TableHeader = TableHeader.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      style: {
        default: null,
        parseHTML: (el) => (el as HTMLElement).getAttribute('style'),
        renderHTML: (attrs) => (attrs.style ? { style: attrs.style } : {}),
      },
    }
  },
})

export const M31TableCell = TableCell.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      style: {
        default: null,
        parseHTML: (el) => (el as HTMLElement).getAttribute('style'),
        renderHTML: (attrs) => (attrs.style ? { style: attrs.style } : {}),
      },
    }
  },
})
