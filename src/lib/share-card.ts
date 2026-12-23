/**
 * share-card.ts — pure helpers for the server-drawn story share image.
 * Kept free of Next/Firebase imports so they can be unit-tested with bun test.
 */

/** Shorten a headline at a word boundary for the share card. */
export function cardHeadline(title: string, max = 110): string {
  const clean = (title || '').replace(/\s+/g, ' ').trim()
  if (!clean) return 'How left, centre and right cover the same story'
  if (clean.length <= max) return clean
  const cut = clean.slice(0, max - 1)
  const lastSpace = cut.lastIndexOf(' ')
  const base = lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut
  return `${base.replace(/[,.;:\s]+$/, '')}…`
}

/** The URL path of the story share image. */
export function storyCardPath(id: string): string {
  return `/api/story-card/${encodeURIComponent(id)}`
}

/** Up to `max` unique outlet names, in the order they appear. */
export function outletNames(
  articles: Array<{ sourceName?: string }> | null | undefined,
  max = 4,
): string[] {
  const names: string[] = []
  const seen = new Set<string>()
  for (const a of articles || []) {
    const name = (a?.sourceName || '').trim()
    if (!name) continue
    const key = name.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    names.push(name)
    if (names.length >= max) break
  }
  return names
}

/** Human line for the card footer, e.g. "BBC · Reuters · AP + 5 more". */
export function sourcesLine(
  articles: Array<{ sourceName?: string }> | null | undefined,
  max = 3,
): string {
  const total = new Set(
    (articles || [])
      .map((a) => (a?.sourceName || '').trim().toLowerCase())
      .filter(Boolean),
  ).size
  const names = outletNames(articles, max)
  if (names.length === 0) return 'Multiple outlets, one story'
  const extra = total - names.length
  return extra > 0 ? `${names.join(' · ')} + ${extra} more` : names.join(' · ')
}
