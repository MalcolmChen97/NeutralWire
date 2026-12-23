import type { Metadata } from 'next'
import { SubscribePage } from '@/components/subscribe-page'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export const metadata: Metadata = {
  title: 'NeutralWire — completely free',
  description:
    'NeutralWire is free: every story, all subtopics, the full archive, the AI email newsletter, themes, export and the feed API. No plans, no payments.',
}

export default function Page() {
  return <SubscribePage />
}
