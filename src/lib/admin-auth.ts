import { createHash, timingSafeEqual } from 'crypto'

/**
 * Shared admin password verification for the /debug + analytics endpoints.
 *
 * The SHA-256 hash of the admin password is read ONLY from the
 * ADMIN_PASSWORD_HASH environment variable (set in Vercel). It is never
 * stored in the source code. If the variable is missing or malformed,
 * every admin request is rejected (fail closed).
 *
 * Verification uses timing-safe comparison to prevent byte-by-byte
 * timing attacks.
 */

function configuredHash(): string | null {
  const raw = process.env.ADMIN_PASSWORD_HASH?.trim().toLowerCase()
  if (!raw || !/^[0-9a-f]{64}$/.test(raw)) return null
  return raw
}

export function sha256(s: string): string {
  return createHash('sha256').update(s).digest('hex')
}

export function isAdminPasswordConfigured(): boolean {
  return configuredHash() !== null
}

export function verifyAdminPassword(input: string): boolean {
  const expected = configuredHash()
  if (!expected) return false
  const inputHash = sha256(input)
  if (inputHash.length !== expected.length) return false
  try {
    return timingSafeEqual(Buffer.from(inputHash), Buffer.from(expected))
  } catch {
    return false
  }
}
