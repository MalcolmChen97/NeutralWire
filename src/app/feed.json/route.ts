import { NextRequest, NextResponse } from 'next/server'
import { readCachedNews } from '@/lib/news-cache'
import { SITE_URL, SITE_NAME } from '@/lib/site'

/**
 * ── JSON Feed 1.1 — the top wire ──
 *
 * Same source and item ids (topicId) as /feed.xml and /story/<id>.
 * Bandwidth-safe like the RSS route: ONE ETag-cached room read per
 * regeneration, CDN cache headers, and a feed-level ETag for zero-byte 304s.
 */

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const MAX_ITEMS = 30
const CDN_CACHE = 'public, s-maxage=900, stale-while-revalidate=3600'

interface FeedItem {
  id: string
  url: string
  title: string
  content_text: string
  date_modified: string
  tags?: string[]
}

export async function GET(req: NextRequest) {
  let items: FeedItem[] = []
  let updatedAt = Date.now()

  try {
    const payload = await readCachedNews('top')
    updatedAt = payload?.updatedAt || updatedAt
    const topics = (payload?.topics || []).slice(0, MAX_ITEMS)

    for (const t of topics) {
      if (!t?.topicId || !t.title) continue
      const link = `${SITE_URL}/story/${encodeURIComponent(t.topicId)}`
      const desc = t.summary
        ? `${t.summary} — compared across ${t.articles?.length || 0} outlets, left to right.`
        : `How ${t.articles?.length || 'multiple'} outlets across the political spectrum cover this story.`
      const date = t.latestSeen || t.firstSeen || updatedAt
      items.push({
        id: t.topicId,
        url: link,
        title: t.title,
        content_text: desc,
        date_modified: new Date(date).toISOString(),
      })
    }
  } catch {
    // Firebase hiccup → still emit a valid (empty) feed below.
  }

  const feed = {
    version: 'https://jsonfeed.org/version/1.1',
    title: SITE_NAME,
    home_page_url: SITE_URL,
    feed_url: `${SITE_URL}/feed.json`,
    description:
      'How left, centre and right outlets cover the SAME story — side by side.',
    language: 'en',
    items,
  }

  const etag = `"nw-jsonfeed-${updatedAt}"`
  if (req.headers.get('if-none-match') === etag) {
    return new NextResponse(null, {
      status: 304,
      headers: { ETag: etag, 'Cache-Control': CDN_CACHE },
    })
  }

  return new NextResponse(JSON.stringify(feed), {
    headers: {
      'Content-Type': 'application/feed+json; charset=utf-8',
      'Cache-Control': CDN_CACHE,
      ETag: etag,
    },
  })
}
