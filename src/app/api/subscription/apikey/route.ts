import { trackRequest } from '@/lib/usage-meter'
import { NextRequest, NextResponse } from 'next/server'
import { firebaseRead } from '@/lib/firebase-server'
import {
  readSession,
  issueAndRecordApiKey,
  revokeApiKeys,
} from '@/lib/subscriptions'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const revalidate = 0
export const maxDuration = 30

/**
 * POST /api/subscription/apikey — issue a fresh API key (or revoke all with
 * { action: 'revoke' }). Free for every signed-in user. The raw key is
 * returned ONCE; the server keeps only its SHA-256.
 *
 * GET /api/subscription/apikey — status: how many keys exist + the API docs.
 */
async function GET$(req: NextRequest) {
  const session = await readSession(req)
  if (!session?.accountId) {
    return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })
  }
  const hashes = await firebaseRead<string[]>(`accounts/${session.accountId}/apiKeyHashes`)
  return NextResponse.json({
    keys: (hashes || []).length,
    docs: {
      endpoint: '/api/v1/feed?topic=top&limit=20',
      auth: 'Authorization: Bearer <key>',
    },
  })
}

async function POST$(req: NextRequest) {
  const session = await readSession(req)
  if (!session?.accountId) {
    return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })
  }

  let action = 'issue'
  try {
    const body = (await req.json()) as { action?: string }
    if (body.action === 'revoke') action = 'revoke'
  } catch {}

  if (action === 'revoke') {
    const revoked = await revokeApiKeys(session.accountId)
    return NextResponse.json({ ok: true, revoked })
  }

  const key = await issueAndRecordApiKey(session.accountId)
  if (!key) {
    return NextResponse.json({ error: 'Could not create the key — try again.' }, { status: 500 })
  }
  return NextResponse.json({ ok: true, key })
}

// ── usage-meter (Nov 16, 2026 emergency CPU attribution) ──
export const GET = trackRequest(
  'api/subscription/apikey',
  GET$,
)
export const POST = trackRequest(
  'api/subscription/apikey',
  POST$,
)
