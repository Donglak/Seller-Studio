-- Etsy Seller OS — core schema (Release 1.0 foundation)
-- Shared by all six modules. See docs/DATABASE.md.
-- Rules: RLS on every table; frontend never writes subscriptions/credits/billing;
-- credit balance changes only through public.credit_apply() (idempotent ledger).

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- A. Catalog: modules & plans
-- ---------------------------------------------------------------------------
create table public.modules (
  id          uuid primary key default gen_random_uuid(),
  slug        text unique not null,
  code        text unique not null,           -- APP01..APP06
  name        text not null,
  status      text not null default 'planned' check (status in ('active','planned','disabled')),
  sort_order  int  not null default 0,
  created_at  timestamptz not null default now()
);

create table public.plans (
  id                 uuid primary key default gen_random_uuid(),
  code               text unique not null,
  name               text not null,
  price_cents        int  not null check (price_cents >= 0),
  currency           text not null default 'USD',
  interval           text not null check (interval in ('month','year','none')),
  credits_per_period int  not null default 0 check (credits_per_period >= 0), -- granted each monthly cycle
  allows_deep        boolean not null default false,                          -- Deep (Sonnet) reports
  provider_price_id  text,                                                    -- Paddle price id
  active             boolean not null default true,
  created_at         timestamptz not null default now()
);

create table public.plan_modules (
  plan_id   uuid not null references public.plans(id) on delete cascade,
  module_id uuid not null references public.modules(id) on delete cascade,
  primary key (plan_id, module_id)
);

-- ---------------------------------------------------------------------------
-- B. Users & workspaces
-- ---------------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text not null,
  full_name   text,
  avatar_url  text,
  language    text not null default 'en',
  is_admin    boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

create table public.workspaces (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references auth.users(id) on delete cascade,
  name        text not null,
  settings    jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index workspaces_owner_idx on public.workspaces(owner_id);
create trigger workspaces_updated_at before update on public.workspaces
  for each row execute function public.set_updated_at();

create table public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  role         text not null default 'owner' check (role in ('owner','editor','viewer')),
  created_at   timestamptz not null default now(),
  primary key (workspace_id, user_id)
);
create index workspace_members_user_idx on public.workspace_members(user_id);

-- SECURITY DEFINER avoids RLS recursion between workspaces and workspace_members.
create or replace function public.is_workspace_member(p_workspace uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.workspace_members m
    where m.workspace_id = p_workspace and m.user_id = auth.uid()
  );
$$;

-- ---------------------------------------------------------------------------
-- C. Products & research (App 01 now, App 02–06 later)
-- ---------------------------------------------------------------------------
create table public.projects (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  module_id    uuid references public.modules(id),
  title        text not null,
  status       text not null default 'draft',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index projects_workspace_idx on public.projects(workspace_id);
create trigger projects_updated_at before update on public.projects
  for each row execute function public.set_updated_at();

create table public.research_reports (
  id             uuid primary key default gen_random_uuid(),
  project_id     uuid not null references public.projects(id) on delete cascade,
  keyword        text not null,
  category       text,
  depth          text not null default 'lite' check (depth in ('lite','deep')),
  report_json    jsonb not null,
  score          numeric(5,2),
  prompt_version text,
  model          text,
  created_at     timestamptz not null default now()
);
create index research_reports_project_idx on public.research_reports(project_id);

create table public.product_ideas (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.projects(id) on delete cascade,
  report_id   uuid references public.research_reports(id) on delete set null,
  title       text not null,
  keyword     text,
  niche       text,
  score       numeric(5,2),
  data        jsonb not null default '{}'::jsonb,
  is_saved    boolean not null default false,
  created_at  timestamptz not null default now()
);
create index product_ideas_project_idx on public.product_ideas(project_id);

-- ---------------------------------------------------------------------------
-- D. Billing & credits
-- ---------------------------------------------------------------------------
create table public.subscriptions (
  id                       uuid primary key default gen_random_uuid(),
  user_id                  uuid not null references auth.users(id),
  plan_id                  uuid not null references public.plans(id),
  provider                 text not null,              -- 'paddle' | 'internal'
  provider_subscription_id text unique,
  provider_customer_id     text,
  status                   text not null check (status in ('trialing','active','past_due','paused','canceled')),
  current_period_start     timestamptz,
  current_period_end       timestamptz,
  cancel_at_period_end     boolean not null default false,
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now()
);
create index subscriptions_user_idx on public.subscriptions(user_id);
create trigger subscriptions_updated_at before update on public.subscriptions
  for each row execute function public.set_updated_at();

create table public.credit_wallets (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid unique not null references auth.users(id) on delete cascade,
  balance     int  not null default 0 check (balance >= 0),
  updated_at  timestamptz not null default now()
);

create table public.credit_transactions (
  id               uuid primary key default gen_random_uuid(),
  wallet_id        uuid not null references public.credit_wallets(id) on delete cascade,
  amount           int  not null,
  balance_after    int  not null,
  transaction_type text not null check (transaction_type in
                     ('signup_grant','period_grant','reserve','refund','adjustment','purchase')),
  idempotency_key  text unique not null,
  reference_id     uuid,
  description      text,
  created_at       timestamptz not null default now()
);
create index credit_transactions_wallet_idx on public.credit_transactions(wallet_id, created_at desc);

-- Only mutation path for credit balances. Idempotent on p_key: a retried call
-- with the same key returns the current balance and changes nothing.
create or replace function public.credit_apply(
  p_user uuid, p_amount int, p_type text, p_key text,
  p_ref uuid default null, p_desc text default null
) returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_wallet public.credit_wallets;
  v_new    int;
begin
  select * into v_wallet from public.credit_wallets where user_id = p_user for update;
  if not found then
    raise exception 'wallet_not_found' using errcode = 'P0002';
  end if;

  if exists (select 1 from public.credit_transactions where idempotency_key = p_key) then
    return v_wallet.balance;
  end if;

  v_new := v_wallet.balance + p_amount;
  if v_new < 0 then
    raise exception 'insufficient_credits' using errcode = 'P0001';
  end if;

  update public.credit_wallets set balance = v_new, updated_at = now() where id = v_wallet.id;
  insert into public.credit_transactions
    (wallet_id, amount, balance_after, transaction_type, idempotency_key, reference_id, description)
  values (v_wallet.id, p_amount, v_new, p_type, p_key, p_ref, p_desc);
  return v_new;
end $$;

-- Monthly reset (no rollover): sets the balance to the plan allowance.
create or replace function public.credit_reset_period(p_user uuid, p_allowance int, p_key text)
returns int language plpgsql security definer set search_path = '' as $$
declare v_balance int;
begin
  select balance into v_balance from public.credit_wallets where user_id = p_user for update;
  if not found then
    raise exception 'wallet_not_found' using errcode = 'P0002';
  end if;
  return public.credit_apply(p_user, p_allowance - v_balance, 'period_grant', p_key, null, 'period reset');
end $$;

revoke all on function public.credit_apply(uuid,int,text,text,uuid,text) from public, anon, authenticated;
revoke all on function public.credit_reset_period(uuid,int,text) from public, anon, authenticated;
grant execute on function public.credit_apply(uuid,int,text,text,uuid,text) to service_role;
grant execute on function public.credit_reset_period(uuid,int,text) to service_role;

create table public.payment_events (
  id           uuid primary key default gen_random_uuid(),
  provider     text not null,
  event_id     text not null,
  event_type   text not null,
  payload_hash text not null,
  payload      jsonb not null,
  processed_at timestamptz,
  error        text,
  created_at   timestamptz not null default now(),
  unique (provider, event_id)                     -- webhook idempotency
);

-- ---------------------------------------------------------------------------
-- E. AI jobs & usage
-- ---------------------------------------------------------------------------
create table public.ai_jobs (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users(id) on delete cascade,
  module_id        uuid references public.modules(id),
  job_type         text not null,                  -- e.g. 'research.lite', 'research.deep'
  status           text not null default 'queued' check (status in ('queued','processing','completed','failed')),
  credits_reserved int  not null default 0,
  input_json       jsonb,
  result_ref       uuid,                           -- e.g. research_reports.id
  error_message    text,
  created_at       timestamptz not null default now(),
  started_at       timestamptz,
  completed_at     timestamptz
);
create index ai_jobs_user_idx on public.ai_jobs(user_id, created_at desc);

create table public.ai_usage_logs (
  id             uuid primary key default gen_random_uuid(),
  job_id         uuid references public.ai_jobs(id) on delete set null,
  user_id        uuid references auth.users(id) on delete set null,
  provider       text not null,
  model          text not null,
  prompt_version text,
  input_tokens   int not null default 0,
  output_tokens  int not null default 0,
  cost_usd       numeric(10,6) not null default 0,
  latency_ms     int,
  created_at     timestamptz not null default now()
);
create index ai_usage_logs_created_idx on public.ai_usage_logs(created_at desc);

-- ---------------------------------------------------------------------------
-- F. Growth: leads, events, waitlist, recommendations
-- ---------------------------------------------------------------------------
create table public.leads (
  id          uuid primary key default gen_random_uuid(),
  email       text unique not null,
  source      text,
  status      text not null default 'new' check (status in ('new','converted','unsubscribed')),
  user_id     uuid references auth.users(id) on delete set null,
  created_at  timestamptz not null default now()
);

create table public.user_events (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  event_name  text not null,
  properties  jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index user_events_user_idx on public.user_events(user_id, created_at desc);

create table public.waitlist_entries (
  user_id     uuid not null references auth.users(id) on delete cascade,
  module_id   uuid not null references public.modules(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, module_id)
);

create table public.recommendations (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  module_id   uuid not null references public.modules(id),
  trigger     text not null,
  status      text not null default 'shown' check (status in ('shown','clicked','converted','dismissed')),
  created_at  timestamptz not null default now()
);

create table public.audit_logs (
  id          bigint generated always as identity primary key,
  actor_id    uuid,
  action      text not null,
  metadata    jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Entitlements: modules a user can use = free plan modules + active subscription modules.
-- ---------------------------------------------------------------------------
create or replace function public.user_modules(p_user uuid default auth.uid())
returns setof text language sql stable security definer set search_path = '' as $$
  select distinct m.slug
  from public.plans p
  join public.plan_modules pm on pm.plan_id = p.id
  join public.modules m on m.id = pm.module_id
  where m.status = 'active'
    and (
      p.code = 'free'
      or exists (
        select 1 from public.subscriptions s
        where s.user_id = p_user and s.plan_id = p.id
          and s.status in ('trialing','active','past_due')
      )
    );
$$;

-- ---------------------------------------------------------------------------
-- New user bootstrap: profile + default workspace + wallet + signup credits.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_ws uuid;
  v_free int;
begin
  insert into public.profiles (id, email) values (new.id, coalesce(new.email, ''));

  insert into public.workspaces (owner_id, name) values (new.id, 'My Workspace') returning id into v_ws;
  insert into public.workspace_members (workspace_id, user_id, role) values (v_ws, new.id, 'owner');

  insert into public.credit_wallets (user_id) values (new.id);
  select credits_per_period into v_free from public.plans where code = 'free';
  if coalesce(v_free, 0) > 0 then
    perform public.credit_apply(new.id, v_free, 'signup_grant', 'signup:' || new.id::text, null, 'free tier');
  end if;

  update public.leads set user_id = new.id, status = 'converted' where email = new.email;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.modules             enable row level security;
alter table public.plans               enable row level security;
alter table public.plan_modules        enable row level security;
alter table public.profiles            enable row level security;
alter table public.workspaces          enable row level security;
alter table public.workspace_members   enable row level security;
alter table public.projects            enable row level security;
alter table public.research_reports    enable row level security;
alter table public.product_ideas       enable row level security;
alter table public.subscriptions       enable row level security;
alter table public.credit_wallets      enable row level security;
alter table public.credit_transactions enable row level security;
alter table public.payment_events      enable row level security;   -- service role only
alter table public.ai_jobs             enable row level security;
alter table public.ai_usage_logs       enable row level security;   -- service role only
alter table public.leads               enable row level security;   -- service role only
alter table public.user_events         enable row level security;
alter table public.waitlist_entries    enable row level security;
alter table public.recommendations     enable row level security;
alter table public.audit_logs          enable row level security;   -- service role only

-- Catalog is public read.
create policy "catalog read" on public.modules      for select to anon, authenticated using (true);
create policy "catalog read" on public.plans        for select to anon, authenticated using (active);
create policy "catalog read" on public.plan_modules for select to anon, authenticated using (true);

-- Profiles: own row; users may only edit display fields.
create policy "own profile read"   on public.profiles for select to authenticated using (id = auth.uid());
create policy "own profile update" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.profiles from authenticated;
grant update (full_name, avatar_url, language) on public.profiles to authenticated;

-- Workspaces.
create policy "member read"   on public.workspaces for select to authenticated using (public.is_workspace_member(id));
create policy "owner insert"  on public.workspaces for insert to authenticated with check (owner_id = auth.uid());
create policy "owner update"  on public.workspaces for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "own membership read" on public.workspace_members for select to authenticated using (user_id = auth.uid());

-- Projects & content: workspace members.
create policy "member all" on public.projects for all to authenticated
  using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));

create policy "member read" on public.research_reports for select to authenticated
  using (exists (select 1 from public.projects p where p.id = project_id and public.is_workspace_member(p.workspace_id)));

create policy "member read" on public.product_ideas for select to authenticated
  using (exists (select 1 from public.projects p where p.id = project_id and public.is_workspace_member(p.workspace_id)));
create policy "member update" on public.product_ideas for update to authenticated
  using (exists (select 1 from public.projects p where p.id = project_id and public.is_workspace_member(p.workspace_id)));
revoke update on public.product_ideas from authenticated;
grant update (is_saved) on public.product_ideas to authenticated;

-- Billing & credits: read own, never write from the client.
create policy "own read" on public.subscriptions  for select to authenticated using (user_id = auth.uid());
create policy "own read" on public.credit_wallets for select to authenticated using (user_id = auth.uid());
create policy "own read" on public.credit_transactions for select to authenticated
  using (exists (select 1 from public.credit_wallets w where w.id = wallet_id and w.user_id = auth.uid()));

-- AI jobs: read own (status via Realtime).
create policy "own read" on public.ai_jobs for select to authenticated using (user_id = auth.uid());

-- Growth.
create policy "own insert" on public.user_events      for insert to authenticated with check (user_id = auth.uid());
create policy "own read"   on public.waitlist_entries for select to authenticated using (user_id = auth.uid());
create policy "own insert" on public.waitlist_entries for insert to authenticated with check (user_id = auth.uid());
create policy "own read"   on public.recommendations  for select to authenticated using (user_id = auth.uid());
create policy "own update" on public.recommendations  for update to authenticated using (user_id = auth.uid());
revoke update on public.recommendations from authenticated;
grant update (status) on public.recommendations to authenticated;

-- Defense in depth: server-owned tables are not writable by client roles at all
-- (Supabase grants table privileges to anon/authenticated by default).
revoke insert, update, delete on
  public.modules, public.plans, public.plan_modules,
  public.subscriptions, public.credit_wallets, public.credit_transactions,
  public.payment_events, public.ai_jobs, public.ai_usage_logs,
  public.research_reports, public.leads, public.audit_logs, public.workspace_members
from anon, authenticated;
revoke all on public.payment_events, public.ai_usage_logs, public.leads, public.audit_logs from anon, authenticated;

-- Realtime for job status.
alter publication supabase_realtime add table public.ai_jobs;
