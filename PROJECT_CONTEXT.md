# PROJECT_CONTEXT

Concise working context for coding agents. Detailed setup lives in `README.md`; progress lives in `CHANGES.md`.

## Objective

Client portal at `app.meninges.com` + internal admin at `admin.meninges.com` for Meninges Labs projects, offers, contracts/e-signature, payments, billing and service subscriptions. Mobile-first, secure, production-oriented.

## Architecture

- npm workspaces monorepo. `apps/client`, `apps/admin`, `packages/ui`, `packages/db`.
- Next.js 15 App Router, React 19, strict TS, Tailwind v4, local shadcn-style components, Lucide, Motion, pdf-lib, Vitest.
- Supabase Postgres + Auth + RLS. Client reads via anon/RLS; privileged writes via service role after `getClientContext`/`requireAdmin` checks. Admin server actions always `requireAdminSession()`.
- Razorpay: server order creation, HMAC checkout verification, signed raw-body webhooks, unique webhook events, idempotent settlement.
- Sarvam: inbound webhook normalisation and call-log ingestion only; no outbound API (undocumented).
- Deployment: two Vercel projects, root dirs `apps/client` / `apps/admin`, domains above.

## Key paths

- `supabase/migrations/20261129000100_initial_schema.sql` — schema, RLS, triggers, indexes.
- `packages/db/src/server.ts` — Supabase server/admin clients, `getClientContext`, `requireAdmin`, hashes, company details, audit/notification helpers.
- `packages/db/src/contract.ts` — contract config defaults, deterministic snapshot builder, canonical JSON.
- `packages/db/src/money.ts` — integer paise, GST/advance calculations.
- `packages/db/src/payments.ts` — Razorpay orders/payment fetch/settlement.
- `packages/db/src/signatures.ts` — Razorpay signature verification.
- `apps/client/app/(app)/offers/actions.ts` — offer accept, contract viewed/sign actions, recharge creation.
- `apps/client/app/api/payments/create|verify`, `app/api/webhooks/razorpay|sarvam` — payment and webhook boundaries.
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
- Production domain only `app.meninges.com` (client) and `admin.meninges.com` (admin); localhost only for dev.

## Current verification

`npm run typecheck` ✅, `npm run test` (13) ✅, `npm run build:client` ✅, `npm run build:admin` ✅ on 2026-11-29. Live auth/RLS/payments/Sarvam/deployment not verified (no credentials).

## Known gaps

WebAuthn; persisted PDFs/invoices; admin project status/milestone management; client team invitation UI; CSP/rate limiting; Google/Razorpay/Sarvam live tests; legal review; GitHub push/Vercel deploy. See README §14.

## Environment

See `.env.example`. Company contract fields required before publishing. First admin inserted manually into `admin_users`.
