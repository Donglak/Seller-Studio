-- Sprint 7: billing/credit edge cases + per-user isolation for tables without a dedicated test.
begin;
create extension if not exists pgtap with schema extensions;
select plan(17);

insert into auth.users (id, email) values
  ('c0000000-0000-0000-0000-000000000001', 'edge1@test.local'),
  ('c0000000-0000-0000-0000-000000000002', 'edge2@test.local');

create or replace function pg_temp.event(p_id text) returns uuid language sql as $$
  insert into public.payment_events (provider, event_id, event_type, payload_hash, payload)
  values ('dev', p_id, 'subscription.updated', md5(p_id), '{}') returning id;
$$;
create or replace function pg_temp.sub(p_sub text, p_status text, p_plan text, p_at text,
  p_start text default (date_trunc('day', now()) - interval '1 day')::text,
  p_end text default (date_trunc('day', now()) - interval '1 day' + interval '1 month')::text,
  p_user text default 'c0000000-0000-0000-0000-000000000001')
returns jsonb language sql as $$
  select jsonb_build_object('provider_subscription_id', p_sub, 'provider_customer_id', 'ctm_e', 'user_id', p_user,
    'plan_code', p_plan, 'status', p_status, 'current_period_start', p_start, 'current_period_end', p_end,
    'cancel_at_period_end', false, 'occurred_at', p_at);
$$;
create or replace function pg_temp.balance(p_user uuid) returns int language sql as $$
  select balance from public.credit_wallets where user_id = p_user;
$$;
create or replace function pg_temp.ledger_ok() returns boolean language sql as $$
  select not exists (
    select 1 from public.credit_wallets w
     where w.balance <> coalesce((select sum(t.amount) from public.credit_transactions t where t.wallet_id = w.id), 0));
$$;
-- sub_b's billing cycle starts later than sub_a's (a real resubscription starts a new period).
create or replace function pg_temp.sub_b(p_status text, p_plan text, p_at text) returns jsonb language sql as $$
  select pg_temp.sub('sub_b', p_status, p_plan, p_at,
    (date_trunc('hour', now()) - interval '1 hour')::text, (date_trunc('hour', now()) - interval '1 hour' + interval '1 month')::text);
$$;
create or replace function pg_temp.has_live(p_user uuid) returns boolean language sql as $$
  select exists (select 1 from public.subscriptions where user_id = p_user and status in ('trialing','active','past_due'));
$$;

-- Failed event (bad payload) stays unprocessed and succeeds on retry.
select pg_temp.event('x1');
select throws_ok($$ select public.billing_apply_event((select id from public.payment_events where event_id = 'x1'),
                    pg_temp.sub('sub_a', 'active', 'no_such_plan', '2026-12-01 00:00:01+00')) $$, 'P0005', 'unknown_plan', 'bad plan rejected');
select is((select processed_at from public.payment_events where event_id = 'x1'), null, 'failed event left unprocessed for retry');
select is(public.billing_apply_event((select id from public.payment_events where event_id = 'x1'),
          pg_temp.sub('sub_a', 'active', 'research_monthly', '2026-12-01 00:00:01+00')), 'applied', 'retry succeeds');

-- Unknown user.
select throws_ok($$ select public.billing_apply_event(pg_temp.event('x2'),
                    pg_temp.sub('sub_z', 'active', 'research_monthly', '2026-12-01 00:00:02+00', p_user => 'c0000000-0000-0000-0000-00000000dead')) $$,
                 'P0006', 'unknown_user', 'event for an unknown user rejected');

-- Second live subscription for the same user is refused (one live plan per user).
select throws_ok($$ select public.billing_apply_event(pg_temp.event('x3'),
                    pg_temp.sub('sub_b', 'active', 'founding_monthly', '2026-12-01 00:00:03+00')) $$,
                 '23505', null, 'second live subscription refused');

-- Canceled event without a billing period keeps the last known period.
select public.billing_apply_event(pg_temp.event('x4'), pg_temp.sub('sub_a', 'canceled', 'research_monthly', '2026-12-01 00:00:04+00', null, null));
select isnt((select current_period_end from public.subscriptions where provider_subscription_id = 'sub_a'), null,
            'canceled event without period keeps current_period_end');
select ok(not pg_temp.has_live('c0000000-0000-0000-0000-000000000001'), 'canceled subscription is not live');

-- Re-subscribe after cancel: a new subscription goes live next to the canceled one.
select is(public.billing_apply_event(pg_temp.event('x5'), pg_temp.sub_b('active', 'founding_monthly', '2026-12-01 00:00:05+00')),
          'applied', 'resubscribe applied');
select is(pg_temp.balance('c0000000-0000-0000-0000-000000000001'), 150, 'resubscribe grants the new allowance');
select is((select count(*)::int from public.subscriptions where user_id = 'c0000000-0000-0000-0000-000000000001'), 2,
          'old canceled row kept (billing history never deleted)');

-- Plan change while past_due: no grant until the payment recovers.
select public.credit_apply('c0000000-0000-0000-0000-000000000001', -140, 'reserve', 'edge:spend');
select public.billing_apply_event(pg_temp.event('x6'), pg_temp.sub_b('past_due', 'research_monthly', '2026-12-01 00:00:06+00'));
select is(pg_temp.balance('c0000000-0000-0000-0000-000000000001'), 10, 'past_due plan change grants nothing');
select public.billing_apply_event(pg_temp.event('x7'), pg_temp.sub_b('active', 'research_monthly', '2026-12-01 00:00:07+00'));
select is(pg_temp.balance('c0000000-0000-0000-0000-000000000001'), 60, 'recovery grants the current plan allowance');

-- Paused subscriptions lose paid access.
select public.billing_apply_event(pg_temp.event('x8'), pg_temp.sub_b('paused', 'research_monthly', '2026-12-01 00:00:08+00'));
select ok(not public.user_allows_deep('c0000000-0000-0000-0000-000000000001'), 'paused plan loses Deep access');

-- Credits: overspending aborts atomically; the ledger always explains the balance.
select throws_ok($$ select public.credit_apply('c0000000-0000-0000-0000-000000000002', -4, 'reserve', 'edge:overspend') $$,
                 'P0001', 'insufficient_credits', 'reserve above balance rejected');
select is(pg_temp.balance('c0000000-0000-0000-0000-000000000002'), 3, 'rejected reserve leaves balance intact');
select ok(pg_temp.ledger_ok(), 'every wallet balance equals the sum of its ledger');

-- Isolation: members see only their own memberships.
set local role authenticated;
set local request.jwt.claims = '{"sub":"c0000000-0000-0000-0000-000000000002","role":"authenticated"}';
select is((select count(*)::int from public.workspace_members where user_id <> 'c0000000-0000-0000-0000-000000000002'), 0,
          'users cannot see other users memberships');

select * from finish();
rollback;
