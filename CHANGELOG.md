# Changelog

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
