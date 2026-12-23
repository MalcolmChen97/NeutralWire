import { trackRequest } from '@/lib/usage-meter'
import { NextRequest, NextResponse } from 'next/server'
import { firebaseRead, firebasePatch } from '@/lib/firebase-server'
import { getRequester, readSession, type DigestPrefs } from '@/lib/subscriptions'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const revalidate = 0

/**
 * GET  /api/subscription/digest — the visitor's email-digest preferences.
 * POST /api/subscription/digest — save them (free for every signed-in user).
 *
 * Body: { enabled, freq: 'weekly'|'daily'|'2x'|'3x', hour: 0-23, email? }
 */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

async function GET$(req: NextRequest) {
  const requester = await getRequester(req)
  const session = await readSession(req)
  let prefs: Partial<DigestPrefs> | null = null
  if (session?.accountId) {
    const account = await firebaseRead<{ prefs?: { digest?: Partial<DigestPrefs> } }>(
      `accounts/${session.accountId}`,
    )
    prefs = account?.prefs?.digest || null
  }
  return NextResponse.json({
    digest: prefs || { enabled: false, freq: 'daily', hour: 8 },
    email: requester.email,
  })
}

async function POST$(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      enabled?: boolean
      freq?: string
      hour?: number
      email?: string
    }
    const session = await readSession(req)
    if (!session?.accountId) {
      return NextResponse.json(
        { error: 'Sign in to save digest preferences.', needAccount: true },
        { status: 401 },
      )
    }

    const account = await firebaseRead<{
      email?: string
      prefs?: { digest?: Partial<DigestPrefs> }
    }>(`accounts/${session.accountId}`)
    const existing = account?.prefs?.digest || {}

    const freq: DigestPrefs['freq'] =
      body.freq === 'weekly' || body.freq === 'daily' || body.freq === '2x' || body.freq === '3x'
        ? body.freq
        : (existing.freq as DigestPrefs['freq']) || 'daily'
    const hour =
      body.hour !== undefined
        ? Math.min(23, Math.max(0, Math.round(Number(body.hour))))
        : typeof existing.hour === 'number'
          ? existing.hour
          : 8
    const enabled =
      body.enabled !== undefined ? body.enabled !== false : existing.enabled !== false

    let customEmail: string | undefined
    if (typeof body.email === 'string') {
      const trimmed = body.email.trim()
      if (trimmed === '') {
        customEmail = undefined
      } else if (EMAIL_RE.test(trimmed)) {
        customEmail = trimmed.toLowerCase()
      } else {
        return NextResponse.json(
          { error: 'That newsletter address doesn\u2019t look valid.' },
          { status: 400 },
        )
      }
    } else if (typeof existing.email === 'string' && existing.email) {
      customEmail = existing.email
    }

    const prefs: DigestPrefs = {
      enabled,
      freq,
      hour,
      ...(customEmail !== undefined ? { email: customEmail } : {}),
    }
    await firebasePatch(`accounts/${session.accountId}/prefs`, { digest: prefs })

    if (prefs.enabled) {
      await firebasePatch(`digestSubscribers/${session.accountId}`, {
        email: customEmail || account?.email || '',
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        prefs,
      }).catch(() => {})
    } else {
      const { firebaseDelete } = await import('@/lib/firebase-server')
      await firebaseDelete(`digestSubscribers/${session.accountId}`).catch(() => {})
    }
    return NextResponse.json({ ok: true, digest: prefs })
  } catch (err) {
    return NextResponse.json(
      { error: 'Could not save digest preferences', detail: String(err) },
      { status: 500 },
    )
  }
}

// ── usage-meter (Nov 16, 2026 emergency CPU attribution) ──
export const GET = trackRequest(
  'api/subscription/digest',
  GET$,
)
export const POST = trackRequest(
  'api/subscription/digest',
  POST$,
)
