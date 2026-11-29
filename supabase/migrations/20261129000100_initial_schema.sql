-- ===========================================================================
-- Meninges Labs Client Portal — initial schema
-- Postgres / Supabase. Run with `supabase db push` or the SQL editor.
-- ===========================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.project_type as enum
  ('ai_agent', 'website', 'software', 'automation', 'digital_service', 'other');

create type public.project_status as enum
  ('offer_pending', 'contract_pending', 'awaiting_advance', 'in_progress',
   'under_review', 'ready_for_handover', 'awaiting_balance', 'active',
   'completed', 'paused', 'cancelled');

create type public.offer_status as enum
  ('draft', 'sent', 'viewed', 'accepted', 'expired', 'cancelled');

create type public.contract_status as enum
  ('draft', 'published', 'viewed', 'awaiting_signature', 'partially_signed',
   'executed', 'expired', 'cancelled');

create type public.payment_type as enum ('advance', 'balance', 'recharge', 'other');
create type public.payment_status as enum
  ('pending', 'processing', 'successful', 'failed', 'refunded', 'cancelled');
create type public.client_role as enum ('owner', 'admin', 'member');
create type public.admin_role as enum ('super_admin', 'admin', 'viewer');
create type public.agent_status as enum
  ('provisioning', 'active', 'paused', 'expired', 'cancelled');
create type public.subscription_status as enum
  ('active', 'renewal_due', 'grace_period', 'expired', 'paused', 'cancelled');
create type public.call_status as enum
  ('answered', 'unanswered', 'failed', 'abandoned', 'voicemail');
create type public.webhook_status as enum
  ('received', 'processing', 'processed', 'failed', 'skipped');
create type public.signature_role as enum ('provider', 'client');

-- ---------------------------------------------------------------------------
-- Core identity
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  avatar_url text,
  phone text,
  notification_preferences jsonb not null default
    '{"project_updates": true, "offers": true, "payments": true, "service_renewals": true}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  business_name text not null check (length(trim(business_name)) > 0),
  business_type text,
  industry text,
  website text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.client_members (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.client_role not null default 'owner',
  created_at timestamptz not null default now(),
  unique (client_id, user_id)
);

create table public.admin_users (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.admin_role not null default 'admin',
  created_at timestamptz not null default now()
);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  email text not null,
  role public.client_role not null default 'member',
  token text not null unique default encode(gen_random_bytes(24), 'hex'),
  expires_at timestamptz not null default now() + interval '14 days',
  accepted_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Offers
-- ---------------------------------------------------------------------------
create table public.offers (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.clients(id) on delete cascade,
  invited_email text,
  created_by uuid references auth.users(id) on delete set null,
  title text not null,
  reference text not null unique,
  description text,
  scope text,
  deliverables text[] not null default '{}',
  features text[] not null default '{}',
  exclusions text[] not null default '{}',
  timeline text,
  project_type public.project_type not null default 'other',
  amount_paise bigint not null default 0 check (amount_paise >= 0),
  discount_paise bigint not null default 0 check (discount_paise >= 0),
  tax_rate_percent numeric(5,2) not null default 18 check (tax_rate_percent >= 0 and tax_rate_percent <= 100),
  tax_paise bigint not null default 0 check (tax_paise >= 0),
  total_paise bigint not null default 0 check (total_paise >= 0),
  advance_percent integer not null default 50 check (advance_percent between 0 and 100),
  advance_paise bigint not null default 0 check (advance_paise >= 0),
  balance_paise bigint not null default 0 check (balance_paise >= 0),
  monthly_fee_paise bigint check (monthly_fee_paise is null or monthly_fee_paise >= 0),
  revision_rounds integer not null default 2 check (revision_rounds >= 0),
  additional_revision_fee_paise bigint not null default 75000
    check (additional_revision_fee_paise >= 0),
  contract_config jsonb not null default '{}'::jsonb,
  status public.offer_status not null default 'draft',
  expiry_date date,
  sent_at timestamptz,
  viewed_at timestamptz,
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint offer_has_owner check (client_id is not null or invited_email is not null)
);

create table public.offer_items (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid not null references public.offers(id) on delete cascade,
  title text not null,
  description text,
  amount_paise bigint check (amount_paise is null or amount_paise >= 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Contracts
-- ---------------------------------------------------------------------------
create table public.contract_templates (
  id uuid primary key default gen_random_uuid(),
  template_name text not null,
  project_type public.project_type,
  template_version text not null,
  content jsonb not null,
  status text not null default 'draft' check (status in ('draft', 'active', 'retired')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (template_name, template_version)
);

create table public.contracts (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid not null references public.offers(id) on delete restrict,
  client_id uuid not null references public.clients(id) on delete restrict,
  contract_number text not null unique,
  version integer not null default 1 check (version > 0),
  template_key text not null default 'meninges-service-agreement',
  content_snapshot jsonb not null,
  content_hash text not null,
  status public.contract_status not null default 'published',
  created_by uuid references auth.users(id) on delete set null,
  published_at timestamptz,
  executed_at timestamptz,
  pdf_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (offer_id, version)
);

create table public.contract_signatures (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.contracts(id) on delete restrict,
  signer_user_id uuid references auth.users(id) on delete set null,
  signer_name text not null,
  signer_email text not null,
  signer_role public.signature_role not null,
  authentication_method text not null,
  consent_given boolean not null default false,
  consent_timestamp timestamptz,
  signed_at timestamptz not null default now(),
  document_hash text not null,
  signature_reference text,
  audit_metadata jsonb,
  unique (contract_id, signer_role)
);

create table public.contract_audit_events (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.contracts(id) on delete restrict,
  actor_user_id uuid references auth.users(id) on delete set null,
  event_type text not null,
  metadata jsonb,
  event_hash text not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Projects, agents, subscriptions
-- ---------------------------------------------------------------------------
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  offer_id uuid references public.offers(id) on delete set null,
  contract_id uuid references public.contracts(id) on delete set null,
  title text not null,
  description text,
  type public.project_type not null default 'other',
  status public.project_status not null default 'offer_pending',
  progress integer not null default 0 check (progress between 0 and 100),
  start_date date,
  target_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.project_updates (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  content text not null,
  created_by uuid references auth.users(id) on delete set null,
  visible_to_client boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.agents (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  sarvam_agent_id text,
  deployment_id text,
  agent_name text not null,
  status public.agent_status not null default 'provisioning',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (sarvam_agent_id)
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  agent_id uuid not null references public.agents(id) on delete cascade,
  plan_name text,
  amount_paise bigint not null default 0 check (amount_paise >= 0),
  status public.subscription_status not null default 'active',
  start_date date not null default current_date,
  expiry_date date not null,
  renewal_period_days integer not null default 30 check (renewal_period_days > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.call_logs (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  agent_id uuid not null references public.agents(id) on delete cascade,
  call_id text not null unique,
  start_time timestamptz not null,
  end_time timestamptz,
  duration_seconds integer check (duration_seconds is null or duration_seconds >= 0),
  status public.call_status not null default 'unanswered',
  outcome text,
  recording_available boolean not null default false,
  metadata jsonb,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Payments, notifications, audit, webhooks
-- ---------------------------------------------------------------------------
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete restrict,
  project_id uuid references public.projects(id) on delete set null,
  offer_id uuid references public.offers(id) on delete set null,
  subscription_id uuid references public.subscriptions(id) on delete set null,
  payment_type public.payment_type not null,
  amount_paise bigint not null check (amount_paise > 0),
  currency text not null default 'INR' check (currency = 'INR'),
  status public.payment_status not null default 'pending',
  razorpay_order_id text unique,
  razorpay_payment_id text unique,
  receipt text,
  notes jsonb,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  title text not null,
  body text,
  type text not null,
  read_at timestamptz,
  related_entity_type text,
  related_entity_id uuid,
  created_at timestamptz not null default now()
);

create table public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  event_id text not null,
  event_type text not null,
  processing_status public.webhook_status not null default 'received',
  payload jsonb,
  error text,
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (provider, event_id)
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references auth.users(id) on delete set null,
  client_id uuid references public.clients(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text not null,
  metadata jsonb,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------
create index client_members_user_idx on public.client_members (user_id);
create index client_members_client_idx on public.client_members (client_id);
create index invitations_email_idx on public.invitations (lower(email));
create index offers_client_idx on public.offers (client_id, created_at desc);
create index offers_invited_email_idx on public.offers (lower(invited_email)) where invited_email is not null;
create index offer_items_offer_idx on public.offer_items (offer_id, sort_order);
create index contracts_offer_idx on public.contracts (offer_id, version desc);
create index contracts_client_idx on public.contracts (client_id, created_at desc);
create index contract_signatures_contract_idx on public.contract_signatures (contract_id);
create index contract_audit_contract_idx on public.contract_audit_events (contract_id, created_at);
create index projects_client_idx on public.projects (client_id, updated_at desc);
create index project_updates_project_idx on public.project_updates (project_id, created_at desc);
create index agents_client_idx on public.agents (client_id);
create index subscriptions_client_idx on public.subscriptions (client_id, expiry_date);
create index call_logs_client_idx on public.call_logs (client_id, start_time desc);
create index call_logs_agent_idx on public.call_logs (agent_id, start_time desc);
create index payments_client_idx on public.payments (client_id, created_at desc);
create index payments_status_idx on public.payments (client_id, status);
create index notifications_client_idx on public.notifications (client_id, created_at desc);
create index notifications_unread_idx on public.notifications (client_id) where read_at is null;
create index audit_logs_client_idx on public.audit_logs (client_id, created_at desc);
create index webhook_events_provider_idx on public.webhook_events (provider, created_at desc);

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.is_client_member(target_client_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.client_members
    where client_id = target_client_id and user_id = auth.uid()
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (select 1 from public.admin_users where id = auth.uid());
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at before update on public.profiles
for each row execute function public.set_updated_at();
create trigger clients_updated_at before update on public.clients
for each row execute function public.set_updated_at();
create trigger offers_updated_at before update on public.offers
for each row execute function public.set_updated_at();
create trigger contracts_updated_at before update on public.contracts
for each row execute function public.set_updated_at();
create trigger contract_templates_updated_at before update on public.contract_templates
for each row execute function public.set_updated_at();
create trigger projects_updated_at before update on public.projects
for each row execute function public.set_updated_at();
create trigger agents_updated_at before update on public.agents
for each row execute function public.set_updated_at();
create trigger subscriptions_updated_at before update on public.subscriptions
for each row execute function public.set_updated_at();
create trigger payments_updated_at before update on public.payments
for each row execute function public.set_updated_at();

-- Profile row for every auth user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    new.email,
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Signed contracts and their evidence are immutable.
create or replace function public.protect_executed_contract()
returns trigger
language plpgsql
as $$
begin
  if old.status = 'executed' and (
    new.content_snapshot is distinct from old.content_snapshot
    or new.content_hash is distinct from old.content_hash
    or new.version is distinct from old.version
    or new.contract_number is distinct from old.contract_number
  ) then
    raise exception 'Executed contract content is immutable';
  end if;
  return new;
end;
$$;

create trigger contracts_immutable after update on public.contracts
for each row execute function public.protect_executed_contract();

create or replace function public.deny_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'This record is immutable';
end;
$$;

create trigger contract_signatures_immutable
before update or delete on public.contract_signatures
for each row execute function public.deny_mutation();

create trigger contract_audit_immutable
before update or delete on public.contract_audit_events
for each row execute function public.deny_mutation();

create trigger audit_logs_immutable
before update or delete on public.audit_logs
for each row execute function public.deny_mutation();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- Clients can read only their own workspace. All writes to commercial,
-- payment, contract and infrastructure records happen server-side with the
-- service role AFTER an explicit authorization check. There are no client
-- insert/update policies for those tables.
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.clients enable row level security;
alter table public.client_members enable row level security;
alter table public.admin_users enable row level security;
alter table public.invitations enable row level security;
alter table public.offers enable row level security;
alter table public.offer_items enable row level security;
alter table public.contract_templates enable row level security;
alter table public.contracts enable row level security;
alter table public.contract_signatures enable row level security;
alter table public.contract_audit_events enable row level security;
alter table public.projects enable row level security;
alter table public.project_updates enable row level security;
alter table public.agents enable row level security;
alter table public.subscriptions enable row level security;
alter table public.call_logs enable row level security;
alter table public.payments enable row level security;
alter table public.notifications enable row level security;
alter table public.webhook_events enable row level security;
alter table public.audit_logs enable row level security;

create policy "profiles: own read" on public.profiles
for select using (id = auth.uid());
create policy "profiles: own update" on public.profiles
for update using (id = auth.uid()) with check (id = auth.uid());

create policy "clients: member read" on public.clients
for select using (public.is_client_member(id));

create policy "client_members: own membership read" on public.client_members
for select using (user_id = auth.uid() or public.is_client_member(client_id));

create policy "admin_users: self read" on public.admin_users
for select using (id = auth.uid());

create policy "invitations: member read" on public.invitations
for select using (public.is_client_member(client_id));

create policy "offers: member read" on public.offers
for select using (public.is_client_member(client_id));

create policy "offer_items: member read" on public.offer_items
for select using (
  exists (
    select 1 from public.offers o
    where o.id = offer_items.offer_id and public.is_client_member(o.client_id)
  )
);

create policy "contract_templates: authenticated read" on public.contract_templates
for select using (auth.role() = 'authenticated');

create policy "contracts: member read" on public.contracts
for select using (public.is_client_member(client_id));

create policy "contract_signatures: member read" on public.contract_signatures
for select using (
  exists (
    select 1 from public.contracts c
    where c.id = contract_signatures.contract_id and public.is_client_member(c.client_id)
  )
);

create policy "contract_audit: member read" on public.contract_audit_events
for select using (
  exists (
    select 1 from public.contracts c
    where c.id = contract_audit_events.contract_id and public.is_client_member(c.client_id)
  )
);

create policy "projects: member read" on public.projects
for select using (public.is_client_member(client_id));

create policy "project_updates: member read" on public.project_updates
for select using (
  visible_to_client and exists (
    select 1 from public.projects p
    where p.id = project_updates.project_id and public.is_client_member(p.client_id)
  )
);

create policy "agents: member read" on public.agents
for select using (public.is_client_member(client_id));

create policy "subscriptions: member read" on public.subscriptions
for select using (public.is_client_member(client_id));

create policy "call_logs: member read" on public.call_logs
for select using (public.is_client_member(client_id));

create policy "payments: member read" on public.payments
for select using (public.is_client_member(client_id));

create policy "notifications: member read" on public.notifications
for select using (public.is_client_member(client_id));

-- webhook_events and audit_logs: no client policies. Server/service role only.

-- ---------------------------------------------------------------------------
-- Grants (RLS still applies; anon gets nothing sensitive)
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant select on public.clients, public.client_members, public.admin_users,
  public.invitations, public.offers, public.offer_items, public.contract_templates,
  public.contracts, public.contract_signatures, public.contract_audit_events,
  public.projects, public.project_updates, public.agents, public.subscriptions,
  public.call_logs, public.payments, public.notifications to authenticated;

-- ---------------------------------------------------------------------------
-- Commercial uniqueness guards
-- ---------------------------------------------------------------------------
create unique index projects_offer_unique on public.projects (offer_id) where offer_id is not null;
create unique index payments_advance_unique on public.payments (offer_id) where payment_type = 'advance';

-- ---------------------------------------------------------------------------
-- First admin: after creating the user in Supabase Auth, run:
--   insert into public.admin_users (id, role) values ('<auth-user-uuid>', 'super_admin');
-- ---------------------------------------------------------------------------
