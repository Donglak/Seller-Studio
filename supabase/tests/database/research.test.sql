begin;
create extension if not exists pgtap with schema extensions;
select plan(17);

insert into auth.users (id, email) values
  ('55555555-5555-5555-5555-555555555555', 'r@test.local'),
  ('66666666-6666-6666-6666-666666666666', 'other@test.local');

create temp table ws on commit drop as
  select id from public.workspaces where owner_id = '55555555-5555-5555-5555-555555555555';
create temp table j (job_id uuid, project_id uuid) on commit drop;

-- Create: reserves credits, creates project + job.
insert into j select * from public.research_create_job(
  '55555555-5555-5555-5555-555555555555', (select id from ws), 'kids activity book', 'research.lite', 1,
  '{"keyword":"kids activity book","category":"Kids Education"}');
select is((select balance from public.credit_wallets where user_id = '55555555-5555-5555-5555-555555555555'), 2, 'lite job reserves 1 credit');
select is((select status from public.ai_jobs where id = (select job_id from j)), 'queued', 'job is queued');
select is((select title from public.projects where id = (select project_id from j)), 'kids activity book', 'project created');

-- Guards.
select throws_ok($$ select * from public.research_create_job('66666666-6666-6666-6666-666666666666',
                    (select id from ws), 'x', 'research.lite', 1, '{}') $$, 'P0004', 'not_workspace_member', 'cannot use another users workspace');
select throws_ok($$ select * from public.research_create_job('55555555-5555-5555-5555-555555555555',
                    (select id from ws), 'x', 'research.deep', 3, '{}') $$, 'P0001', 'insufficient_credits', 'insufficient credits aborts');
select is((select count(*)::int from public.ai_jobs where user_id = '55555555-5555-5555-5555-555555555555'), 1, 'aborted create leaves no job');

-- Start + complete.
select ok(public.research_start_job((select job_id from j)), 'job starts');
select isnt(public.research_complete_job((select job_id from j), '{"ok":true}', 72.5, 'research.v1', 'claude-haiku-5-5',
  '[{"title":"Animal Activity Book","keyword":"animal activity","niche":"kids","score":"80","data":{}},{"title":"Dino Mazes","score":"70"}]'),
  null, 'job completes with a report');
select is((select status from public.ai_jobs where id = (select job_id from j)), 'completed', 'job completed');
select is((select count(*)::int from public.product_ideas where project_id = (select project_id from j)), 2, 'ideas saved');
select is((select array_agg(title order by position) from public.product_ideas where project_id = (select project_id from j)),
          array['Animal Activity Book','Dino Mazes'], 'ideas keep report order');
select is(public.research_complete_job((select job_id from j), '{}', 1, 'v', 'm', '[]'),
          (select result_ref from public.ai_jobs where id = (select job_id from j)), 'complete is idempotent');

-- Fail + refund (second job).
delete from j;
insert into j select * from public.research_create_job(
  '55555555-5555-5555-5555-555555555555', (select id from ws), 'wall art', 'research.lite', 1, '{"keyword":"wall art"}');
select public.research_fail_job((select job_id from j), 'provider_error');
select public.research_fail_job((select job_id from j), 'provider_error');
select is((select balance from public.credit_wallets where user_id = '55555555-5555-5555-5555-555555555555'), 2, 'failed job refunded exactly once');
select is((select status from public.ai_jobs where id = (select job_id from j)), 'failed', 'job failed');

-- Stale sweep.
delete from j;
insert into j select * from public.research_create_job(
  '55555555-5555-5555-5555-555555555555', (select id from ws), 'planner', 'research.lite', 1, '{"keyword":"planner"}');
update public.ai_jobs set created_at = now() - interval '11 minutes' where id = (select job_id from j);
select is(public.research_fail_stale_jobs('55555555-5555-5555-5555-555555555555'), 1, 'stale job swept');
select is((select balance from public.credit_wallets where user_id = '55555555-5555-5555-5555-555555555555'), 2, 'stale job refunded');

-- Clients cannot call lifecycle functions.
set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated"}';
select throws_ok($$ select public.research_fail_job(gen_random_uuid(), 'x') $$, '42501', null, 'client cannot call lifecycle functions');

select * from finish();
rollback;
