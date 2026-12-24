# Changelog

## v1.4.0 (2026-12-24)

- New `/about` page: where the stories come from, how the same story is
  grouped across outlets, how outlets get a left/centre/right label, the
  MIT licence, and links to the repo and the open issues. Linked from the
  README and added to `/sitemap.xml`.
- `/stats` and `/privacy` now describe the visitor counter exactly as it
  behaves: only crawlers that identify themselves are filtered out, some
  automated traffic is still recorded, and the monthly number is a rough
  guide. Issue #15 tracks the stricter filter.
- README: link back to Open Source Alternative and restore the deploy
  command in the operations list.

## v1.3.0 (2026-12-23)

- Per-story share image: new `/api/story-card/<id>` route draws the story
  headline, top outlets and the NeutralWire name as a 1200×630 PNG with
  `next/og` ImageResponse. It is the primary `og:image` and `twitter:image`
  on every story page, needs no article photo, and is CDN-cached for 30 days.
  The photo composite stays as the second image candidate.
- Share buttons on every story page: X, WhatsApp, Reddit and copy link.
  Plain links and one clipboard call; no third-party scripts or tracking.
  Copy link shows a short "Copied" state.
- `/sitemap.xml` now lists up to 100 recent story URLs (deduped, ISR-cached
  for 1 hour), plus all category pages.
- Category links (`/?category=…`) now have their own title, description,
  canonical URL and Open Graph / Twitter tags. The default OG image now
  serves the branded fallback card instead of returning 400.
- CI: upgraded `actions/checkout` to v5 to clear the Node.js 20 deprecation
  annotation.
- Unit tests for the share URL builders, share-card helpers, category
  metadata and sitemap entry builder.

## v1.2.0 (2026-12-23)

- JSON Feed 1.1 at `/feed.json` (same top stories as `/feed.xml`, CDN-cached,
  ETag for zero-byte 304s).
- `/stats` now shows the last update time and a "Past months" list of earlier
  months with their unique visitor counts.
- Search filters the stories already loaded in the browser. The full archive
  search (`/api/search`) now runs only when the user clicks "Search all
  archived stories", so typing makes no server requests.
- Accessibility: skip-to-content link (first focusable element) and arrow-key
  / Home / End navigation with a visible focus ring on the category tabs.
- `/stats` added to `sitemap.xml`.
- Unit tests for the stats helpers with `bun test`, and a Test step in CI
  (runs before typecheck and build).

## v1.1.0 (2026-12-23)

- Monthly users: new first-party, cookie-free unique visitor counter.
  - `GET /api/stats` returns the current month and all-time unique visitors.
  - `POST /api/stats` records one visit with a salted one-way hash of IP +
    User-Agent + month. No raw IP is stored, no cookie is set. Crawlers are
    not counted.
  - New public `/stats` page shows the numbers.
  - Privacy policy updated to describe the counter.
- README rewrite: one-line pitch, live screenshots, features, local setup and
  contribution steps.
- Open-source docs: bug and feature issue templates, pull request template,
  Contributor Covenant `CODE_OF_CONDUCT.md`, and `ROADMAP.md` with the 2027
  targets.
- CI now runs typecheck (`tsc --noEmit`) as well as install, lint and build on
  every push and pull request.
- CONTRIBUTING.md gains a "Good first issue" section.
- 12 starter issues opened for outside contributors, labelled
  `good first issue` or `help wanted`.

## v1.0.0 (2026-12-23)

- NeutralWire is now free: removed Ko-fi payments, checkout, webhooks and all plan gates.
- Server authenticates to Firebase with a service account; database rules deny public reads and writes.
- Admin password hash is read from an environment variable only.
- Open-source licence (MIT), CONTRIBUTING.md, SECURITY.md and updated README.
- Build fails on type errors.
- Removed personal email addresses from scripts and stopped tracking local folders.
