import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft, Users, CalendarDays, ShieldCheck } from 'lucide-react'
import { getStats } from '@/lib/stats'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export const metadata: Metadata = {
  title: 'Monthly Users — NeutralWire',
  description:
    'How many unique people used NeutralWire this month. A cookie-free, privacy-friendly counter.',
  alternates: { canonical: '/stats' },
}

function fmt(n: number): string {
  return n.toLocaleString('en-US')
}

export default async function StatsPage() {
  const stats = await getStats()

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-2xl px-4 pb-20 pt-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to NeutralWire
        </Link>

        <h1 className="mt-6 text-3xl font-extrabold tracking-tight">
          Monthly Users
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Unique visitors, counted without cookies.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border bg-muted/30 p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
              <CalendarDays className="h-4 w-4" />
              {stats.monthLabel}
            </div>
            <div className="mt-2 text-4xl font-extrabold tracking-tight">
              {fmt(stats.monthlyVisitors)}
            </div>
            <div className="mt-1 text-sm text-muted-foreground">
              unique visitors this month
            </div>
          </div>
          <div className="rounded-xl border bg-muted/30 p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
              <Users className="h-4 w-4" />
              All time
            </div>
            <div className="mt-2 text-4xl font-extrabold tracking-tight">
              {fmt(stats.totalVisitors)}
            </div>
            <div className="mt-1 text-sm text-muted-foreground">
              unique visitors since the counter started
            </div>
          </div>
        </div>

        <div className="mt-6 rounded-xl border bg-muted/30 p-4">
          <div className="flex items-center gap-2 text-sm font-bold">
            <ShieldCheck className="h-4 w-4" />
            How we count
          </div>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Each visit is turned into a one-way salted hash of your IP address,
            browser user agent and the current month. We store only the hash,
            never the IP address. The hash is used to count each person once
            per month. Crawlers are not counted. No cookies and no account are
            needed. Read more in the{' '}
            <Link
              href="/privacy"
              className="font-semibold underline underline-offset-2"
            >
              Privacy Policy
            </Link>
            .
          </p>
        </div>

        <p className="mt-6 text-xs text-muted-foreground">
          Data from the first-party counter at{' '}
          <code className="rounded bg-muted/60 px-1">/api/stats</code>. NeutralWire
          is free, has no ads and sells no data.
        </p>
      </div>
    </div>
  )
}
