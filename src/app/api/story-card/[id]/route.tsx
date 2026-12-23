import fs from 'node:fs'
import path from 'node:path'
import { ImageResponse } from 'next/og'
import { findTopicAnywhere } from '@/lib/topic-lookup'
import { cardHeadline, sourcesLine } from '@/lib/share-card'
import { SITE_NAME, SITE_URL } from '@/lib/site'

/**
 * Story share card — a 1200×630 PNG drawn on the server with next/og
 * ImageResponse. Shows the headline, the outlets covering it and the
 * NeutralWire name. It needs no article photo, so every story (including
 * ones with no image) gets a good preview.
 *
 * CPU: rendered once per story and cached hard at the CDN for 30 days.
 */

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 15

const CARD_CACHE =
  'public, max-age=3600, s-maxage=2592000, stale-while-revalidate=86400'

type CardFont = {
  name: string
  data: ArrayBuffer
  weight: 400 | 700
  style: 'normal'
}

let fontsCache: CardFont[] | null = null

function loadFonts(): CardFont[] {
  if (fontsCache) return fontsCache
  const candidates = [
    path.join(process.cwd(), 'src', 'app', 'api', 'og-image', 'fonts'),
    path.join(process.cwd(), '.next', 'standalone', 'src', 'app', 'api', 'og-image', 'fonts'),
    path.join(process.cwd(), 'app', 'api', 'og-image', 'fonts'),
  ]
  const dir =
    candidates.find((d) => fs.existsSync(path.join(d, 'regular.ttf'))) ||
    candidates[0]
  const read = (file: string): ArrayBuffer => {
    const buf = fs.readFileSync(path.join(dir, file))
    return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer
  }
  fontsCache = [
    { name: 'Geist', data: read('regular.ttf'), weight: 400, style: 'normal' },
    { name: 'Geist', data: read('bold.ttf'), weight: 700, style: 'normal' },
  ]
  return fontsCache
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  let title = ''
  let sources = ''
  try {
    const topic = await findTopicAnywhere(id, { fullScan: false })
    if (topic) {
      title = topic.title || ''
      sources = sourcesLine(topic.articles)
    }
  } catch {
    // fall back to the generic card below
  }

  const headline = cardHeadline(title)
  const sourceText = sources || 'Multiple outlets, one story'

  let res: ImageResponse
  try {
    res = new ImageResponse(
      (
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            background: '#0a0a0a',
            color: '#ffffff',
            padding: '56px 64px',
            fontFamily: 'Geist',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <div
              style={{
                width: 46,
                height: 46,
                borderRadius: 12,
                background: '#ffffff',
                color: '#0a0a0a',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 22,
                fontWeight: 700,
              }}
            >
              NW
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <div style={{ fontSize: 30, fontWeight: 700, letterSpacing: -0.5 }}>
                {SITE_NAME}
              </div>
              <div style={{ fontSize: 16, color: '#a1a1aa', letterSpacing: 2 }}>
                LEFT · CENTRE · RIGHT
              </div>
            </div>
          </div>

          <div
            style={{
              fontSize: headline.length > 80 ? 48 : 60,
              fontWeight: 700,
              lineHeight: 1.15,
              letterSpacing: -1,
              maxWidth: 1072,
            }}
          >
            {headline}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ fontSize: 24, color: '#d4d4d8' }}>{sourceText}</div>
            <div style={{ display: 'flex', height: 10, borderRadius: 6, overflow: 'hidden' }}>
              <div style={{ flex: 1, background: '#3b82f6' }} />
              <div style={{ flex: 1, background: '#a1a1aa' }} />
              <div style={{ flex: 1, background: '#ef4444' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 20, color: '#a1a1aa' }}>
              <span>{SITE_URL.replace(/^https?:\/\//, '')}</span>
              <span>One story · every side</span>
            </div>
          </div>
        </div>
      ),
      { width: 1200, height: 630, fonts: loadFonts() },
    )
  } catch {
    return new Response('Could not draw the share image', { status: 500 })
  }

  res.headers.set('Cache-Control', CARD_CACHE)
  return res
}
