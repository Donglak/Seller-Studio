-- Sprint 4: keep product ideas in the order the report returned them.
-- All ideas of a report share created_at, so ordering by it was unstable (rows moved after an update).
alter table public.product_ideas add column position int;
create index product_ideas_report_position_idx on public.product_ideas(report_id, position);

-- Backfill existing rows (best effort: by title within each report).
update public.product_ideas p set position = s.rn
from (select id, row_number() over (partition by report_id order by title) - 1 as rn from public.product_ideas) s
where s.id = p.id and p.position is null;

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

  insert into public.product_ideas (project_id, report_id, position, title, keyword, niche, score, data)
  select v_project, v_report, (o.ord - 1)::int, o.i ->> 'title', o.i ->> 'keyword', o.i ->> 'niche',
         nullif(o.i ->> 'score', '')::numeric, coalesce(o.i -> 'data', '{}'::jsonb)
  from jsonb_array_elements(coalesce(p_ideas, '[]'::jsonb)) with ordinality as o(i, ord);

  update public.projects set status = 'researched' where id = v_project;
  update public.ai_jobs set status = 'completed', result_ref = v_report, completed_at = now() where id = p_job;

  insert into public.user_events (user_id, event_name, properties)
  values (v_job.user_id, 'research_completed', jsonb_build_object('job_id', p_job, 'report_id', v_report));

  return v_report;
end $$;
revoke execute on function public.research_complete_job(uuid,jsonb,numeric,text,text,jsonb) from public, anon, authenticated;
grant execute on function public.research_complete_job(uuid,jsonb,numeric,text,text,jsonb) to service_role;
