# Meninges Labs — Client Portal & Admin

Production-oriented monorepo for the Meninges Labs client workspace and internal admin portal.

- **Client portal:** https://app.meningeslabs.com
- **Admin portal:** https://admin.meningeslabs.com
- **Repository:** https://github.com/meningeslabs/client-app

> Current status: the application builds and its core money, contract and signature logic is unit-tested. Authentication, RLS and live payments are implemented but **not yet verified against real Supabase/Razorpay credentials** in this environment. See [Known limitations](#known-limitations).

---

## 1. Product overview

The client portal lets each business:

- sign in with Google or a passwordless email link;
- create its workspace on first sign-in;
- review offers, scope, pricing, GST, revision limits and timelines;
- read, consent to and electronically sign a versioned project agreement;
- pay the advance only after the agreement is executed;
- follow projects, AI-agent metrics, billing, subscriptions and notifications;
- install the workspace as a PWA and read public legal/support pages.

The admin portal lets Meninges Labs:

- see clients, projects and agreements awaiting signature;
- invite client sign-in emails;
- create offers with pricing, deliverables, revision policy and contract terms;
- publish hashed agreement versions that insert the company signature image;
- review signatures, hashes and the append-only audit trail.

It deliberately does **not** expose admin routes to clients or allow clients to write commercial, payment, contract or infrastructure records directly.

---

## 2. Architecture

```
meninges-labs/
├─ apps/
│  ├─ client/          Next.js client portal (app.meningeslabs.com)
│  └─ admin/           Next.js admin portal (admin.meningeslabs.com)
├─ packages/
│  ├─ ui/              design tokens, primitives, graphics (shadcn-style local components)
│  └─ db/              Supabase clients, schema types, money, contract, payments, Sarvam mapping
├─ supabase/
│  └─ migrations/      full schema, RLS, indexes, immutability triggers
├─ tests/              Vitest unit tests (money, contracts, signatures, redirect safety)
├─ README.md
├─ CHANGES.md          development tracker
├─ PROJECT_CONTEXT.md  concise working context
└─ .env.example
```

Decision: one repository, two separate Next.js applications with independent layouts, routes and deployment roots. They share the database, design system, auth infrastructure and business logic. This preserves a single codebase without mixing client and admin interfaces.

### Stack

- Next.js 15 (App Router), React 19, strict TypeScript
- Tailwind CSS v4 with CSS-first design tokens
- Local shadcn-style primitives + Lucide icons
- Motion for the install prompt and micro-interactions (CSS for the rest)
- Supabase Postgres, Auth, Row Level Security
- Razorpay server-side orders, checkout verification and webhooks
- `pdf-lib` for executed/draft agreement PDFs
- Vitest for critical logic tests

Money is stored as integer **paise** (`bigint`) everywhere. No floating-point money.

---

## 3. Installation

Requirements: Node.js 20.9+ and npm 10+.

```bash
npm install
cp .env.example .env.local   # then fill values
npm run dev:client           # http://localhost:3000
npm run dev:admin            # http://localhost:3001
```

Root scripts:

```bash
npm run typecheck   # both apps
npm run test        # vitest
npm run build:client
npm run build:admin
npm run build       # both
```

---

## 4. Environment variables

Copy `.env.example` to `.env.local` **inside each app** (`apps/client/.env.local` and `apps/admin/.env.local`). Next.js only reads env files from the app directory that owns `next.config.ts`; a single file at the repo root is not loaded. On Vercel, set them per project.

| Variable | Public? | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | Public | Canonical client origin. Production: `https://app.meningeslabs.com`; development: `http://localhost:3000`. |
| `NEXT_PUBLIC_ADMIN_URL` | Public | Admin origin. Production: `https://admin.meningeslabs.com`; development: `http://localhost:3001`. |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase project URL. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Supabase anon key (RLS protects data). |
| `SUPABASE_SERVICE_ROLE_KEY` | **Secret** | Server-only privileged writes after authorization. Never prefix with `NEXT_PUBLIC_`. |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Public | Razorpay key id used by checkout. |
| `RAZORPAY_KEY_SECRET` | **Secret** | Server order creation and checkout signature verification. |
| `RAZORPAY_WEBHOOK_SECRET` | **Secret** | Raw-body webhook signature verification. |
| `SARVAM_API_KEY` | **Secret** | Voice Agents API key, sent as `X-API-Key`. Server-only. |
| `SARVAM_ORG_ID` | Server config | Sarvam organization id (Voice Agents base paths). |
| `SARVAM_WORKSPACE_ID` | Server config | Sarvam workspace id. |
| `SARVAM_WEBHOOK_SECRET` | **Secret** | HMAC signing secret from the Sarvam webhook config. Without it every delivery is rejected. |
| `EMAIL_PROVIDER_API_KEY`, `EMAIL_FROM` | **Secret** / config | Reserved for transactional email. Supabase Auth sends its own auth emails. |
| `COMPANY_LEGAL_NAME` | Server config | Contract party name. Required before publishing. |
| `COMPANY_ADDRESS` | Server config | Registered/contract address. Required before publishing. |
| `COMPANY_GSTIN` | Server config | Printed when supplied. |
| `COMPANY_JURISDICTION` | Server config | Governing jurisdiction. Required before publishing. |
| `COMPANY_SUPPORT_EMAIL` | Server config | Printed on contracts and support page. Required before publishing. |
| `COMPANY_SUPPORT_PHONE` | Server config | Optional support phone. |
| `COMPANY_SIGNATORY_NAME` | Server config | Name printed under the inserted company signature image. |

Never commit `.env.local` or any secret. `.gitignore` already excludes them.

---

## 5. Supabase setup

1. Create a Supabase project.
2. Apply the migration:

```bash
supabase link --project-ref <ref>
supabase db push
# or paste supabase/migrations/20261129000100_initial_schema.sql and then
# 20261129000200_sarvam_calls.sql in the SQL editor, in that order
```

The migration creates all tables, enums, indexes, triggers, RLS policies and grants, including:

- `profiles`, `clients`, `client_members`, `invitations`, `admin_users`
- `offers`, `offer_items`, `contracts`, `contract_signatures`, `contract_audit_events`, `contract_templates`
- `projects`, `project_updates`, `agents`, `subscriptions`, `call_logs`
- `payments`, `notifications`, `webhook_events`, `audit_logs`

Client RLS is read-only for commercial data. Clients can read only records belonging to a `client_members` row for `auth.uid()`. Clients cannot insert or update offers, projects, payments, contracts, signatures, subscriptions, agents or call logs. Notification reads are server actions using the service role. Signed contracts, signatures and audit events are protected by immutability triggers.

### First administrator

Create the admin user in Supabase Auth, then:

```sql
insert into public.admin_users (id, role)
values ('<auth-user-uuid>', 'super_admin');
```

Admin access is checked server-side on every page and action (`requireAdmin`). Middleware only provides a fast redirect; it is not the authorization boundary.

### Auth configuration

- Enable **Google** provider (client ID/secret from Google Cloud).
- Enable **Email** provider. The portal uses magic links (`signInWithOtp`), not passwords.
- Redirect allow list:
  - `http://localhost:3000/auth/callback`
  - `http://localhost:3001/auth/callback`
  - `https://app.meningeslabs.com/auth/callback`
  - `https://admin.meningeslabs.com/auth/callback`
- Email template should use `{{ .ConfirmationURL }}`.
- Google OAuth authorised redirect URI is Supabase's callback (`https://<project-ref>.supabase.co/auth/v1/callback`), configured in Google Cloud.

After first sign-in, the client completes onboarding. Existing invitations or unclaimed offers addressed to the same email are linked; a new client is created only when no invitation exists. This avoids duplicate business accounts.

---

## 6. Razorpay setup

1. Add test/live key id and secret to the environment.
2. Set the webhook URL to `https://app.meningeslabs.com/api/webhooks/razorpay` and subscribe to `payment.captured`, `payment.failed`, `order.paid`, `refund.processed`.
3. Copy the webhook secret to `RAZORPAY_WEBHOOK_SECRET`.

Flow:

```
offer accepted → contract signed (server-verified) → POST /api/payments/create
→ Razorpay order stored (pending/processing) → checkout
→ POST /api/payments/verify (HMAC + Razorpay payment fetched server-side)
→ settleVerifiedPayment → project status updated → notification + audit
```

Webhook path verifies the raw-body HMAC, records `webhook_events` with a unique `(provider,event_id)`, and makes settlement idempotent. A browser redirect never marks a payment successful. Amounts in paise are compared to the local payment before settlement. The advance payment is blocked on the server unless the latest agreement is `executed` and the offer is accepted. Balance payment additionally requires the project to be at handover/balance stage.

No live Razorpay call was made during this build. Use Razorpay test mode before collecting real money.

---

## 7. Offers, contracts and e-signature

Workflow:

```
Offer → scope/pricing/revisions → contract published (version + SHA-256 hash)
→ client reviews full document → explicit consent ×2 → signed
→ provider signature record + client signature record → executed
→ advance payment unlocked → verified payment → project in progress
```

Key rules:

- The contract snapshot is generated server-side from the offer + `contract_config` and hashed with canonical JSON. The signature is bound to that hash and version.
- The authoritative signing timestamp is generated on the server. Display times use `Asia/Kolkata`.
- The company signature is an **inserted image** (`public/assets/meninges-signature.jpeg`) and is recorded as `authentication_method = inserted_signature_image`, distinct from the client's `authenticated_session` signature.
- Only the client can create its signature, through an authenticated server action. Signed contract content is immutable by trigger; signatures and audit events cannot be updated or deleted.
- Contract auditing is append-only with hash chaining.
- PDFs are generated on demand at `/api/contracts/[id]/pdf`, require membership, are sent with `Cache-Control: private, no-store`, and include the content hash and signature record. Drafts carry a preview watermark.
- Publishing requires `COMPANY_LEGAL_NAME`, `COMPANY_ADDRESS`, `COMPANY_JURISDICTION` and `COMPANY_SUPPORT_EMAIL`; publishing is refused otherwise.
- A new published version cancels an unsigned earlier version. An executed agreement can never be overwritten.

**Biometrics / WebAuthn are not implemented.** The client signs through an authenticated session with explicit consent; the UI does not claim a device biometric occurred. If stronger identity evidence is required, integrate a reviewed e-signature/WebAuthn flow. See `docs/legal-review-checklist.md`.

### Contract flexibility (admin)

The admin offer builder configures: scope, deliverables, features, exclusions, timeline, pricing, discount, GST, advance/balance, monthly fee, revision rounds, additional revision rate, revision definition/submission, out-of-scope policy, maintenance, support scope/availability, usage limits, suspension, cancellation, acceptance criteria, IP, third-party dependencies, delivery conditions, confidentiality, data handling, obligations, refunds, liability, dispute resolution, governing law, communication and special terms.

---

## 8. Sarvam Voice Agents integration

All Sarvam work runs inside the existing Next.js apps on Vercel and writes to the existing Supabase
tables. There is no separate backend service, database or queue. Provider documentation was verified
on 2026-11-29 against `https://docs.sarvam.ai/voice-agents/api`.

Server modules:

- `packages/db/src/sarvam.ts`: API client (`X-API-Key`), payload normalisation, HMAC verification,
  deterministic call summaries, analytics maths.
- `packages/db/src/sarvam-webhook.ts`: shared webhook handler used by both apps.
- `apps/admin/lib/sarvam-admin.ts`: deployment sync, interaction import, analytics queries.

Endpoints:

| Endpoint | Auth | Purpose |
| --- | --- | --- |
| `POST /api/webhooks/sarvam` | HMAC (`Sarvam-Signature` + `Sarvam-Timestamp`) | Ingest a finished call: verify, de-duplicate by `interaction_id`, resolve the agent by `app_id` then `deployment_id`, upsert `call_logs`. |
| `POST /api/sarvam/sync` | Admin session | List Sarvam deployments and attach them to already-mapped agents. |
| `POST /api/sarvam/import` | Admin session | Pull one agent's interactions (`include_transcript=true`) into `call_logs`. |
| `GET /api/sarvam/analytics` | Admin session | Call totals, answer rate, talk time and per-agent splits from `call_logs`. |
| `GET /api/sarvam/calls/[id]` | Admin session | One call with summary, transcript and provider metadata. |

The client app keeps `POST /api/webhooks/sarvam` as a compatibility alias; new Sarvam deployments
should point at `https://admin.meningeslabs.com/api/webhooks/sarvam` (or whichever admin domain is live).

Security and data handling:

- Signature is HMAC-SHA256 over `<timestamp>.<raw body>`, compared in constant time; deliveries older
  than five minutes are rejected. Unsigned inline-URL webhooks are not accepted.
- No client policy exists on `webhook_events`; ingestion uses the service role only after verification.
- Full caller phone numbers are not stored. `call_logs.user_contact_masked` keeps Sarvam's masked form;
  metadata keeps a hash. Transcripts and summaries stay in Supabase and are readable only through the
  admin app (clients already have RLS `select` on their own `call_logs` rows).
- Summaries are deterministic digests of returned fields (direction, duration, turns, goal, end reason,
  outcome). No LLM summary is generated, so nothing is invented.
- `webhook_events` records every delivery with `processing_status` (`processed` / `skipped` / `failed`)
  and the skip reason, which is the audit trail for unmapped agents.

Admin UI: `/calls` lists recent calls and mapped agents, creates client/project mappings, syncs
deployments and imports calls; `/calls/[id]` shows the summary, transcript and metadata.

Known limits:

- One page of 100 deployments and 100 interactions per import call (Sarvam caps 100 / 1000).
- Analytics reads our own table, capped at 20,000 calls per range.
- No recording download/playback: recordings stay in Sarvam and the UI only shows availability.
- Outbound campaign creation, agent pause/resume and subscription-driven agent control are not
  implemented.
- Nothing here has been exercised against a live Sarvam workspace (no credentials); only signature,
  normalisation and analytics logic are unit-tested.

---

## 9. PWA

- `app/manifest.ts`: name/short name, standalone display, `start_url: /`, scope `/`, warm theme, 192/512 icons (+ maskable), portrait orientation.
- `public/sw.js`: versioned caches; precaches offline page/icons; network-first navigation with offline fallback; cache-first for immutable `_next/static`, icons and assets; bypasses `/api`, `/auth`, `/settings` and third-party Razorpay/Supabase; never caches authenticated HTML.
- `/offline` explains that live project, payment and account data requires a connection.
- Install prompt: captures `beforeinstallprompt`, shows only after 2 visits, respects standalone mode, offers iOS Share → Add to Home Screen guidance, stores dismissal with a 30-day cooldown and never auto-triggers the browser prompt.
- Service worker registers only in production builds over HTTPS.

Generate icons from the supplied monogram: `public/icons/icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, `favicon-32.png`.

---

## 10. Deployment (Vercel + domains)

Create **two Vercel projects** from the same repository:

| Project | Root directory | Domain |
| --- | --- | --- |
| `meningeslabs-client` | `apps/client` | `app.meningeslabs.com` |
| `meningeslabs-admin` | `apps/admin` | `admin.meningeslabs.com` |

For each project:

1. Framework preset: Next.js. Install command from the repository root (`npm ci`) and build (`npm run build -w @meninges/client` or `build -w @meninges/admin`) — enable “Include source files outside the Root Directory” in Vercel.
2. Add the environment variables listed above. All `NEXT_PUBLIC_*` values must use production origins. Server secrets must not be exposed to the browser.
3. Add the custom domain and verify DNS/HTTPS.
4. Add both production callback URLs to Supabase Auth redirects and Google OAuth as described above.
5. Configure the Razorpay webhook URL and secret for production.
6. Redeploy after changing env vars.

Production must not use localhost in `NEXT_PUBLIC_APP_URL`, callbacks, payment redirects, emails or the manifest. Localhost is only for development. No deployment was performed as part of this build because credentials and Vercel/GitHub access were not available.

---

## 11. GitHub workflow

```bash
git init
git remote add origin https://github.com/meningeslabs/client-app
git add .
git commit -m "feat: build client portal, contracts and admin foundation"
git push -u origin main
```

- Commit logical groups with clear messages.
- Never commit `.env.local`, service keys, payment secrets or signature credentials beyond the intended public signature image.
- Do not force-push. Reconcile remote changes before pushing.
- If credentials are unavailable, report the blocker rather than claiming a successful push.

---

## 12. Testing

```bash
npm run typecheck
npm run test
npm run build
```

Current automated tests (13):

- paise conversion and GST/advance calculations, rounding, discount bounds;
- deterministic contract snapshots, version numbering, hash changes on material edits, reviewable defaults;
- Razorpay checkout signature verification and tamper rejection, unconfigured-secret rejection, raw webhook HMAC verification;
- open-redirect protection on auth `next` paths.

Not run automatically (needs live Supabase): RLS cross-client isolation, OAuth/magic-link callback, onboarding invitation claim, Razorpay test-mode checkout/webhook, Sarvam webhook mapping. Use a staging Supabase project and Razorpay test keys. Suggested manual checks:

1. Create two users in two businesses; verify neither can read the other's offer/project/payment/contract by direct URL or API.
2. Attempt a direct PostgREST insert/update on offers/projects/payments/contracts with a client JWT — expect 401/403 or zero rows.
3. Verify signing is rejected until the offer is accepted and the contract is published; verify duplicate signing is a no-op.
4. Verify payment creation is rejected before signing; verify a browser-only success URL does not change payment state; verify webhook retries do not double-settle.
5. Test 320/360/375/390/414/430/768/1024/1280/1440 px, keyboard focus, reduced motion and install/offline behaviour.

---

## 13. Security notes

- Service-role key is only used server-side after session/membership or admin checks.
- RLS is enabled on every table; commercial writes occur through authorized server actions/routes, not the browser.
- Payment status is always verified server-side (signature + Razorpay entity amount/order/status), with webhook idempotency.
- Contract content, signatures and audit events are immutable after execution.
- Auth redirects accept only same-origin absolute paths (`safeNextPath`).
- Security headers: HSTS, nosniff, frame denial, referrer policy, permissions policy.
- Signed PDFs are generated on demand with authorization and `no-store`.
- No secrets in client components; no fake integrations or demo payments.

Still to add for a hardened production launch: a strict Content-Security-Policy (needs nonces for Next and Razorpay), rate limiting on auth/payment endpoints, live RLS tests, email delivery for invitations/notifications, monitoring/alerting, and legal review of templates.

---

## 14. Known limitations

- No live Supabase/Razorpay/Sarvam credentials were provided, so integrations are **not verified end-to-end**; test in sandbox before production.
- WebAuthn/device-biometric signing is intentionally not implemented (no false claim).
- Contract PDFs are generated on demand, not persisted to Supabase Storage; the signed snapshot + hash are the authoritative record.
- Admin cannot yet edit client project status/milestones or download the PDF from the admin domain; project updates must currently be inserted via SQL/back office.
- Client team invitations have no self-service UI; admin can create invitations.
- AI call recordings/transcripts are not exposed; only metadata and outcome.
- Outbound Sarvam deployment control is not implemented; no undocumented endpoint is invented.
- Transactional email beyond Supabase Auth is not wired.
- Content-Security-Policy and rate limiting are pending.
- Legal pages and contract clauses are structured drafts requiring review; no compliance certification is claimed.

---

## 15. Legal and brand

The palette follows the supplied application brief (`#F7F0E6`, `#B84B19`, `#263B59`, `#64748B`); type is licensed via Google Fonts (Fraunces, Instrument Sans, JetBrains Mono). The supplied monogram and signature image are used as brand assets. Do not copy Sarvam or third-party proprietary assets.

See `docs/legal-review-checklist.md` before publishing client agreements.
