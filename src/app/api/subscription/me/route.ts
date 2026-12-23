import { trackRequest } from '@/lib/usage-meter'
import { NextRequest, NextResponse } from 'next/server'
import { getRequester } from '@/lib/subscriptions'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const revalidate = 0

/**
 * GET /api/subscription/me[?deviceId=…]
 *
 * Account + feature state for the client. All features are free, so every
 * entitlement is always true. The route path is kept so older clients work.
 */
async function GET$(req: NextRequest) {
  const requester = await getRequester(req)

  return NextResponse.json(
    {
      account: requester.email ? { email: requester.email } : null,
      loggedIn: requester.accountId !== null,
      accountId: requester.accountId || null,
      entitlements: {
        customSubtopics: true,
        archiveSearchOld: true,
        emailDigest: true,
        gradientThemes: true,
        personalFlags: true,
        apiAccess: true,
        articleExport: true,
      },
    },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}

// ── usage-meter (Nov 16, 2026 emergency CPU attribution) ──
export const GET = trackRequest(
  'api/subscription/me',
  GET$,
)
