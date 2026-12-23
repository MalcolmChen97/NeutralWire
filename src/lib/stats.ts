/**
 * stats.ts — first-party, cookie-free monthly unique visitor counter.
 *
 * The public /stats page and /api/stats read from here. The source of truth
 * for "how many people used NeutralWire this month" is this counter, not
 * Vercel Web Analytics (which only fires after a visitor accepts cookies).
 *
 * Privacy:
 *   - No cookies, no device IDs, no raw IP addresses are stored.
 *   - A visitor is one SHA-256 hash of:
 *       server salt + month + IP address + User-Agent
 *     for the monthly set, and the same without the month for the all-time
 *     set. The salt comes from STATS_HASH_SALT (a constant fallback is used
 *     when the env var is unset). Hashes cannot be reversed to an IP.
 *   - Crawlers (see bot-gate.ts) are not counted.
 *
 * Storage (Firebase RTDB, service-account auth, rules stay closed):
 *   stats/monthly/<YYYY-MM>/<hash>   = 1            one node per monthly visitor
 *   stats/allTime/<hash>             = <YYYY-MM>    one node per all-time visitor
 *   stats/summary/monthly/<YYYY-MM>  = <number>     atomic monthly counter
 *   stats/summary/totalVisitors      = <number>     atomic all-time counter
 *
 * The counters are incremented with ETag compare-and-swap (firebaseIncrement)
 * so concurrent visits do not lose increments.
 */

import { isBotRequest } from '@/lib/bot-gate'
import {
  firebaseIncrement,
  firebaseRead,
  firebaseWrite,
} from '@/lib/firebase-server'

const SALT = process.env.STATS_HASH_SALT || 'neutralwire-stats-v1'

export interface PublicStats {
  month: string // YYYY-MM (UTC)
  monthLabel: string // e.g. "December 2026"
  monthlyVisitors: number
  totalVisitors: number
  updatedAt: string
}

function monthKey(now: number = Date.now()): string {
  return new Date(now).toISOString().slice(0, 7)
}

function labelForMonth(month: string): string {
  try {
    return new Intl.DateTimeFormat('en', {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(`${month}-01T00:00:00Z`))
  } catch {
    return month
  }
}

async function sha256(input: string): Promise<string> {
  try {
    const crypto = await import('crypto')
    return crypto.createHash('sha256').update(input).digest('hex').slice(0, 32)
  } catch {
    // Non-Node runtime: no hashing available, so no visitor is recorded.
    return ''
  }
}

function readCount(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0
}

async function readSummary(month: string): Promise<PublicStats> {
  const [monthly, total] = await Promise.all([
    firebaseRead<number>(`stats/summary/monthly/${month}`),
    firebaseRead<number>('stats/summary/totalVisitors'),
  ])
  return {
    month,
    monthLabel: labelForMonth(month),
    monthlyVisitors: readCount(monthly),
    totalVisitors: readCount(total),
    updatedAt: new Date().toISOString(),
  }
}

/** Current public stats. Never throws. */
export async function getStats(now: number = Date.now()): Promise<PublicStats> {
  try {
    return await readSummary(monthKey(now))
  } catch {
    const month = monthKey(now)
    return {
      month,
      monthLabel: labelForMonth(month),
      monthlyVisitors: 0,
      totalVisitors: 0,
      updatedAt: new Date().toISOString(),
    }
  }
}

function header(req: Request, name: string): string {
  try {
    return req.headers.get(name) || ''
  } catch {
    return ''
  }
}

/**
 * Record one visit for the current month, then return the fresh stats.
 * Idempotent per visitor per month (the hash is the Firebase key).
 */
export async function recordVisit(
  req: Request,
  now: number = Date.now(),
): Promise<PublicStats> {
  const month = monthKey(now)
  try {
    if (isBotRequest(req)) return await readSummary(month)

    const forwarded = header(req, 'x-forwarded-for')
    const ip = (forwarded.split(',')[0] || header(req, 'x-real-ip')).trim()
    const ua = header(req, 'user-agent').trim()
    // Without an IP (for example local dev) or a UA, do not count.
    if (!ip && !ua) return await readSummary(month)

    const monthHash = await sha256(`${SALT}|month|${month}|${ip}|${ua}`)
    const allHash = await sha256(`${SALT}|all|${ip}|${ua}`)
    if (!monthHash || !allHash) return await readSummary(month)

    const [monthlySeen, allSeen, stat] = await Promise.all([
      firebaseRead<number>(`stats/monthly/${month}/${monthHash}`),
      firebaseRead<string>(`stats/allTime/${allHash}`),
      readSummary(month),
    ])

    let monthlyVisitors = stat.monthlyVisitors
    let totalVisitors = stat.totalVisitors

    if (monthlySeen === null) {
      const wrote = await firebaseWrite<number>(
        `stats/monthly/${month}/${monthHash}`,
        1,
      )
      if (wrote) {
        const next = await firebaseIncrement(`stats/summary/monthly/${month}`, 1)
        monthlyVisitors = next ?? monthlyVisitors + 1
      }
    }

    if (allSeen === null) {
      const wrote = await firebaseWrite<string>(`stats/allTime/${allHash}`, month)
      if (wrote) {
        const next = await firebaseIncrement('stats/summary/totalVisitors', 1)
        totalVisitors = next ?? totalVisitors + 1
      }
    }

    return {
      month,
      monthLabel: labelForMonth(month),
      monthlyVisitors,
      totalVisitors,
      updatedAt: new Date().toISOString(),
    }
  } catch {
    try {
      return await readSummary(month)
    } catch {
      return {
        month,
        monthLabel: labelForMonth(month),
        monthlyVisitors: 0,
        totalVisitors: 0,
        updatedAt: new Date().toISOString(),
      }
    }
  }
}
