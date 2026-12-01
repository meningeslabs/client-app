-- Performance indexes for the query patterns the apps actually issue.
-- NOT APPLIED YET: review, then run in the Supabase SQL editor or via `supabase db push`.
-- Every index below backs a WHERE/ORDER BY that a page or route handler runs on
-- every navigation; none of them change row data or RLS.

-- Layout: unread notification count on every authenticated page.
create index if not exists notifications_client_unread_idx
  on public.notifications (client_id, read_at)
  where read_at is null;

-- Notifications page: newest first, per client.
create index if not exists notifications_client_created_idx
  on public.notifications (client_id, created_at desc);

-- Membership lookup: every request resolves the caller's client by user_id.
create index if not exists client_members_user_idx
  on public.client_members (user_id, created_at);

-- Client dashboard lists.
create index if not exists projects_client_created_idx
  on public.projects (client_id, created_at desc);

create index if not exists offers_client_created_idx
  on public.offers (client_id, created_at desc);

create index if not exists offers_client_status_idx
  on public.offers (client_id, status);

-- Billing history and admin call lists.
create index if not exists payments_client_created_idx
  on public.payments (client_id, created_at desc);

create index if not exists call_logs_client_start_idx
  on public.call_logs (client_id, start_time desc);

create index if not exists call_logs_agent_start_idx
  on public.call_logs (agent_id, start_time desc);

-- Admin audit trail reads.
create index if not exists audit_logs_client_created_idx
  on public.audit_logs (client_id, created_at desc);

-- Contract lookup by offer (signing flow) and by client.
create index if not exists contracts_offer_idx
  on public.contracts (offer_id);

create index if not exists contracts_client_created_idx
  on public.contracts (client_id, created_at desc);
