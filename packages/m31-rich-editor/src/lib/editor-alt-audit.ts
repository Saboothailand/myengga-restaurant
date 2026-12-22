/** Count img / m31 image wrappers with empty alt in stored HTML. */
export function countHtmlImagesMissingAlt(html: string): number {
  const s = html ?? ''
  let n = 0
  const imgTags = s.match(/<img\b[^>]*>/gi) ?? []
  for (const tag of imgTags) {
    const altM = tag.match(/\salt\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/i)
    const alt = (altM?.[2] ?? altM?.[3] ?? altM?.[4] ?? '').trim()
    if (!alt) n += 1
  }
  return n
}
