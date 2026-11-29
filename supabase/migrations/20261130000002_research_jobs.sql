-- Sprint 3: Research Engine job lifecycle.
-- All state transitions are SQL functions so each one is atomic (job + credits + report).
-- Service role only — called by the research-generate Edge Function.

-- ---------------------------------------------------------------------------
-- Plan features
-- ---------------------------------------------------------------------------
create or replace function public.user_allows_deep(p_user uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.subscriptions s
    join public.plans p on p.id = s.plan_id
    where s.user_id = p_user and s.status in ('trialing','active','past_due') and p.allows_deep
  );
$$;
revoke execute on function public.user_allows_deep(uuid) from public, anon, authenticated;
grant execute on function public.user_allows_deep(uuid) to service_role;

create or replace function public.my_allows_deep()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(public.user_allows_deep(auth.uid()), false) where auth.uid() is not null;
$$;
revoke execute on function public.my_allows_deep() from public, anon;
grant execute on function public.my_allows_deep() to authenticated;

-- ---------------------------------------------------------------------------
-- Create: project + job + credit reservation in one transaction.
-- Errors: P0001 insufficient_credits, P0003 too_many_jobs, P0004 not_workspace_member
-- ---------------------------------------------------------------------------
create or replace function public.research_create_job(
  p_user uuid, p_workspace uuid, p_title text, p_job_type text, p_cost int, p_input jsonb
) returns table (job_id uuid, project_id uuid)
language plpgsql security definer set search_path = '' as $$
declare
  v_module  uuid;
  v_job     uuid := gen_random_uuid();
  v_project uuid;
  v_active  int;
begin
  if not exists (select 1 from public.workspace_members where workspace_id = p_workspace and user_id = p_user) then
    raise exception 'not_workspace_member' using errcode = 'P0004';
  end if;

  -- At most 2 jobs in flight per user (cost + abuse guard).
  select count(*) into v_active from public.ai_jobs
   where user_id = p_user and status in ('queued','processing');
  if v_active >= 2 then
    raise exception 'too_many_jobs' using errcode = 'P0003';
  end if;

  select id into v_module from public.modules where slug = 'research';

  -- Reserve first: raises insufficient_credits and aborts everything.
  perform public.credit_apply(p_user, -p_cost, 'reserve', 'job:' || v_job::text, v_job, p_job_type);

  insert into public.projects (workspace_id, module_id, title, status)
  values (p_workspace, v_module, left(p_title, 120), 'researching')
  returning id into v_project;

  insert into public.ai_jobs (id, user_id, module_id, job_type, status, credits_reserved, input_json)
  values (v_job, p_user, v_module, p_job_type, 'queued',
          p_cost, p_input || jsonb_build_object('project_id', v_project, 'workspace_id', p_workspace));

  insert into public.user_events (user_id, event_name, properties)
  values (p_user, 'research_started', jsonb_build_object('job_id', v_job, 'job_type', p_job_type));

  return query select v_job, v_project;
end $$;

create or replace function public.research_start_job(p_job uuid)
returns boolean language sql security definer set search_path = '' as $$
  update public.ai_jobs set status = 'processing', started_at = now()
   where id = p_job and status = 'queued'
  returning true;
$$;

-- ---------------------------------------------------------------------------
-- Complete: report + ideas + job status in one transaction. Idempotent.
-- p_ideas: [{title, keyword, niche, score, data}]
-- ---------------------------------------------------------------------------
create or replace function public.research_complete_job(
  p_job uuid, p_report jsonb, p_score numeric, p_prompt_version text, p_model text, p_ideas jsonb
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_job    public.ai_jobs;
  v_report uuid;
  v_project uuid;
begin
  select * into v_job from public.ai_jobs where id = p_job for update;
  if not found then raise exception 'job_not_found' using errcode = 'P0002'; end if;
  if v_job.status = 'completed' then return v_job.result_ref; end if;
  if v_job.status = 'failed' then raise exception 'job_already_failed' using errcode = 'P0005'; end if;

  v_project := (v_job.input_json ->> 'project_id')::uuid;

  insert into public.research_reports (project_id, keyword, category, depth, report_json, score, prompt_version, model)
  values (v_project, v_job.input_json ->> 'keyword', v_job.input_json ->> 'category',
          case when v_job.job_type = 'research.deep' then 'deep' else 'lite' end,
          p_report, p_score, p_prompt_version, p_model)
  returning id into v_report;

  insert into public.product_ideas (project_id, report_id, title, keyword, niche, score, data)
  select v_project, v_report, i ->> 'title', i ->> 'keyword', i ->> 'niche',
         nullif(i ->> 'score', '')::numeric, coalesce(i -> 'data', '{}'::jsonb)
  from jsonb_array_elements(coalesce(p_ideas, '[]'::jsonb)) as i;

  update public.projects set status = 'researched' where id = v_project;
  update public.ai_jobs set status = 'completed', result_ref = v_report, completed_at = now() where id = p_job;

  insert into public.user_events (user_id, event_name, properties)
  values (v_job.user_id, 'research_completed', jsonb_build_object('job_id', p_job, 'report_id', v_report));

  return v_report;
end $$;

-- ---------------------------------------------------------------------------
-- Fail: mark failed + refund reserved credits. Idempotent (refund key is unique).
-- ---------------------------------------------------------------------------
create or replace function public.research_fail_job(p_job uuid, p_error text)
returns void
language plpgsql security definer set search_path = '' as $$
declare v_job public.ai_jobs;
begin
  select * into v_job from public.ai_jobs where id = p_job for update;
  if not found or v_job.status in ('completed','failed') then return; end if;

  update public.ai_jobs set status = 'failed', error_message = left(p_error, 500), completed_at = now() where id = p_job;
  update public.projects set status = 'failed' where id = (v_job.input_json ->> 'project_id')::uuid;

  if v_job.credits_reserved > 0 then
    perform public.credit_apply(v_job.user_id, v_job.credits_reserved, 'refund',
                                'job:' || p_job::text || ':refund', p_job, 'refund: ' || v_job.job_type);
  end if;
end $$;

-- Jobs stuck longer than 10 minutes (e.g. the function instance was killed) are failed + refunded.
create or replace function public.research_fail_stale_jobs(p_user uuid)
returns int
language plpgsql security definer set search_path = '' as $$
declare r record; n int := 0;
begin
  for r in select id from public.ai_jobs
            where user_id = p_user and status in ('queued','processing')
              and created_at < now() - interval '10 minutes'
  loop
    perform public.research_fail_job(r.id, 'timed_out');
    n := n + 1;
  end loop;
  return n;
end $$;

revoke execute on function public.research_create_job(uuid,uuid,text,text,int,jsonb) from public, anon, authenticated;
revoke execute on function public.research_start_job(uuid) from public, anon, authenticated;
revoke execute on function public.research_complete_job(uuid,jsonb,numeric,text,text,jsonb) from public, anon, authenticated;
revoke execute on function public.research_fail_job(uuid,text) from public, anon, authenticated;
revoke execute on function public.research_fail_stale_jobs(uuid) from public, anon, authenticated;
grant execute on function public.research_create_job(uuid,uuid,text,text,int,jsonb) to service_role;
grant execute on function public.research_start_job(uuid) to service_role;
grant execute on function public.research_complete_job(uuid,jsonb,numeric,text,text,jsonb) to service_role;
grant execute on function public.research_fail_job(uuid,text) to service_role;
grant execute on function public.research_fail_stale_jobs(uuid) to service_role;
