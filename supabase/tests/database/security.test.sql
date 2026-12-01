-- Schema-wide security invariants (docs/SECURITY.md). New tables/functions must keep these green.
begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

-- RLS on every table.
select is(
  (select coalesce(string_agg(tablename, ',' order by tablename), '') from pg_tables where schemaname = 'public' and not rowsecurity),
  '', 'every public table has RLS enabled');

-- anon: read-only, and nothing that bypasses RLS.
select is(
  (select coalesce(string_agg(c.relname || ':' || p, ',' order by c.relname, p), '')
     from pg_class c join pg_namespace n on n.oid = c.relnamespace,
          unnest(array['INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) p
    where n.nspname = 'public' and c.relkind = 'r' and has_table_privilege('anon', c.oid, p)),
  '', 'anon has no write/truncate/trigger privileges on any table');

-- authenticated: no table-level writes except the explicit allowlist; never TRUNCATE.
select is(
  (select coalesce(string_agg(c.relname || ':' || p, ',' order by c.relname, p), '')
     from pg_class c join pg_namespace n on n.oid = c.relnamespace,
          unnest(array['INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) p
    where n.nspname = 'public' and c.relkind = 'r' and has_table_privilege('authenticated', c.oid, p)),
  'user_events:INSERT', 'authenticated table-level writes = user_events insert only');

select is(
  (select string_agg(table_name || '.' || column_name, ',' order by table_name, column_name)
     from information_schema.column_privileges
    where grantee = 'authenticated' and privilege_type = 'UPDATE' and table_schema = 'public'),
  'product_ideas.is_saved,profiles.avatar_url,profiles.full_name,profiles.language,recommendations.status,workspaces.name',
  'authenticated column updates = explicit allowlist');

-- Server-owned tables are never client-writable (rule 4).
select ok(not exists (
  select 1 from unnest(array['subscriptions','credit_wallets','credit_transactions','payment_events','ai_jobs',
                             'ai_usage_logs','research_reports','billing_customers','anonymous_reports','email_log',
                             'leads','audit_logs','workspace_members','plans','plan_modules','modules']) t,
                unnest(array['anon','authenticated']) r, unnest(array['INSERT','UPDATE','DELETE']) p
   where has_table_privilege(r, ('public.' || t)::regclass, p)), 'server-owned tables are not client-writable');

-- Service-only tables are not even readable by clients.
select ok(not exists (
  select 1 from unnest(array['payment_events','ai_usage_logs','leads','audit_logs','billing_customers','anonymous_reports','email_log','feedback']) t,
                unnest(array['anon','authenticated']) r
   where has_table_privilege(r, ('public.' || t)::regclass, 'SELECT')), 'service-only tables are not client-readable');

-- SECURITY DEFINER functions callable by client roles = explicit allowlist.
select is(
  (select coalesce(string_agg(p.proname, ',' order by p.proname), '') from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prosecdef and has_function_privilege('anon', p.oid, 'EXECUTE')),
  '', 'anon can execute no SECURITY DEFINER function');
select is(
  (select string_agg(p.proname, ',' order by p.proname) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prosecdef and has_function_privilege('authenticated', p.oid, 'EXECUTE')),
  'is_workspace_member,join_waitlist,my_allows_deep,my_modules,submit_feedback', 'authenticated definer functions = allowlist');

-- Every SECURITY DEFINER function pins search_path.
select is(
  (select coalesce(string_agg(p.proname, ',' order by p.proname), '') from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prosecdef
      and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%')),
  '', 'all SECURITY DEFINER functions set search_path');

-- Event names keep their format at the DB edge even for server inserts.
insert into auth.users (id, email) values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'sec@test.local');
select throws_ok($$ insert into public.user_events (user_id, event_name) values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bad Name!') $$,
                 '23514', null, 'event name format enforced for server inserts');

-- Behavior: clients cannot forge lifecycle events or write projects.
set local role authenticated;
set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}';
select lives_ok($$ insert into public.user_events (user_id, event_name) values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'idea_saved') $$,
                'client can log a UI business event');
select throws_ok($$ insert into public.user_events (user_id, event_name) values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'purchase_completed') $$,
                 '42501', null, 'client cannot forge purchase_completed');
select throws_ok($$ insert into public.projects (workspace_id, title) select id, 'x' from public.workspaces limit 1 $$,
                 '42501', null, 'client cannot insert projects directly');

select * from finish();
rollback;
