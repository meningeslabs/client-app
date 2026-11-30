-- ---------------------------------------------------------------------------
-- Sarvam Voice Agents: call detail fields the webhook and Analytics API return.
-- Existing agents/call_logs/webhook_events tables are reused; only genuinely
-- missing call-detail columns are added.
-- ---------------------------------------------------------------------------

alter table public.call_logs
  add column if not exists direction text check (direction is null or direction in ('inbound', 'outbound')),
  add column if not exists language_name text,
  add column if not exists transcript jsonb,
  add column if not exists summary text,
  add column if not exists user_contact_masked text;

-- Masked contact only: full phone numbers stay out of the database and logs.
comment on column public.call_logs.user_contact_masked is
  'Caller number as masked by Sarvam (e.g. +91******3210). Never store the full number.';

-- Import ranges query by agent and start time; the existing indexes cover this,
-- but analytics month-to-date scans by client across agents benefit from status.
create index if not exists call_logs_client_start_idx
  on public.call_logs (client_id, start_time desc);
