# Changelog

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
