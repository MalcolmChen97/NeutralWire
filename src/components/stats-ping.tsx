'use client'

/**
 * stats-ping.tsx — sends one visit ping to POST /api/stats per browser
 * session so the first-party monthly visitor counter counts real people.
 *
 * No cookies and no identifiers are sent: the client only says "a page
 * loaded". The server turns the request into a salted one-way hash
 * (see src/lib/stats.ts). sessionStorage prevents extra pings from SPA
 * navigations and reloads in the same tab.
 */

import { useEffect, useRef } from 'react'

const PING_KEY = 'neutralwire:stats-pinged'

export function StatsPing() {
  const done = useRef(false)

  useEffect(() => {
    if (done.current) return
    done.current = true
    try {
      if (sessionStorage.getItem(PING_KEY)) return
      sessionStorage.setItem(PING_KEY, '1')
    } catch {
      // sessionStorage blocked — send anyway; the server dedups by hash.
    }
    try {
      fetch('/api/stats', {
        method: 'POST',
        cache: 'no-store',
        keepalive: true,
      }).catch(() => {})
    } catch {
      // The counter must never break the page.
    }
  }, [])

  return null
}
