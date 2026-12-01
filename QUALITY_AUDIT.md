# Quality Audit — Meninges Labs

Generated 2026-12-01. Findings are evidence-based (from code inspection and
live platform checks), not assumptions. "Verified" = reproduced from source or
platform state; "Risk" = plausible but not reproduced.

## Verified issues

### P1 — Mira used a retired DeepSeek model id
- Location: `apps/admin/lib/mira.ts` `model: "deepseek-chat"`.
- DeepSeek retired `deepseek-chat`/`deepseek-reasoner` on 2026-07-24. Canonical
  id is `deepseek-flash` (serves V4.1-Flash); `deepseek-v4-pro` is the other.
- **Fixed**: model is now `deepseek-flash`.

### P1 — PWA install name was not the brand
- Location: `apps/client/app/manifest.ts`.
- **Fixed**: `name` and `short_name` are now `meningeslabs`.

### P2 — Mojibake in metadata titles
- Location: `apps/client/app/layout.tsx`, `apps/admin/app/layout.tsx`.
- The title template/default contained U+FFFD replacement characters
  (corrupted em-dash). **Fixed**.

### P2 — No OpenGraph/Twitter metadata on the client
- Location: `apps/client/app/layout.tsx`.
- Link previews were blank (pale link). **Fixed**: added `openGraph` +
  `twitter` (`summary_large_image`) using
  `/meninges-labs-lockup-tagline-orange.png` as the share image.
- Note: the asset is a ~717 KB PNG, not an optimized 1200×630 JPG. Cosmetic;
  see backlog.

### P2 — Company signature could dominate the contract
- Location: `apps/client/lib/contract-pdf.ts`.
- The signature image was drawn at up to 150 pt wide with no height cap, so a
  full-size photo rendered as a large slab. **Fixed**: height capped at 48 pt,
  aspect preserved.

## Verified platform facts (not issues)

- Supabase project `ijfpigeeqcnffsntwqhs`: 20 tables, RLS on all 20, 19
  policies. `service_role` grants were missing (42501) and were fixed by the
  owner via SQL editor. The 12 perf indexes in
  `supabase/migrations/20261201000100_perf_indexes.sql` are written but
  **not applied** — RLS filters `where client_id = ...` with no index, the
  largest remaining latency lever.
- Vercel: `meningeslabs-client` (`prj_lAaBuCY0csM2c3XC21okAgCuxcB0`, root
  `apps/client`) and `meningeslabs-admin` (`prj_utbuGqr4wgmDbSoHetS7MuJNyk4n`,
  root `apps/admin`), both `sourceFilesOutsideRootDirectory: true`, SSO
  `all_except_custom_domains`. Custom domains: `app.meningeslabs.com`,
  `admin.meningeslabs.com` (admin verified; client pending DNS TXT/CNAME).
- `meninges.com` is parked at Afternic — not usable.

## Known gaps (prioritized in QUALITY_BACKLOG.md)

- No transactional email provider (invitations/offers don't send).
- No invoice PDFs; payments recorded but not issued.
- No rate limiting or CSP on login/webhooks.
- No error monitoring/observability alerts.
- Admin can't edit project status/milestones; clients can't invite teammates.
- Lists load everything (no pagination).
- Contracts are template drafts pending legal review.
- No soft-delete (`archived_at`) — clients with history can't be removed.
- No automated E2E/a11y/perf gates (Playwright, axe, Lighthouse not wired).

## Not verified (no credentials / no vision in this session)

- Sign-in/sign-out/session-expiry E2E (needs test users; prod is SSO-walled).
- Image assets (signature JPEG and lockup PNGs) — the model cannot read image
  input, so their transparency/sizing is unverified.
- Authenticated page TTFB and query counts — no session cookie available here.
- DeepSeek-flash image (vision) capability — not yet confirmed; do not wire a
  camera/attachment feature against it until verified.
