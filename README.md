# NeutralWire

**Left / centre / right news aggregation PWA — see how every outlet spins the same story.**

NeutralWire clusters the day's news into stories and shows, for each one, how
left-leaning, centre and right-leaning outlets are covering it — side by side,
with a lean distribution bar. Completely free: every feature is open to every
user, with no payments, plans or paywalls. Auto-detects the visitor's country.
Live at **https://neutralwire.org**.

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · shadcn/ui ·
Framer Motion · Firebase RTDB (REST + ETag conditional reads) · GDELT + RSS
aggregation · Web Push · PWA · P2P mesh relay (experimental) · Vercel

## Growth: the Google Discover programme

The repo ships a complete Discover readiness surface:

| Capability | Where |
|---|---|
| `max-image-preview:large` gate | `src/app/layout.tsx` |
| Crawlable story pages + `NewsArticle` JSON-LD | `src/app/story/[id]/page.tsx` |
| News sitemap (≤48 h, image entries) | `src/app/news-sitemap.xml/route.ts` |
| RSS 2.0 feed (Publisher Center ready) | `src/app/feed.xml/route.ts` |
| Plan / resources / live readiness checks | `/debug/discover` (Discover Kit) |
| Owner-action docs & scripts | `resources/discover/` |

Everything Firebase-touching there is bandwidth-safe (the 6.2 GB lesson):
static sitemap, ETag-cached single reads, CDN `s-maxage` + response ETags.

## Operations console

`/debug` (password-gated analytics) — PWA growth, feature flags, popup
system, bug reports + "Make AI Fix", mesh relay monitor, Firebase bandwidth
panel, push diagnostics. Mobile-friendly: sticky quick-nav chips + the
Discover Kit entry card.

## Develop

```bash
bun install
bun run dev        # http://localhost:3000
bun run lint       # eslint
bunx tsc --noEmit  # types
bun run build      # production build (type errors fail the build)
```

`bun run build` needs a `VAPID_PRIVATE_KEY` in the environment (any valid key —
web-push validates it at module load; generate one with
`node scripts/generate-vapid.js`). Production reads the real key from the
Vercel environment.

## Firebase access

The Realtime Database rules in `database.rules.json` deny public reads and
writes (`".read": false`, `".write": false`). Server routes authenticate with a
Google service account. Set one of these environment variables on the server:

- `FIREBASE_SERVICE_ACCOUNT` — service account JSON (raw)
- `FIREBASE_SERVICE_ACCOUNT_BASE64` — base64-encoded service account JSON
- `GOOGLE_APPLICATION_CREDENTIALS` — path to a service account JSON file

See `src/lib/firebase-server.ts` for the auth model and the ETag
conditional-read cache. Deploy rule changes with
`firebase deploy --only database` (config in `firebase.json`).

Admin endpoints read the admin password hash from `ADMIN_PASSWORD_HASH`; the
hash is never stored in the repository.

## Contributing and security

- [CONTRIBUTING.md](CONTRIBUTING.md) — run locally, make a change, open a PR.
- [SECURITY.md](SECURITY.md) — report a vulnerability privately.
- [LICENSE](LICENSE) — MIT License, copyright rninej.
