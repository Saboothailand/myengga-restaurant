/** Tags and attributes allowed when cleaning pasted HTML (Word / Google Docs / web). */

export const M31_PASTE_ALLOWED_TAGS = new Set([
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'strike',
  'span',
  'a',
  'ul',
  'ol',
  'li',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'blockquote',
  'table',
  'thead',
  'tbody',
  'tr',
  'td',
  'th',
  'colgroup',
  'col',
  'pre',
  'code',
  'img',
  'div',
])

const ALLOWED_ATTRS: Record<string, Set<string>> = {
  a: new Set(['href', 'target', 'rel', 'title']),
  span: new Set(['class', 'style']),
  p: new Set(['style', 'class']),
  td: new Set(['colspan', 'rowspan', 'style', 'class']),
  th: new Set(['colspan', 'rowspan', 'style', 'class']),
  table: new Set(['class', 'style']),
  col: new Set(['style', 'width']),
  img: new Set(['src', 'alt', 'width', 'height', 'style']),
  div: new Set(['class', 'data-align', 'data-layout', 'data-margin']),
}

const STYLE_ALLOW = /^(color|background-color|text-align|font-size|font-family|font-weight|font-style|text-decoration|padding-left|width|height|max-width|vertical-align|border|border-collapse|margin|padding)(-[\w-]+)?\s*:/i

function stripMsoClasses(className: string): string {
  return className
    .split(/\s+/)
    .filter((c) => c && !/^Mso/i.test(c) && !/^WordSection/i.test(c))
    .join(' ')
}

function cleanStyle(style: string): string {
  const parts = style
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean)
  const kept: string[] = []
  for (const part of parts) {
    if (STYLE_ALLOW.test(part)) kept.push(part)
  }
  return kept.join('; ')
}

function unwrapElement(el: Element) {
  const parent = el.parentNode
  if (!parent) return
  while (el.firstChild) parent.insertBefore(el.firstChild, el)
  parent.removeChild(el)
}

export function cleanPastedHtml(rawHtml: string): string {
  if (!rawHtml?.trim()) return ''
  const doc = new DOMParser().parseFromString(rawHtml, 'text/html')
  const walk = (node: Node) => {
    const children = Array.from(node.childNodes)
    for (const child of children) {
      if (child.nodeType === Node.COMMENT_NODE) {
        child.parentNode?.removeChild(child)
        continue
      }
      if (child.nodeType !== Node.ELEMENT_NODE) continue
      const el = child as HTMLElement
      const tag = el.tagName.toLowerCase()

      if (tag === 'script' || tag === 'style' || tag === 'meta' || tag === 'link' || tag === 'o:p') {
        el.remove()
        continue
      }

      if (tag === 'br' && el.classList.contains('Apple-interchange-newline')) {
        el.removeAttribute('class')
      }

      if (!M31_PASTE_ALLOWED_TAGS.has(tag)) {
        if (tag === 'font') {
          const span = doc.createElement('span')
          if (el.getAttribute('color')) span.style.color = el.getAttribute('color') || ''
          if (el.getAttribute('face')) span.style.fontFamily = el.getAttribute('face') || ''
          if (el.getAttribute('size')) {
            const sizeMap: Record<string, string> = {
              '1': '10px',
              '2': '13px',
              '3': '16px',
              '4': '18px',
              '5': '24px',
              '6': '32px',
              '7': '48px',
            }
            span.style.fontSize = sizeMap[el.getAttribute('size') || ''] || '16px'
          }
          while (el.firstChild) span.appendChild(el.firstChild)
          el.replaceWith(span)
          walk(span)
          continue
        }
        unwrapElement(el)
        walk(node)
        continue
      }

      const allowed = ALLOWED_ATTRS[tag]
      for (const attr of Array.from(el.attributes)) {
        const name = attr.name.toLowerCase()
        if (name.startsWith('on') || name === 'id') {
          el.removeAttribute(attr.name)
          continue
        }
        if (name === 'class') {
          const cleaned = stripMsoClasses(el.getAttribute('class') || '')
          if (cleaned) el.setAttribute('class', cleaned)
          else el.removeAttribute('class')
          continue
        }
        if (name === 'style') {
          const cleaned = cleanStyle(el.getAttribute('style') || '')
          if (cleaned) el.setAttribute('style', cleaned)
          else el.removeAttribute('style')
          continue
        }
        if (!allowed?.has(name)) el.removeAttribute(attr.name)
      }

      if (tag === 'table' && !el.classList.contains('dc-resizable-table')) {
        el.classList.add('dc-resizable-table')
      }

      walk(el)
    }
  }
  walk(doc.body)
  return doc.body.innerHTML
}
