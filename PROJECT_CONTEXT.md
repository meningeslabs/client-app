# PROJECT_CONTEXT

Concise working context for coding agents. Detailed setup lives in `README.md`; progress lives in `CHANGES.md`.

## Objective

Client portal at `app.meningeslabs.com` + internal admin at `admin.meningeslabs.com` for Meninges Labs projects, offers, contracts/e-signature, payments, billing and service subscriptions. Mobile-first, secure, production-oriented.

## Architecture

- npm workspaces monorepo. `apps/client`, `apps/admin`, `packages/ui`, `packages/db`.
- Next.js 15 App Router, React 19, strict TS, Tailwind v4, local shadcn-style components, Lucide, Motion, pdf-lib, Vitest.
- Supabase Postgres + Auth + RLS. Client reads via anon/RLS; privileged writes via service role after `getClientContext`/`requireAdmin` checks. Admin server actions always `requireAdminSession()`.
- Razorpay: server order creation, HMAC checkout verification, signed raw-body webhooks, unique webhook events, idempotent settlement.
- Sarvam Voice Agents: server client (`X-API-Key`), deployment sync, interaction import, signed webhook ingestion, stored transcripts/summaries, admin `/calls`. No separate backend service.
- Deployment: two Vercel projects, root dirs `apps/client` / `apps/admin`, domains above.

## Key paths

- `supabase/migrations/20261129000100_initial_schema.sql` — schema, RLS, triggers, indexes.
- `supabase/migrations/20261129000200_sarvam_calls.sql` — call direction/language/transcript/summary/masked contact.
- `packages/db/src/server.ts` — Supabase server/admin clients, `getClientContext`, `requireAdmin`, hashes, company details, audit/notification helpers.
- `packages/db/src/contract.ts` — contract config defaults, deterministic snapshot builder, canonical JSON.
- `packages/db/src/money.ts` — integer paise, GST/advance calculations.
- `packages/db/src/payments.ts` — Razorpay orders/payment fetch/settlement.
- `packages/db/src/signatures.ts` — Razorpay signature verification.
- `apps/client/app/(app)/offers/actions.ts` — offer accept, contract viewed/sign actions, recharge creation.
- `apps/client/app/api/payments/create|verify`, `app/api/webhooks/razorpay|sarvam` — payment and webhook boundaries.
- `packages/db/src/sarvam.ts` — Sarvam API client, normalisation, HMAC verification, summaries, analytics.
- `packages/db/src/sarvam-webhook.ts` — shared signed webhook handler (admin + client alias).
- `apps/admin/lib/sarvam-admin.ts`, `apps/admin/app/(admin)/calls` — mapping, sync, import, `/calls` UI.
- `apps/client/lib/contract-pdf.ts` — authorized PDF generation.
- `apps/admin/app/(admin)/actions.ts` — create/update offer, send, publish/supersede agreement.
- `packages/ui/src/styles/globals.css` — design tokens and utilities.

## Core rules

- Money = integer paise; never floats.
- Client payment creation requires accepted offer + latest contract `executed`; balance also requires handover state. Enforced server-side.
- Signatures bind to contract version + SHA-256 of canonical snapshot; server timestamp authoritative; executed content/signatures/audit immutable.
- Company signature image is inserted, not a verified biometric; client method is `authenticated_session`. No WebAuthn claim.
- Publishing requires `COMPANY_LEGAL_NAME`, `COMPANY_ADDRESS`, `COMPANY_JURISDICTION`, `COMPANY_SUPPORT_EMAIL`.
- Never trust browser redirects for payment status. Never expose service-role/Razorpay/Sarvam secrets.
- Production domain only `app.meningeslabs.com` (client) and `admin.meningeslabs.com` (admin); localhost only for dev.

## Current verification

`npm run typecheck` ✅, `npm run test` (23) ✅, `npm run build:client` ✅, `npm run build:admin` ✅ on 2026-11-29. Live auth/RLS/payments/Sarvam/deployment not verified (no credentials).

## Known gaps

WebAuthn; persisted PDFs/invoices; admin project status/milestone management; client team invitation UI; CSP/rate limiting; Google/Razorpay/Sarvam live tests; legal review; GitHub push/Vercel deploy. See README §14.

## Environment

See `.env.example`. Each app reads its own `.env.local` (`apps/client`, `apps/admin`); a root file is not loaded. Company contract fields required before publishing. First admin inserted manually into `admin_users`. Sarvam needs `SARVAM_API_KEY`, `SARVAM_ORG_ID`, `SARVAM_WORKSPACE_ID`, `SARVAM_WEBHOOK_SECRET`.
