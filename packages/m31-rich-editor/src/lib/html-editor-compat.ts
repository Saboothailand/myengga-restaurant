import { isAllowedM31VideoEmbedSrc } from './video-embed'

export type M31RichEditorCompatIssue = {
  id: string
  labelEn: string
  labelTh: string
}

const ISSUES = {
  unsafeMedia: {
    id: 'unsafeMedia',
    labelEn: 'Unsupported media (not YouTube/Vimeo embed)',
    labelTh: 'สื่อที่ไม่รองรับ (ไม่ใช่ YouTube/Vimeo)',
  },
  objectEmbed: {
    id: 'objectEmbed',
    labelEn: 'Object / embed / native video or audio tags',
    labelTh: 'แท็ก object / embed / video / audio',
  },
  scriptForm: {
    id: 'scriptForm',
    labelEn: 'Scripts or form controls',
    labelTh: 'สคริปต์หรือฟอร์ม',
  },
} as const satisfies Record<string, M31RichEditorCompatIssue>

function readIframeSrc(tag: string): string {
  const m = tag.match(/\ssrc\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/i)
  return (m?.[2] ?? m?.[3] ?? m?.[4] ?? '').trim()
}

/** HTML that may be lost or altered if opened in M31RichEditor without care. */
export function analyzeM31RichEditorHtmlCompat(html: string): {
  needsCompatPreview: boolean
  issues: M31RichEditorCompatIssue[]
} {
  const s = (html ?? '').trim()
  const issues: M31RichEditorCompatIssue[] = []
  if (!s) return { needsCompatPreview: false, issues }

  if (/<(object|embed|video|audio)\b/i.test(s)) {
    issues.push(ISSUES.objectEmbed)
  }
  if (/<(script|form|input|button|textarea|select)\b/i.test(s)) {
    issues.push(ISSUES.scriptForm)
  }

  const iframes = s.match(/<iframe\b[^>]*>/gi) ?? []
  for (const tag of iframes) {
    const src = readIframeSrc(tag)
    if (!isAllowedM31VideoEmbedSrc(src)) {
      issues.push(ISSUES.unsafeMedia)
      break
    }
  }

  const seen = new Set<string>()
  const unique = issues.filter((i) => {
    if (seen.has(i.id)) return false
    seen.add(i.id)
    return true
  })

  return { needsCompatPreview: unique.length > 0, issues: unique }
}
