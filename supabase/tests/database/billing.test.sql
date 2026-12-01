begin;
create extension if not exists pgtap with schema extensions;
select plan(28);

insert into auth.users (id, email) values
  ('77777777-7777-7777-7777-777777777777', 'buyer@test.local'),
  ('88888888-8888-8888-8888-888888888888', 'free@test.local');

-- Fixed clock for deterministic periods.
update public.profiles set created_at = '2026-01-10 08:00:00+00' where id = '88888888-8888-8888-8888-888888888888';

create temp table ev (id uuid) on commit drop;
create or replace function pg_temp.event(p_id text) returns uuid language sql as $$
  insert into public.payment_events (provider, event_id, event_type, payload_hash, payload)
  values ('dev', p_id, 'subscription.updated', md5(p_id), '{}') returning id;
$$;
create or replace function pg_temp.sub(p_status text, p_plan text, p_at text,
  p_start text default (date_trunc('day', now()) - interval '1 day')::text,
  p_end text default (date_trunc('day', now()) - interval '1 day' + interval '1 month')::text,
  p_cancel boolean default false)
returns jsonb language sql as $$
  select jsonb_build_object(
    'provider_subscription_id', 'sub_1', 'provider_customer_id', 'ctm_1',
    'user_id', '77777777-7777-7777-7777-777777777777', 'plan_code', p_plan, 'status', p_status,
    'current_period_start', p_start, 'current_period_end', p_end,
    'cancel_at_period_end', p_cancel, 'occurred_at', p_at);
$$;
create or replace function pg_temp.balance(p_user uuid) returns int language sql as $$
  select balance from public.credit_wallets where user_id = p_user;
$$;

-- Activation → subscription + plan allowance + entitlement + business event.
select is(public.billing_apply_event(pg_temp.event('e1'), pg_temp.sub('active', 'research_monthly', '2026-12-01 00:00:05+00')),
          'applied', 'activation applied');
select is((select status from public.subscriptions where provider_subscription_id = 'sub_1'), 'active', 'subscription active');
select is(pg_temp.balance('77777777-7777-7777-7777-777777777777'), 60, 'credits reset to plan allowance');
select ok(public.user_allows_deep('77777777-7777-7777-7777-777777777777'), 'paid plan allows deep');
select is((select count(*)::int from public.user_events
            where user_id = '77777777-7777-7777-7777-777777777777' and event_name = 'purchase_completed'), 1, 'purchase_completed recorded');

-- Same event again (retry) → duplicate, nothing changes.
update public.credit_wallets set balance = 40 where user_id = '77777777-7777-7777-7777-777777777777';
select is(public.billing_apply_event((select id from public.payment_events where event_id = 'e1'), pg_temp.sub('active', 'research_monthly', '2026-12-01 00:00:05+00')),
          'duplicate', 'processed event is a duplicate');
-- A second event inside the same cycle does not re-grant.
select is(public.billing_apply_event(pg_temp.event('e2'), pg_temp.sub('active', 'research_monthly', '2026-12-02 00:00:00+00')),
          'applied', 'update in same cycle applied');
select is(pg_temp.balance('77777777-7777-7777-7777-777777777777'), 40, 'same cycle is granted only once');

-- Out-of-order: an older event never overwrites newer state.
select is(public.billing_apply_event(pg_temp.event('e0'), pg_temp.sub('past_due', 'research_monthly', '2026-11-30 00:00:00+00')),
          'stale', 'older event is stale');
select is((select status from public.subscriptions where provider_subscription_id = 'sub_1'), 'active', 'stale event ignored');

-- Upgrade inside the cycle → new key → reset to the new allowance.
select is(public.billing_apply_event(pg_temp.event('e3'), pg_temp.sub('active', 'founding_monthly', '2026-12-03 00:00:00+00')),
          'applied', 'plan change applied');
select is(pg_temp.balance('77777777-7777-7777-7777-777777777777'), 150, 'upgrade resets to new allowance');

-- Cancel at period end keeps access.
select public.billing_apply_event(pg_temp.event('e4'), pg_temp.sub('active', 'founding_monthly', '2026-12-04 00:00:00+00', p_cancel => true));
select ok((select cancel_at_period_end from public.subscriptions where provider_subscription_id = 'sub_1'), 'cancel scheduled');
select ok(public.user_allows_deep('77777777-7777-7777-7777-777777777777'), 'access kept until period end');

-- Past due: access kept, no new grant on renewal.
select public.billing_apply_event(pg_temp.event('e5'), pg_temp.sub('past_due', 'founding_monthly', '2026-12-05 00:00:00+00',
  '2027-01-01 00:00:00+00', '2027-02-01 00:00:00+00'));
select is(public.credit_grant_for_user('77777777-7777-7777-7777-777777777777', '2027-01-02 00:00:00+00'), null, 'past_due gets no new credits');
select ok(public.user_allows_deep('77777777-7777-7777-7777-777777777777'), 'past_due keeps access');

-- Canceled: access ends, event recorded.
select public.billing_apply_event(pg_temp.event('e6'), pg_temp.sub('canceled', 'founding_monthly', '2026-12-06 00:00:00+00'));
select ok(not public.user_allows_deep('77777777-7777-7777-7777-777777777777'), 'canceled loses paid access');
select is((select count(*)::int from public.user_events
            where user_id = '77777777-7777-7777-7777-777777777777' and event_name = 'subscription_canceled'), 1, 'subscription_canceled recorded');

-- Bad input fails loudly (webhook stores the error and the provider retries).
select throws_ok($$ select public.billing_apply_event(pg_temp.event('e7'), pg_temp.sub('active', 'free', '2026-12-07 00:00:00+00')) $$,
                 'P0005', 'unknown_plan', 'free/unknown plan rejected');

-- User resolved through billing_customers when the event has no custom_data.
insert into public.billing_customers (provider, provider_customer_id, user_id)
values ('dev', 'ctm_2', '88888888-8888-8888-8888-888888888888');
select is(public.billing_apply_event(pg_temp.event('e8'),
  pg_temp.sub('active', 'research_monthly', '2026-12-08 00:00:00+00') - 'user_id'
    || '{"provider_subscription_id":"sub_2","provider_customer_id":"ctm_2"}'), 'applied', 'event without user_id applied');
select is((select user_id from public.subscriptions where provider_subscription_id = 'sub_2'),
          '88888888-8888-8888-8888-888888888888'::uuid, 'user resolved via billing_customers');
update public.subscriptions set status = 'canceled' where provider_subscription_id = 'sub_2';

-- Yearly plan: monthly grants inside the paid year, none past period end.
update public.subscriptions set status = 'canceled' where user_id = '77777777-7777-7777-7777-777777777777';
insert into public.subscriptions (user_id, plan_id, provider, provider_subscription_id, status, current_period_start, current_period_end)
select '77777777-7777-7777-7777-777777777777', id, 'dev', 'sub_y', 'active', '2026-01-31 00:00:00+00', '2027-01-31 00:00:00+00'
  from public.plans where code = 'research_yearly';
update public.credit_wallets set balance = 5 where user_id = '77777777-7777-7777-7777-777777777777';
select is(public.credit_grant_for_user('77777777-7777-7777-7777-777777777777', '2026-03-01 00:00:00+00'), 60, 'yearly plan monthly grant');
select ok(exists (select 1 from public.credit_transactions where idempotency_key =
  'period:77777777-7777-7777-7777-777777777777:research_yearly:2026-02-28T00:00:00Z'), 'month-end anchor clamps to Feb 28');
select is(public.credit_grant_for_user('77777777-7777-7777-7777-777777777777', '2027-02-15 00:00:00+00'), null, 'no grant past paid period');

-- Free users: nothing in month 0, allowance every month after sign-up; sweep covers them.
select is(public.credit_grant_for_user('88888888-8888-8888-8888-888888888888', '2026-01-20 00:00:00+00'), null, 'free month 0 uses signup grant');
update public.credit_wallets set balance = 0 where user_id = '88888888-8888-8888-8888-888888888888';
select public.credit_grant_due('2026-02-11 00:00:00+00');
select is(pg_temp.balance('88888888-8888-8888-8888-888888888888'), 3, 'free allowance granted by the sweep');

-- Clients cannot call billing functions.
set local role authenticated;
set local request.jwt.claims = '{"sub":"77777777-7777-7777-7777-777777777777","role":"authenticated"}';
select throws_ok($$ select public.credit_grant_for_user('77777777-7777-7777-7777-777777777777') $$, '42501', null,
                 'client cannot call billing functions');

select throws_ok($$ select * from public.billing_customers $$, '42501', null, 'client cannot read billing_customers');

select * from finish();
rollback;
