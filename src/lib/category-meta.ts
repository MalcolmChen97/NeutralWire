/**
 * category-meta.ts — SEO / share metadata for the category feed links.
 * Pure data so it can be unit-tested with bun test.
 */

export interface CategoryMeta {
  slug: string
  label: string
  title: string
  ogTitle: string
  description: string
  /** Canonical path, e.g. "/?category=world". */
  path: string
}

const CATEGORY_INFO: Record<string, { label: string; blurb: string }> = {
  relevant: {
    label: 'Relevant',
    blurb: 'the stories that matter most right now',
  },
  mycountry: {
    label: 'My Country',
    blurb: "the top stories from your country's outlets",
  },
  top: { label: 'Top Stories', blurb: 'the biggest stories of the day' },
  world: { label: 'World', blurb: 'world news from every side' },
  politics: { label: 'Politics', blurb: 'politics and policy from left, centre and right' },
  business: { label: 'Business', blurb: 'business and markets news' },
  technology: { label: 'Tech', blurb: 'technology news' },
  science: { label: 'Science', blurb: 'science news' },
  health: { label: 'Health', blurb: 'health news' },
  sports: { label: 'Sports', blurb: 'sports news' },
  blindspots: {
    label: 'Blindspots',
    blurb: 'stories one side of the spectrum is not covering',
  },
}

export const CATEGORY_SLUGS = Object.keys(CATEGORY_INFO)

/** Metadata for a known category slug, or null for anything else. */
export function categoryMeta(slug: string | null | undefined): CategoryMeta | null {
  if (!slug) return null
  const info = CATEGORY_INFO[slug]
  if (!info) return null
  const title = `${info.label} news — how left, centre and right cover it | NeutralWire`
  return {
    slug,
    label: info.label,
    title,
    ogTitle: `${info.label} news — NeutralWire`,
    description: `Compare how left, centre and right outlets cover ${info.blurb} — side by side on NeutralWire. Free, no paywalls.`,
    path: `/?category=${encodeURIComponent(slug)}`,
  }
}
