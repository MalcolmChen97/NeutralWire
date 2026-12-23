/**
 * accounts.ts-style helpers (kept in subscriptions.ts for stable imports):
 * user accounts, sessions, digest preferences and API keys.
 *
 * NeutralWire is completely free. There are no plans, no payment provider,
 * no pricing and no feature gates. An account only keeps preferences and
 * API keys across devices.
 *
 * Firebase layout (RTDB):
 *   accounts/<accountId>          { email, passSalt, passHash, provider,
 *                                   providerSub, createdAt, timezone,
 *                                   devices, prefs, apiKeyHashes }
 *   accountIndex/<emailKey>       { accountId }        (login lookup)
 *   sessions/<token>              { accountId, createdAt, expiresAt }
 *   apiKeys/<sha256(key)>         { accountId, createdAt }
 */

import { NextRequest, NextResponse } from 'next/server'
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'crypto'
import { firebaseRead, firebaseWrite, firebasePatch } from '@/lib/firebase-server'

// ── Accounts ────────────────────────────────────────────────────────────

export interface DigestPrefs {
  enabled: boolean
  /** weekly | daily | 2x | 3x (times per day). */
  freq: 'weekly' | 'daily' | '2x' | '3x'
  /** Base send hour (visitor-local, 0-23) for daily/weekly. */
  hour: number
  /** Custom delivery address for the newsletter. */
  email?: string
}

export interface Account {
  email: string
  passSalt?: string
  passHash?: string
  provider: 'email' | 'google' | 'apple'
  providerSub?: string
  createdAt: number
  timezone?: string
  devices?: Record<string, boolean>
  apiKeyHashes?: string[]
  prefs?: {
    digest?: Partial<DigestPrefs>
    customSubtopics?: string[]
  }
}

export interface SessionRecord {
  accountId: string
  createdAt: number
  expiresAt: number
}

const SESSION_COOKIE = 'nw_session'
const SESSION_TTL_MS = 90 * 24 * 60 * 60 * 1000 // 90 days

/** RTDB-safe lookup key for an email.
 *
 * Firebase RTDB REJECTS '.', '#', '$', '[', ']' in path segments — and
 * encodeURIComponent does NOT escape '.', so a raw-encoded email key
 * fails with "Invalid token in path". Instead we key the index by a
 * truncated SHA-256 of the normalized email: path-safe and no PII in keys.
 */
export function emailKey(email: string): string {
  return 'e_' + createHash('sha256').update(email.trim().toLowerCase()).digest('hex').slice(0, 24)
}

export function accountIdForEmail(email: string): string {
  return 'a_' + createHash('sha256').update(email.trim().toLowerCase()).digest('hex').slice(0, 20)
}

// ── Password hashing (scrypt + per-user salt) ───────────────────────────

export function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const s = salt || randomBytes(16).toString('hex')
  const hash = scryptSync(password, s, 64).toString('hex')
  return { salt: s, hash }
}

export function verifyPassword(password: string, salt: string, expectedHex: string): boolean {
  try {
    const actual = scryptSync(password, salt, 64)
    const expected = Buffer.from(expectedHex, 'hex')
    if (actual.length !== expected.length) return false
    return timingSafeEqual(actual, expected)
  } catch {
    return false
  }
}

// ── Sessions ────────────────────────────────────────────────────────────

export function newSessionToken(): string {
  return randomBytes(24).toString('hex') // 192-bit
}

export async function createSession(accountId: string): Promise<string> {
  const token = newSessionToken()
  await firebaseWrite(`sessions/${token}`, {
    accountId,
    createdAt: Date.now(),
    expiresAt: Date.now() + SESSION_TTL_MS,
  })
  return token
}

export async function readSession(request: NextRequest): Promise<SessionRecord | null> {
  const token = request.cookies.get(SESSION_COOKIE)?.value
  if (!token) return null
  const rec = await firebaseRead<SessionRecord>(`sessions/${token}`)
  if (!rec || rec.expiresAt < Date.now()) return null
  return rec
}

/** Attach the session cookie to a response (login / register). */
export function setSessionCookie(res: NextResponse, token: string): NextResponse {
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: SESSION_TTL_MS / 1000,
    path: '/',
  })
  return res
}

export function clearSessionCookie(res: NextResponse): NextResponse {
  res.cookies.set(SESSION_COOKIE, '', { httpOnly: true, path: '/', maxAge: 0 })
  return res
}

export async function destroySession(request: NextRequest): Promise<void> {
  const token = request.cookies.get(SESSION_COOKIE)?.value
  if (token) {
    const { firebaseDelete } = await import('@/lib/firebase-server')
    await firebaseDelete(`sessions/${token}`).catch(() => {})
  }
}

// ── Account CRUD ────────────────────────────────────────────────────────

export async function getAccountById(accountId: string): Promise<Account | null> {
  return firebaseRead<Account>(`accounts/${accountId}`)
}

export async function getAccountByEmail(email: string): Promise<Account | null> {
  const idx = await firebaseRead<{ accountId: string }>(`accountIndex/${emailKey(email)}`)
  if (!idx?.accountId) return null
  return getAccountById(idx.accountId)
}

export interface RegisterResult {
  ok: boolean
  error?: string
  accountId?: string
  account?: Account
}

export async function registerEmailAccount(
  email: string,
  password: string,
  deviceId?: string,
  timezone?: string,
): Promise<RegisterResult> {
  const norm = email.trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(norm)) return { ok: false, error: 'Enter a valid email address.' }
  if (password.length < 8) return { ok: false, error: 'Password must be at least 8 characters.' }

  const existing = await getAccountByEmail(norm)
  if (existing) return { ok: false, error: 'An account with this email already exists — try signing in.' }

  const { salt, hash } = hashPassword(password)
  const accountId = accountIdForEmail(norm)
  const account: Account = {
    email: norm,
    passSalt: salt,
    passHash: hash,
    provider: 'email',
    createdAt: Date.now(),
    ...(timezone ? { timezone } : {}),
    ...(deviceId ? { devices: { [deviceId]: true } } : {}),
  }
  await firebaseWrite(`accounts/${accountId}`, account)
  await firebaseWrite(`accountIndex/${emailKey(norm)}`, { accountId })
  if (deviceId) {
    await firebasePatch(`devices/${deviceId}`, { accountId }).catch(() => {})
  }
  return { ok: true, accountId, account }
}

export interface LoginResult {
  ok: boolean
  error?: string
  accountId?: string
  account?: Account
}

export async function loginEmailAccount(
  email: string,
  password: string,
  deviceId?: string,
): Promise<LoginResult> {
  const norm = email.trim().toLowerCase()
  const account = await getAccountByEmail(norm)
  if (!account || !account.passSalt || !account.passHash) {
    return { ok: false, error: 'No account found for this email — create one instead.' }
  }
  if (!verifyPassword(password, account.passSalt, account.passHash)) {
    return { ok: false, error: 'Incorrect password.' }
  }
  const accountId = accountIdForEmail(norm)
  if (deviceId) {
    await firebasePatch(`accounts/${accountId}/devices`, { [deviceId]: true }).catch(() => {})
    await firebasePatch(`devices/${deviceId}`, { accountId }).catch(() => {})
  }
  return {
    ok: true,
    accountId,
    account: {
      ...account,
      devices: { ...(account.devices || {}), ...(deviceId ? { [deviceId]: true } : {}) },
    },
  }
}

/** Find-or-create an account for a social (Google/Apple) identity. */
export async function upsertSocialAccount(
  provider: 'google' | 'apple',
  email: string,
  providerSub: string,
  deviceId?: string,
): Promise<{ accountId: string; account: Account }> {
  const norm = email.trim().toLowerCase()
  const accountId = accountIdForEmail(norm)
  const existing = await getAccountById(accountId)
  if (existing) {
    if (deviceId) {
      await firebasePatch(`accounts/${accountId}/devices`, { [deviceId]: true }).catch(() => {})
      await firebasePatch(`devices/${deviceId}`, { accountId }).catch(() => {})
    }
    return { accountId, account: existing }
  }
  const account: Account = {
    email: norm,
    provider,
    providerSub,
    createdAt: Date.now(),
    ...(deviceId ? { devices: { [deviceId]: true } } : {}),
  }
  await firebaseWrite(`accounts/${accountId}`, account)
  await firebaseWrite(`accountIndex/${emailKey(norm)}`, { accountId })
  if (deviceId) {
    await firebasePatch(`devices/${deviceId}`, { accountId }).catch(() => {})
  }
  return { accountId, account }
}

// ── API keys (free for every signed-in user) ────────────────────────────

export function generateApiKey(): string {
  return 'nw_' + randomBytes(20).toString('hex')
}

export function hashApiKey(key: string): string {
  return createHash('sha256').update(key).digest('hex')
}

/** Create + return a fresh API key for an account. */
export async function issueApiKey(accountId: string): Promise<string | null> {
  const key = generateApiKey()
  const ok = await firebaseWrite(`apiKeys/${hashApiKey(key)}`, {
    accountId,
    createdAt: Date.now(),
  })
  return ok ? key : null
}

export async function revokeApiKeys(accountId: string): Promise<number> {
  const hashes = await firebaseRead<string[]>(`accounts/${accountId}/apiKeyHashes`)
  let n = 0
  for (const h of hashes || []) {
    const { firebaseDelete } = await import('@/lib/firebase-server')
    if (await firebaseDelete(`apiKeys/${h}`).catch(() => false)) n++
  }
  await firebasePatch(`accounts/${accountId}`, { apiKeyHashes: null }).catch(() => {})
  return n
}

export async function issueAndRecordApiKey(accountId: string): Promise<string | null> {
  const key = await issueApiKey(accountId)
  if (!key) return null
  const existing = (await firebaseRead<string[]>(`accounts/${accountId}/apiKeyHashes`)) || []
  existing.push(hashApiKey(key))
  await firebasePatch(`accounts/${accountId}`, { apiKeyHashes: existing.slice(-10) }).catch(() => {})
  return key
}

/** Resolve an API key to an account (for /api/v1/feed). */
export async function accountForApiKey(key: string): Promise<Account | null> {
  if (!key) return null
  const entry = await firebaseRead<{ accountId: string }>(`apiKeys/${hashApiKey(key)}`)
  if (!entry?.accountId) return null
  const account = await getAccountById(entry.accountId)
  if (!account) return null
  return account
}

export interface Requester {
  accountId: string | null
  email: string | null
}

/** Resolve the signed-in account for a request (or null for guests). */
export async function getRequester(req: NextRequest): Promise<Requester> {
  const session = await readSession(req)
  if (session?.accountId) {
    const account = await getAccountById(session.accountId)
    if (account) return { accountId: session.accountId, email: account.email }
  }
  const deviceId = req.nextUrl.searchParams.get('deviceId')
  if (deviceId) {
    const accountId = await firebaseRead<string>(`devices/${deviceId}/accountId`)
    if (accountId) {
      const account = await getAccountById(accountId)
      if (account) return { accountId, email: account.email }
    }
  }
  return { accountId: null, email: null }
}
