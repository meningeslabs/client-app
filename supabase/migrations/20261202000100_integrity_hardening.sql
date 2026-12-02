-- Integrity hardening: contract immutability, Sarvam lookup index, one owned
-- workspace per user. Not applied automatically; review before running.

-- 1. Executed agreements could be reopened: the old trigger only guarded while
--    old.status = 'executed' and never blocked the status change itself, so a
--    contract could be reverted to draft and its snapshot/hash rewritten.
--    Now any signed contract is frozen, and an executed one may only move to
--    'superseded' (never back to an editable state).
create or replace function public.protect_executed_contract()
returns trigger
language plpgsql
as $$
declare
  has_signature boolean;
begin
  select exists (
    select 1 from public.contract_signatures s where s.contract_id = old.id
  ) into has_signature;

  if (old.status = 'executed' or has_signature) and (
    new.content_snapshot is distinct from old.content_snapshot
    or new.content_hash is distinct from old.content_hash
    or new.version is distinct from old.version
    or new.contract_number is distinct from old.contract_number
  ) then
    raise exception 'Executed contract content is immutable';
  end if;

  if old.status = 'executed' and new.status not in ('executed', 'superseded') then
    raise exception 'An executed contract cannot be reopened (attempted %)', new.status;
  end if;

  return new;
end;
$$;

-- 2. Every inbound Sarvam webhook looks an agent up by deployment_id with no
--    index behind it.
create index if not exists agents_deployment_idx
  on public.agents (deployment_id)
  where deployment_id is not null;

-- 3. Onboarding was check-then-insert, so a double submit created two
--    workspaces and the second was invisible forever. One owner per user.
--    Run this first if the index fails:
--      select user_id, count(*) from public.client_members
--      where role = 'owner' group by user_id having count(*) > 1;
create unique index if not exists client_members_one_owner_idx
  on public.client_members (user_id)
  where role = 'owner';
