begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

-- Two users; trigger bootstraps profile, workspace, wallet and 3 free credits.
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'a@test.local'),
  ('22222222-2222-2222-2222-222222222222', 'b@test.local');

select is((select balance from public.credit_wallets where user_id = '11111111-1111-1111-1111-111111111111'),
          3, 'signup grants free credits');
select is((select count(*)::int from public.workspaces where owner_id = '11111111-1111-1111-1111-111111111111'),
          1, 'signup creates a default workspace');

-- Ledger: debit, idempotent retry, insufficient funds, refund.
select is(public.credit_apply('11111111-1111-1111-1111-111111111111', -1, 'reserve', 'job:1'), 2, 'reserve debits');
select is(public.credit_apply('11111111-1111-1111-1111-111111111111', -1, 'reserve', 'job:1'), 2, 'retry with same key is a no-op');
select throws_ok($$ select public.credit_apply('11111111-1111-1111-1111-111111111111', -5, 'reserve', 'job:2') $$,
                 'P0001', 'insufficient_credits', 'cannot go negative');
select is(public.credit_apply('11111111-1111-1111-1111-111111111111', 1, 'refund', 'job:1:refund'), 3, 'refund credits back');
select is(public.credit_reset_period('11111111-1111-1111-1111-111111111111', 60, 'period:2026-12'), 60, 'period reset sets allowance');

-- Entitlements: free user gets research only.
select results_eq($$ select public.user_modules('11111111-1111-1111-1111-111111111111') $$,
                  $$ values ('research'::text) $$, 'free user can use research');

-- RLS as user A.
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

select is((select count(*)::int from public.credit_wallets), 1, 'user sees only own wallet');
select is((select count(*)::int from public.workspaces), 1, 'user sees only own workspace');
select throws_ok($$ update public.credit_wallets set balance = 999 $$, '42501', null, 'client cannot write wallet balance');
select throws_ok($$ select public.credit_apply('11111111-1111-1111-1111-111111111111', 100, 'adjustment', 'hack') $$,
                 '42501', null, 'client cannot call credit_apply');

select * from finish();
rollback;
