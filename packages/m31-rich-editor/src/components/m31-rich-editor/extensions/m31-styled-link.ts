import Link from '@tiptap/extension-link'

/** Preserve inline link styles from legacy TinyMCE HTML on import/export. */
export const M31StyledLink = Link.extend({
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
}).configure({
  openOnClick: false,
  autolink: true,
  linkOnPaste: true,
})
