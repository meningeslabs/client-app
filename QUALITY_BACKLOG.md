# Quality Backlog — Meninges Labs

Continuous-improvement tracker. Order = priority. Re-read QUALITY_AUDIT.md for
evidence. Update status as items land.

Legend: P0 critical · P1 major · P2 significant · P3 polish.

## Open

| ID | Pri | Area | Item | Status |
|----|-----|------|------|--------|
| DB-01 | P1 | Perf | Apply `supabase/migrations/20261201000100_perf_indexes.sql` (12 RLS indexes) | Blocked on owner approval (SQL editor) |
| SEC-01 | P1 | Security | Rate limiting on login + webhooks; CSP header | Not started |
| MAIL-01 | P1 | Email | Wire a transactional provider so invitations/offers actually send | Not started |
| INV-01 | P2 | Billing | Invoice PDF for paid agreements | Not started |
| OBS-01 | P2 | Ops | Error monitoring (Sentry-like) + alerting | Not started |
| PROJ-01 | P2 | Feature | Admin edit of project status/milestones | Not started |
| TEAM-01 | P2 | Feature | Client self-service team invitations | Not started |
| PAGE-01 | P2 | Perf | Pagination on client/offer/project/call lists | Not started |
| LEGAL-01 | P1 | Legal | External legal review of contract/terms templates | Blocked on lawyer |
| DEL-01 | P3 | Data | `archived_at` soft-delete for clients with history | Not started |
| QA-01 | P2 | QA | Playwright E2E + axe + Lighthouse CI gates | Blocked on test creds |
| SIG-01 | P2 | Feature | Signature background removal + camera-on-paper signing flow | Blocked on image vision + feature design |
| MIRA-IMG | P2 | Feature | Mira image/attachment input (verify deepseek-flash vision first) | Not started |
| OG-01 | P3 | SEO | Optimize OG image to a 1200×630 JPG | Not started |

## Done (this batch)

- Mira model → `deepseek-flash` (retired `deepseek-chat`).
- PWA name → `meningeslabs`.
- Metadata mojibake fixed (client + admin).
- OpenGraph/Twitter metadata added to client.
- Contract signature image capped to a compact strip.
