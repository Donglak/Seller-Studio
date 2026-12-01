begin;
create extension if not exists pgtap with schema extensions;
select plan(24);

-- Limits.
select isnt(public.free_tool_start('ip_a', 'tok_1', 'kids activity book', 'Kids Education', 'US'), null, 'first run starts');
select throws_ok($$ select public.free_tool_start('ip_a', 'tok_2', 'x', 'Other', 'US') $$,
                 'P0007', 'free_tool_ip_limit', 'second run from same IP within 24h is blocked');
select isnt(public.free_tool_start('ip_a', 'tok_2', 'x', 'Other', 'US', p_per_ip => 2), null, 'per-IP limit is configurable');
select throws_ok($$ select public.free_tool_start('ip_b', 'tok_3', 'x', 'Other', 'US', p_daily_cap => 2) $$,
                 'P0008', 'free_tool_daily_cap', 'global daily cap blocks new IPs');

-- Failed runs do not count against the IP.
select public.free_tool_fail((select id from public.anonymous_reports where claim_token_hash = 'tok_2'), 'provider_error');
select is((select status from public.anonymous_reports where claim_token_hash = 'tok_2'), 'failed', 'run marked failed');
select isnt(public.free_tool_start('ip_a', 'tok_4', 'x', 'Other', 'US', p_per_ip => 2), null, 'failed run frees the IP slot');

-- Complete.
select public.free_tool_complete((select id from public.anonymous_reports where claim_token_hash = 'tok_1'),
  '{"meta":{"keyword":"kids activity book"}}', '[{"title":"Animal Mazes","keyword":"animal maze","niche":"Kids Education","score":"72","data":{}},{"title":"Dino Dot to Dot","score":"72"}]',
  72, 'research.v2', 'claude-haiku-5-5');
select is((select status from public.anonymous_reports where claim_token_hash = 'tok_1'), 'completed', 'run completed');

-- Email gate.
select throws_ok($$ select public.free_tool_set_lead('nope', 'a@b.co') $$, 'P0002', 'claim_not_found', 'unknown token rejected');
select throws_ok($$ select public.free_tool_set_lead('tok_2', 'a@b.co') $$, 'P0002', 'claim_not_found', 'failed report cannot be gated');
select isnt(public.free_tool_set_lead('tok_1', '  Visitor@Example.COM '), null, 'lead stored');
select is((select source || ':' || status from public.leads where email = 'visitor@example.com'), 'free_tool:new', 'lead is normalized, source free_tool');
select is(public.free_tool_set_lead('tok_1', 'visitor@example.com'),
          (select id from public.anonymous_reports where claim_token_hash = 'tok_1'), 'email gate is idempotent');

-- Sign-up through the magic link converts the lead (handle_new_user) and the claim copies the report.
insert into auth.users (id, email) values ('99999999-9999-9999-9999-999999999999', 'visitor@example.com'),
                                          ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'other@example.com');
select is((select status from public.leads where email = 'visitor@example.com'), 'converted', 'lead converted on sign-up');

create temp table r (id uuid) on commit drop;
insert into r select public.free_tool_claim('99999999-9999-9999-9999-999999999999', 'tok_1');
select isnt((select id from r), null, 'claim returns a report');
select is((select w.owner_id from public.research_reports rr join public.projects p on p.id = rr.project_id
             join public.workspaces w on w.id = p.workspace_id where rr.id = (select id from r)),
          '99999999-9999-9999-9999-999999999999'::uuid, 'report lands in the users workspace');
select is((select array_agg(title order by position) from public.product_ideas where report_id = (select id from r)),
          array['Animal Mazes','Dino Dot to Dot'], 'ideas copied in order');
select is((select balance from public.credit_wallets where user_id = '99999999-9999-9999-9999-999999999999'), 3, 'claim charges no credits');
select is(public.free_tool_claim('99999999-9999-9999-9999-999999999999', 'tok_1'), (select id from r), 'claim is idempotent');
select is((select count(*)::int from public.research_reports rr join public.projects p on p.id = rr.project_id
             join public.workspaces w on w.id = p.workspace_id where w.owner_id = '99999999-9999-9999-9999-999999999999'),
          1, 'idempotent claim creates one report');
select throws_ok($$ select public.free_tool_claim('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'tok_1') $$,
                 'P0009', 'already_claimed', 'another user cannot claim it');
select throws_ok($$ select public.free_tool_set_lead('tok_1', 'x@y.co') $$, 'P0002', 'claim_not_found', 'claimed report is closed for the gate');

-- Expired reports cannot be claimed.
update public.anonymous_reports set status = 'completed', expires_at = now() - interval '1 minute' where claim_token_hash = 'tok_4';
select throws_ok($$ select public.free_tool_claim('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'tok_4') $$,
                 'P0002', 'claim_not_found', 'expired report cannot be claimed');

-- Clients have no access.
set local role authenticated;
set local request.jwt.claims = '{"sub":"99999999-9999-9999-9999-999999999999","role":"authenticated"}';
select throws_ok($$ select * from public.anonymous_reports $$, '42501', null, 'client cannot read anonymous_reports');
select throws_ok($$ select public.free_tool_claim('99999999-9999-9999-9999-999999999999', 'tok_1') $$, '42501', null,
                 'client cannot call funnel functions');

select * from finish();
rollback;
