# Development log — Meninges Labs

Cumulative progress document. Verify items before marking them complete.

## Project status

- **Current phase:** Phase 14 — production hardening (live at app.meningeslabs.com and admin.meningeslabs.com)
- **Overall completion estimate:** ~95% of the specified surface; Razorpay live mode and legal sign-off still pending
- **Branch:** `main`
- **Latest verified commit:** `f92875c` — paper signature photo + lazy-loaded Supabase on login
- **Latest verified deployment:** client `https://app.meningeslabs.com` (deployment `meningeslabs-client-cp7c4un62`) · admin `https://admin.meningeslabs.com` (deployment `meningeslabs-admin-1r0018jc9`)
- **GitHub push:** working — pushing to `meningeslabs/client-app` as `shaikaakif` (GitHub push protection blocked one commit that leaked a Supabase secret in `.env.example`; removed before push)
- **Verified (2026-12-01):** `npx tsc --noEmit` 0 for both apps · `npx vitest run` 23/23 · both production builds 0 · Lighthouse accessibility 100 on `/auth/login`

## Recent changes (2026-12-01)

- Legal pages finalised: production Terms (17 sections) and Privacy Policy (15 sections), no review banner, correct `app.meningeslabs.com` domain.
- Mira: image attachments (camera/upload, downscaled in the browser, stored in the private `images` bucket, read by `deepseek-flash` vision), staged progress text, page context sent with each message.
- Contract signing: optional paper-signature photo, camera capture, server-side vision verification, stored path recorded in `audit_metadata`; electronic session signature remains the legal method.
- Login page is now static (`○ /auth/login`), reads `next`/`error` client-side, and loads Supabase only on click.
- Verified: storage upload/delete with the service role works; DeepSeek vision returns the expected JSON for a signature image.

Legend: `[x]` completed and verified · `[~]` implemented, not verified against live services · `[!]` blocked · `[ ]` not started

## Phase tracker

### Phase 1 — Foundation
- [x] Repository inspection (empty except brand assets)
- [x] Monorepo: `apps/client`, `apps/admin`, `packages/ui`, `packages/db`
- [x] Strict TypeScript + Next.js 15 + Tailwind v4 foundation
- [x] Design tokens and reusable UI primitives
- [x] Responsive app shells, mobile bottom navigation, desktop sidebar
- [x] Environment example and local development configuration

### Phase 2 — Authentication
- [~] Supabase Auth integration (server/browser clients, middleware refresh)
- [~] Google OAuth button and redirect
- [~] Email magic-link authentication
- [~] Callback + onboarding routing
- [~] Protected routes and session refresh
- [~] Client membership resolution
- [ ] Live OAuth/email verification (blocked: no credentials)

### Phase 3 — Onboarding
- [~] First-login workspace creation
- [~] Profile/business setup
- [~] Invitation and unclaimed-offer association
- [ ] Live duplicate-prevention test (blocked: no database)

### Phase 4 — Dashboard
- [x] Greeting adapted to IST
- [x] Real-data summary cards
- [x] Projects overview
- [x] Recent activity from notifications
- [x] Upcoming payments
- [x] Responsive layout/loading/error states

### Phase 5 — Projects
- [x] Project listing and working filters
- [x] Project detail with type-aware sections
- [x] AI agent metrics and call history UI
- [x] Website/software/automation/digital service views
- [x] Payments, offer, subscription and support panels

### Phase 6 — Offers
- [x] Offer listing and filters
- [x] Offer detail with scope, deliverables, features, exclusions
- [x] Pricing + GST presentation
- [x] Offer expiry states
- [x] Server-side offer acceptance
- [x] Revision policy display

### Phase 7 — Contracts
- [x] Contract template + configurable terms
- [x] Admin offer/contract builder
- [x] Contract document reader with contents and progress
- [x] Explicit dual consent
- [x] Server-authoritative signature + version/hash binding
- [x] Inserted company signature image, clearly distinguished
- [~] Orderly execution flow (implemented; live test pending)
- [x] Audit trail with hash chaining
- [x] PDF generation (on demand, authorized)
- [x] Payment gate (server-enforced)
- [ ] Device biometric/WebAuthn signing (documented limitation, intentionally not fabricated)
- [!] Legal review of template (external requirement)

### Phase 8 — Billing & payments
- [x] Billing summary, pending payments, history, subscriptions
- [x] Razorpay order creation route
- [x] Server-side checkout verification
- [x] Webhook signature + idempotency records
- [x] Idempotent settlement path
- [x] Project/subscription transitions on verified payment
- [~] Razorpay test-mode end-to-end (blocked: no credentials)
- [ ] Persisted invoices/receipts (download not implemented)

### Phase 9 — Notifications
- [x] Real notification list from DB
- [x] Unread/read handling (server actions)
- [x] Mark all read
- [x] Related navigation
- [x] Empty/loading/error coverage

### Phase 10 — Settings
- [x] Settings overview
- [x] Profile/business update
- [x] Security/session information and global sign-out
- [x] Notification preferences
- [x] Privacy Policy draft
- [x] Terms & Conditions draft
- [x] Support page (configurable contact)
- [x] About page

### Phase 11 — PWA
- [x] Manifest + installable icons
- [x] Versioned service worker, static caching, offline fallback
- [x] Install prompt with cooldown and iOS guidance
- [x] Standalone detection
- [x] Sensitive/API routes excluded from caching
- [ ] Live install test on iOS/Android/desktop
- [ ] Lighthouse PWA audit

### Phase 12 — Backend & security
- [x] Full schema migration with enums, FKs, checks, indexes
- [x] RLS on all client tables
- [x] Client write denial for commercial/payment records
- [x] Immutability triggers for executed contracts/signatures/audit
- [x] Server-side authorization on every sensitive action
- [x] Webhook signature/event uniqueness
- [x] Service-role key server-only
- [ ] Live RLS cross-client tests (blocked: no database)
- [ ] CSP, rate limiting, monitoring (pending)

### Phase 13 — Quality assurance
- [x] TypeScript passes for both apps
- [x] Production builds pass for both apps
- [x] 13 unit tests pass (money, contract hash, signatures, redirect safety)
- [~] Contract workflow UI verified by build/typecheck, not live end-to-end
- [ ] Auth/payment/contract integration tests against staging
- [ ] Responsive manual verification at specified widths
- [ ] Accessibility audit (keyboard/screen reader)
- [ ] Performance/Lighthouse audit

### Phase 14 — GitHub & deployment
- [x] Repository initialised and committed locally (`faa8fd7`)
- [x] Origin configured: `https://github.com/meningeslabs/client-app`
- [!] Pushed to remote — blocked: HTTP 403, no permission for this account
- [ ] Vercel client project + `app.meningeslabs.com`
- [ ] Vercel admin project + `admin.meningeslabs.com`
- [ ] Production env vars and callbacks
- [ ] Production build/deployment verification

### Phase 15 — Sarvam Voice Agents
- [x] Provider API verified against docs (deployments, interactions, signed webhook)
- [x] Server-side API client, normalisation, summaries and analytics
- [x] Signed, replay-safe, idempotent webhook (`/api/webhooks/sarvam`)
- [x] Admin agent/client/project mapping, sync, import and `/calls` pages
- [x] Migration for transcript/summary/masked-contact columns
- [x] Unit tests for signatures, normalisation, masking and analytics
- [ ] Live webhook delivery and interaction import (needs Sarvam credentials/workspace)

## Change history

### 2026-11-29 — Sarvam Voice Agents integration
- Verified Sarvam Voice Agents API against official docs (deployments, analytics interactions, signed webhook payload).
- Rebuilt `packages/db/src/sarvam.ts` as a real server client: `X-API-Key` auth, deployment listing, interaction listing with transcripts, documented payload normalisation, constant-time HMAC verification with a 5-minute replay window, deterministic summaries and analytics maths.
- Added `packages/db/src/sarvam-webhook.ts` and admin `POST /api/webhooks/sarvam`; the client route now delegates to the same handler. Verification happens on the raw body before JSON parsing.
- Ingestion de-duplicates on `interaction_id` through `webhook_events`, resolves agents by `app_id` then `deployment_id`, and stores masked contact details only.
- Added admin API routes: `/api/sarvam/sync`, `/api/sarvam/import`, `/api/sarvam/analytics`, `/api/sarvam/calls/[id]`, all guarded by `requireAdmin` with JSON 401s.
- Added admin `/calls` and `/calls/[id]`: analytics, agent/client/project mapping, deployment sync, call import, recent calls and transcript view.
- Added migration `20261129000200_sarvam_calls.sql` (direction, language, transcript, summary, masked contact) plus a client/start index.
- Added 10 unit tests for signature verification, normalisation, masking and analytics; total 23 tests.
- Verified locally: typecheck (client + admin) ✅, 23 tests ✅, both production builds ✅.
- **Not verified:** live Sarvam workspace calls/imports and webhook delivery (no credentials), Supabase migration application, Vercel deployment.

### 2026-11-29 — Initial implementation
- Created monorepo and design system matching the supplied palette and typography direction.
- Built client routes: landing, login, callback, verify, onboarding, dashboard, projects, project detail, offers, offer detail, billing, billing detail, notifications, settings and legal pages.
- Implemented passwordless/Google auth, workspace onboarding and invitation/offer linking.
- Added SQL schema with RLS, indexes, immutability and audit infrastructure.
- Implemented offer acceptance, versioned contract publication, full agreement reader, dual consent, electronic signature record, hash binding, audit chain, payment gate, authorized PDF generation.
- Implemented Razorpay order/verify/webhook architecture with idempotent settlement.
- Built admin portal foundation: restricted login, dashboard, offers, offer builder, contract publication/review, clients/invitations.
- Added PWA manifest, service worker, offline page and install prompt.
- Added README, context file, legal review checklist and unit tests.
- Verified locally: typecheck ✅, 13 tests ✅, client build ✅, admin build ✅.
- Verified runtime smoke (production client build, no Supabase env): `/`, `/auth/login` and `/settings/privacy` return 200; `/dashboard` redirects to `/auth/login?next=/dashboard`; login displays the missing-configuration notice.
- Created local commit `faa8fd7` and configured origin `https://github.com/meningeslabs/client-app`.
- **Not verified:** Supabase RLS/auth, Razorpay test mode, Sarvam webhook, Vercel deploy, GitHub push.
- Push attempted and blocked: remote returned HTTP 403 (permission denied for this GitHub account). No successful push is claimed.

## Known blockers
- Supabase project URL is known (`https://ijfpigeeqcnffsntwqhs.supabase.co`); anon key and service role key are not configured in the apps.
- Razorpay test/live keys and webhook secret not provided.
- Sarvam API key, org id, workspace id and webhook signing secret not provided.
- Google OAuth credentials not provided.
- GitHub/Vercel access not available in this environment.
- No legal review of agreement clauses or policies.

## Next development tasks
1. Apply migration to a staging Supabase project; run cross-client RLS tests.
2. Configure Google/email auth and test callback/onboarding/invitation claim.
3. Run Razorpay test-mode payment + webhook retry/idempotency test.
4. Configure company details and publish a test agreement end-to-end.
5. Add Sarvam credentials, create a signed webhook config in Sarvam, point it at `/api/webhooks/sarvam`, and verify a real call + import.
6. Add admin project milestone/status management, persisted PDFs, invoices.
7. Add CSP + rate limiting; run accessibility and performance audits.
8. Commit and push verified changes; create both Vercel projects and verify domains.

## 2026-12-02 - Audit remediation batch 1

- safe-next: reject backslashes (open redirect) in client and admin; regression asserts added.
- Permissions-Policy: camera=(self) so paper-signature capture can call getUserMedia.
- Payments: reuse the open Razorpay order, record every order id, reconcile superseded orders, refuse to re-settle refunded payments, and claim settlement with a conditional update so verify plus webhook cannot double-extend a subscription.
- Offers: project is created before acceptance, 23505 recovers the concurrent project, so a retry no longer dead-ends the client.
- Admin: deleteClient is blocked while offers, contracts, payments, projects or call_logs exist.
- Admin: updateOfferConfig rejects non-finite pricing (NaN bypassed every range check).
- Sarvam webhook: raw phone number is never persisted; a stale processing claim is reclaimed after 10 minutes.
- PWA: start_url /dashboard, service worker navigation timeout (v4), Razorpay script load retries after failure.
- Migration 20261202000100 (NOT APPLIED): contract immutability beyond executed status, agents(deployment_id) index, one owned workspace per user.

Verified: tsc 0 on both apps, vitest 23/23, client and admin production builds compile.

## 2026-12-02 - Voice-agent positioning, Razorpay env, admin login speed

- Public homepage rewritten for the voice-agent business: hero, six voice solutions, six industries, four-step process, language coverage with an explicit caveat, demo CTAs. All public pricing, GST wording and the generic website/software/automation services are gone. Authenticated offers, contracts and payments are untouched.
- Razorpay NEXT_PUBLIC_RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET are now set on the Vercel client project for production, preview and development.
- Admin /login is a static page served from the CDN, and middleware no longer runs on /login or /auth. Cold 5s load is now ~0.3s warm (x-vercel-cache HIT).

Verified: tsc 0 both apps, both production builds compile, homepage returns 200 with no rupee amounts or pricing cards, admin login returns x-vercel-cache HIT.

## 2026-12-02 - Public homepage: sign-in only, actual logo lockup

- Removed every "Book a demo" and "See this live" CTA; the only public action is Client sign in, pointing at /auth/login.
- Header and footer now render the orange monogram in a circle plus a serif wordmark instead of the flat rectangular lockup image.
- Bottom section copy no longer asks for a discovery call; it points at the workspace and phone.

Verified: tsc 0, client build compiles, live HTML contains no "Book a demo" / "See this live", monogram and /auth/login present.

## 2026-12-02 - Launch hardening: signing errors, Mira removed, subscription lapse

- Signing: `signContract` now checks the contract update result and returns a specific error (including the current status and a reference id) instead of silently leaving the agreement unexecuted when the write matches no rows or fails.
- Mira removed entirely: dock component, loader, `/api/mira` route and `lib/mira.ts` deleted, `DEEPSEEK_API_KEY` dropped from `.env.example`. Admin `/api/mira` now returns 404.
- Subscription lapse: new `GET /api/cron/subscriptions` (bearer `CRON_SECRET`, 401 otherwise) marks subscriptions past `expiry_date` as expired, pauses the linked agent, notifies the client and audits the change. Scheduled daily at 02:00 in `apps/admin/vercel.json`. Renewal in `packages/db/src/payments.ts` reactivates a paused agent.
- Client delete verified end to end against production data with a throwaway client (created with a notification and an invitation, then deleted through the same order the action uses).

Verified: tsc 0 both apps, both builds compile, cron returns 401 without the secret and 200 `{"ok":true,"expired":0}` with it, admin `/api/mira` 404, both login pages 200, live Razorpay key pair created a 100-paise order (`order_U7EVBMxm68kY2T`).
