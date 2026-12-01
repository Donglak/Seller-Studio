-- Sprint 5: Billing — subscription lifecycle from normalized provider events + periodic credit grants.
-- Called only by Edge Functions (service role) and pg_cron. See docs/BILLING.md.

-- ---------------------------------------------------------------------------
-- Schema
-- ---------------------------------------------------------------------------
alter table public.subscriptions
  add column last_event_at timestamptz;   -- provider occurred_at of the last applied event (out-of-order guard)

comment on column public.subscriptions.provider is '''paddle'' | ''dev'' (local only) | ''internal'' (manual grant)';

-- Provider customer ↔ user, written by create-checkout. Lets the webhook resolve the user even when
-- an event carries no custom_data. Service role only (RLS on, no client policies).
create table public.billing_customers (
  provider             text not null,
  provider_customer_id text not null,
  user_id              uuid not null references auth.users(id) on delete cascade,
  created_at           timestamptz not null default now(),
  primary key (provider, provider_customer_id)
);
create index billing_customers_user_idx on public.billing_customers(user_id);
alter table public.billing_customers enable row level security;
revoke all on public.billing_customers from anon, authenticated;

-- At most one live subscription per user. A conflicting event fails and is retried by the provider.
create unique index subscriptions_one_live_per_user
  on public.subscriptions (user_id) where status in ('trialing','active','past_due');

-- ---------------------------------------------------------------------------
-- Credit periods (D-13: monthly allowance, no rollover).
--   * active/trialing subscription → plan allowance each month from current_period_start
--     (a yearly plan gets 12 monthly grants inside its paid year);
--   * past_due → nothing new (existing balance is kept during dunning);
--   * no live subscription → Free allowance each month from sign-up (month 0 = signup_grant).
-- Key: period:<user>:<plan_code>:<cycle start, ISO UTC> — webhook and cron share it, so a cycle
-- is granted at most once; a plan change inside a cycle uses a new key and resets to the new plan.
-- ---------------------------------------------------------------------------
create or replace function public.credit_cycle_start(p_anchor timestamptz, p_now timestamptz)
returns timestamptz language plpgsql stable set search_path = '' as $$
declare
  v_age    interval := age(p_now, p_anchor);
  v_months int := (extract(year from v_age) * 12 + extract(month from v_age))::int;
begin
  if p_now < p_anchor then return null; end if;
  if p_anchor + make_interval(months => v_months) > p_now then v_months := v_months - 1; end if;
  return p_anchor + make_interval(months => v_months);
end $$;

create or replace function public.credit_grant_for_user(p_user uuid, p_now timestamptz default now())
returns int language plpgsql security definer set search_path = '' as $$
declare
  v_sub    record;
  v_anchor timestamptz;
  v_cycle  timestamptz;
  v_plan   text;
  v_amount int;
begin
  select s.status, s.current_period_start, s.current_period_end, p.code, p.credits_per_period
    into v_sub
    from public.subscriptions s join public.plans p on p.id = s.plan_id
   where s.user_id = p_user and s.status in ('trialing','active','past_due')
   limit 1;

  if found then
    if v_sub.status = 'past_due' or v_sub.current_period_start is null then
      return null;
    end if;
    v_cycle := public.credit_cycle_start(v_sub.current_period_start, p_now);
    -- Never grant past the paid period (a missed renewal webhook must not create free months).
    if v_cycle is null or (v_sub.current_period_end is not null and v_cycle >= v_sub.current_period_end) then
      return null;
    end if;
    v_plan := v_sub.code;
    v_amount := v_sub.credits_per_period;
  else
    select created_at into v_anchor from public.profiles where id = p_user;
    if v_anchor is null then return null; end if;
    v_cycle := public.credit_cycle_start(v_anchor, p_now);
    if v_cycle is null or v_cycle = v_anchor then
      return null;   -- month 0 is covered by the signup grant
    end if;
    select code, credits_per_period into v_plan, v_amount from public.plans where code = 'free';
  end if;

  return public.credit_reset_period(
    p_user, v_amount,
    'period:' || p_user::text || ':' || v_plan || ':' || to_char(v_cycle at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'));
end $$;

-- Hourly sweep (pg_cron). Cheap no-op for users whose current cycle is already granted.
create or replace function public.credit_grant_due(p_now timestamptz default now())
returns int language plpgsql security definer set search_path = '' as $$
declare
  v_user  uuid;
  v_count int := 0;
begin
  for v_user in select user_id from public.credit_wallets loop
    begin
      if public.credit_grant_for_user(v_user, p_now) is not null then
        v_count := v_count + 1;
      end if;
    exception when others then
      raise warning 'credit_grant_due failed for %: %', v_user, sqlerrm;   -- one bad row must not block the rest
    end;
  end loop;
  return v_count;
end $$;

-- ---------------------------------------------------------------------------
-- Apply one normalized provider event (already stored in payment_events by the webhook).
-- p_sub (null ⇒ event not relevant, just mark processed):
--   { provider_subscription_id, provider_customer_id, user_id, plan_code, status,
--     current_period_start, current_period_end, cancel_at_period_end, occurred_at }
-- Returns 'applied' | 'duplicate' | 'ignored' | 'stale'.
-- Errors: P0002 payment_event_not_found, P0005 unknown_plan, P0006 unknown_user
-- ---------------------------------------------------------------------------
create or replace function public.billing_apply_event(p_event uuid, p_sub jsonb)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_event    public.payment_events;
  v_existing public.subscriptions;
  v_plan     public.plans;
  v_user     uuid;
  v_status   text := p_sub->>'status';
  v_at       timestamptz := coalesce((p_sub->>'occurred_at')::timestamptz, now());
begin
  select * into v_event from public.payment_events where id = p_event for update;
  if not found then
    raise exception 'payment_event_not_found' using errcode = 'P0002';
  end if;
  if v_event.processed_at is not null then
    return 'duplicate';
  end if;

  if p_sub is null then
    update public.payment_events set processed_at = now(), error = null where id = p_event;
    return 'ignored';
  end if;

  select * into v_existing from public.subscriptions
   where provider = v_event.provider and provider_subscription_id = p_sub->>'provider_subscription_id'
   for update;

  -- Out-of-order delivery: an older event never overwrites newer state.
  if found and v_existing.last_event_at is not null and v_existing.last_event_at > v_at then
    update public.payment_events set processed_at = now(), error = null where id = p_event;
    return 'stale';
  end if;

  select * into v_plan from public.plans where code = p_sub->>'plan_code' and interval <> 'none';
  if not found then
    raise exception 'unknown_plan' using errcode = 'P0005';
  end if;

  v_user := coalesce(
    v_existing.user_id,
    (p_sub->>'user_id')::uuid,
    (select c.user_id from public.billing_customers c
      where c.provider = v_event.provider and c.provider_customer_id = p_sub->>'provider_customer_id'));
  if v_user is null or not exists (select 1 from auth.users where id = v_user) then
    raise exception 'unknown_user' using errcode = 'P0006';
  end if;

  if v_existing.id is null then
    insert into public.subscriptions (user_id, plan_id, provider, provider_subscription_id, provider_customer_id,
                                      status, current_period_start, current_period_end, cancel_at_period_end, last_event_at)
    values (v_user, v_plan.id, v_event.provider, p_sub->>'provider_subscription_id', p_sub->>'provider_customer_id',
            v_status, (p_sub->>'current_period_start')::timestamptz, (p_sub->>'current_period_end')::timestamptz,
            coalesce((p_sub->>'cancel_at_period_end')::boolean, false), v_at);
  else
    update public.subscriptions set
      plan_id              = v_plan.id,
      provider_customer_id = coalesce(p_sub->>'provider_customer_id', provider_customer_id),
      status               = v_status,
      current_period_start = coalesce((p_sub->>'current_period_start')::timestamptz, current_period_start),
      current_period_end   = coalesce((p_sub->>'current_period_end')::timestamptz, current_period_end),
      cancel_at_period_end = coalesce((p_sub->>'cancel_at_period_end')::boolean, false),
      last_event_at        = v_at
    where id = v_existing.id;
  end if;

  -- Business events for the cross-sell engine / funnel.
  if v_status in ('active','trialing') and coalesce(v_existing.status, '') not in ('active','trialing','past_due') then
    insert into public.user_events (user_id, event_name, properties)
    values (v_user, 'purchase_completed', jsonb_build_object('plan', v_plan.code, 'provider', v_event.provider));
  elsif v_status = 'canceled' and coalesce(v_existing.status, '') <> 'canceled' then
    insert into public.user_events (user_id, event_name, properties)
    values (v_user, 'subscription_canceled', jsonb_build_object('plan', v_plan.code, 'provider', v_event.provider));
  end if;

  perform public.credit_grant_for_user(v_user);

  update public.payment_events set processed_at = now(), error = null where id = p_event;
  return 'applied';
end $$;

revoke execute on function public.credit_cycle_start(timestamptz, timestamptz) from public, anon, authenticated;
revoke execute on function public.credit_grant_for_user(uuid, timestamptz) from public, anon, authenticated;
revoke execute on function public.credit_grant_due(timestamptz) from public, anon, authenticated;
revoke execute on function public.billing_apply_event(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.credit_grant_for_user(uuid, timestamptz) to service_role;
grant execute on function public.credit_grant_due(timestamptz) to service_role;
grant execute on function public.billing_apply_event(uuid, jsonb) to service_role;

-- ---------------------------------------------------------------------------
-- Schedule
-- ---------------------------------------------------------------------------
create extension if not exists pg_cron;
select cron.schedule('credit-grant-due', '7 * * * *', $$select public.credit_grant_due()$$);
