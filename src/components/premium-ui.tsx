'use client'

import { Gem } from 'lucide-react'

/** Decorative diamond used to mark custom subtopics and themes. */
export function PremiumDiamond({ className }: { className?: string }) {
  return <Gem className={className} aria-hidden="true" />
}
