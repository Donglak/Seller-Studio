-- Sprint 6: Funnel — anonymous Free Tool reports, email gate (lead), claim into a workspace, email log.
-- Service role only (Edge Functions free-tool, free-tool-lead, claim-report, send-welcome). See docs/SRS.md FR-006.

-- ---------------------------------------------------------------------------
-- Anonymous Free Tool reports (D-14). No raw IPs: ip_hash = sha256(salt + ip).
-- The claim token is returned once to the browser; only its sha256 is stored.
-- ---------------------------------------------------------------------------
create table public.anonymous_reports (
  id                uuid primary key default gen_random_uuid(),
  claim_token_hash  text unique not null,
  ip_hash           text not null,
  keyword           text not null,
  category          text,
  target_market     text,
  status            text not null default 'processing' check (status in ('processing','completed','failed')),
  report_json       jsonb,
  ideas             jsonb,             -- same shape as research_complete_job(p_ideas)
  score             numeric(5,2),
  prompt_version    text,
  model             text,
  error_message     text,
  email             text,              -- set by the email gate
  claimed_by        uuid references auth.users(id) on delete set null,
  claimed_report_id uuid references public.research_reports(id) on delete set null,
  claimed_at        timestamptz,
  created_at        timestamptz not null default now(),
  completed_at      timestamptz,
  expires_at        timestamptz not null default now() + interval '7 days'
);
create index anonymous_reports_ip_idx on public.anonymous_reports(ip_hash, created_at desc);
create index anonymous_reports_created_idx on public.anonymous_reports(created_at desc);
alter table public.anonymous_reports enable row level security;
revoke all on public.anonymous_reports from anon, authenticated;

alter table public.ai_usage_logs
  add column anonymous_report_id uuid references public.anonymous_reports(id) on delete set null;

-- Transactional emails sent once per (user, template), e.g. 'welcome'.
create table public.email_log (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references auth.users(id) on delete cascade,
  template            text not null,
  provider            text,
  provider_message_id text,
  created_at          timestamptz not null default now(),
  unique (user_id, template)
);
alter table public.email_log enable row level security;
revoke all on public.email_log from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Start a run. Errors: P0007 free_tool_ip_limit, P0008 free_tool_daily_cap.
-- Failed runs do not count against the per-IP limit (the visitor may retry).
-- ---------------------------------------------------------------------------
create or replace function public.free_tool_start(
  p_ip_hash text, p_token_hash text, p_keyword text, p_category text, p_market text,
  p_per_ip int default 1, p_daily_cap int default 300
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  perform pg_advisory_xact_lock(hashtext('free_tool_start'));   -- serialize the limit checks

  if (select count(*) from public.anonymous_reports
       where ip_hash = p_ip_hash and status <> 'failed' and created_at > now() - interval '24 hours') >= p_per_ip then
    raise exception 'free_tool_ip_limit' using errcode = 'P0007';
  end if;
  if (select count(*) from public.anonymous_reports where created_at > now() - interval '24 hours') >= p_daily_cap then
    raise exception 'free_tool_daily_cap' using errcode = 'P0008';
  end if;

  insert into public.anonymous_reports (claim_token_hash, ip_hash, keyword, category, target_market)
  values (p_token_hash, p_ip_hash, left(p_keyword, 80), p_category, p_market)
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.free_tool_complete(
  p_id uuid, p_report jsonb, p_ideas jsonb, p_score numeric, p_prompt_version text, p_model text
) returns void
language sql security definer set search_path = '' as $$
  update public.anonymous_reports
     set status = 'completed', report_json = p_report, ideas = p_ideas, score = p_score,
         prompt_version = p_prompt_version, model = p_model, completed_at = now()
   where id = p_id and status = 'processing';
$$;

create or replace function public.free_tool_fail(p_id uuid, p_error text)
returns void
language sql security definer set search_path = '' as $$
  update public.anonymous_reports set status = 'failed', error_message = left(p_error, 500), completed_at = now()
   where id = p_id and status = 'processing';
$$;

-- ---------------------------------------------------------------------------
-- Email gate: store the lead (source free_tool). Error: P0002 claim_not_found.
-- ---------------------------------------------------------------------------
create or replace function public.free_tool_set_lead(p_token_hash text, p_email text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id    uuid;
  v_email text := lower(trim(p_email));
begin
  update public.anonymous_reports set email = v_email
   where claim_token_hash = p_token_hash and status = 'completed' and expires_at > now() and claimed_by is null
  returning id into v_id;
  if v_id is null then
    raise exception 'claim_not_found' using errcode = 'P0002';
  end if;

  insert into public.leads (email, source) values (v_email, 'free_tool')
  on conflict (email) do nothing;
  -- Already a user (signed up before)? Link the lead now; new users are linked by handle_new_user().
  update public.leads l set user_id = u.id, status = 'converted'
    from auth.users u
   where l.email = v_email and lower(u.email) = v_email and l.user_id is null;
  return v_id;
end $$;

-- ---------------------------------------------------------------------------
-- Claim: copy the anonymous report into the user's workspace (no credits charged). Idempotent per user.
-- Errors: P0002 claim_not_found, P0009 already_claimed.
-- ---------------------------------------------------------------------------
create or replace function public.free_tool_claim(p_user uuid, p_token_hash text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_anon    public.anonymous_reports;
  v_ws      uuid;
  v_module  uuid;
  v_project uuid;
  v_report  uuid;
begin
  select * into v_anon from public.anonymous_reports where claim_token_hash = p_token_hash for update;
  if not found or v_anon.status <> 'completed' then
    raise exception 'claim_not_found' using errcode = 'P0002';
  end if;
  if v_anon.claimed_by = p_user then
    return v_anon.claimed_report_id;
  end if;
  if v_anon.claimed_by is not null then
    raise exception 'already_claimed' using errcode = 'P0009';
  end if;
  if v_anon.expires_at <= now() then
    raise exception 'claim_not_found' using errcode = 'P0002';
  end if;

  select w.id into v_ws from public.workspaces w where w.owner_id = p_user order by w.created_at limit 1;
  if v_ws is null then
    raise exception 'claim_not_found' using errcode = 'P0002';
  end if;
  select id into v_module from public.modules where slug = 'research';

  insert into public.projects (workspace_id, module_id, title, status)
  values (v_ws, v_module, left(v_anon.keyword, 120), 'researched')
  returning id into v_project;

  insert into public.research_reports (project_id, keyword, category, depth, report_json, score, prompt_version, model)
  values (v_project, v_anon.keyword, v_anon.category, 'lite', v_anon.report_json, v_anon.score, v_anon.prompt_version, v_anon.model)
  returning id into v_report;

  insert into public.product_ideas (project_id, report_id, position, title, keyword, niche, score, data)
  select v_project, v_report, (o.ord - 1)::int, o.i ->> 'title', o.i ->> 'keyword', o.i ->> 'niche',
         nullif(o.i ->> 'score', '')::numeric, coalesce(o.i -> 'data', '{}'::jsonb)
  from jsonb_array_elements(coalesce(v_anon.ideas, '[]'::jsonb)) with ordinality as o(i, ord);

  update public.anonymous_reports set claimed_by = p_user, claimed_report_id = v_report, claimed_at = now()
   where id = v_anon.id;

  update public.leads l set user_id = p_user, status = 'converted'
    from auth.users u
   where u.id = p_user and l.email = lower(u.email) and l.status = 'new';

  insert into public.user_events (user_id, event_name, properties)
  values (p_user, 'free_report_claimed', jsonb_build_object('report_id', v_report, 'anonymous_report_id', v_anon.id));

  return v_report;
end $$;

-- Purge unclaimed reports a while after they expire (data minimization). Keeps rows of the last 24 h for limits.
create or replace function public.free_tool_purge()
returns int
language sql security definer set search_path = '' as $$
  with d as (
    delete from public.anonymous_reports
     where claimed_by is null and expires_at < now() - interval '7 days'
    returning 1
  ) select count(*)::int from d;
$$;

revoke execute on function public.free_tool_start(text, text, text, text, text, int, int) from public, anon, authenticated;
revoke execute on function public.free_tool_complete(uuid, jsonb, jsonb, numeric, text, text) from public, anon, authenticated;
revoke execute on function public.free_tool_fail(uuid, text) from public, anon, authenticated;
revoke execute on function public.free_tool_set_lead(text, text) from public, anon, authenticated;
revoke execute on function public.free_tool_claim(uuid, text) from public, anon, authenticated;
revoke execute on function public.free_tool_purge() from public, anon, authenticated;
grant execute on function public.free_tool_start(text, text, text, text, text, int, int) to service_role;
grant execute on function public.free_tool_complete(uuid, jsonb, jsonb, numeric, text, text) to service_role;
grant execute on function public.free_tool_fail(uuid, text) to service_role;
grant execute on function public.free_tool_set_lead(text, text) to service_role;
grant execute on function public.free_tool_claim(uuid, text) to service_role;
grant execute on function public.free_tool_purge() to service_role;

select cron.schedule('free-tool-purge', '23 3 * * *', $$select public.free_tool_purge()$$);
