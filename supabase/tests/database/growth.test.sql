begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

insert into auth.users (id, email) values
  ('33333333-3333-3333-3333-333333333333', 'c@test.local'),
  ('44444444-4444-4444-4444-444444444444', 'd@test.local');

set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}';

-- Entitlements.
select results_eq($$ select public.my_modules() $$, $$ values ('research'::text) $$, 'my_modules returns own modules');
select throws_ok($$ select public.user_modules('44444444-4444-4444-4444-444444444444') $$,
                 '42501', null, 'clients cannot query other users entitlements');

-- Waitlist.
select ok(public.join_waitlist('product-factory'), 'can join a planned module waitlist');
select ok(public.join_waitlist('product-factory'), 'joining twice is idempotent');
select is((select count(*)::int from public.waitlist_entries), 1, 'one waitlist row');
select throws_ok($$ select public.join_waitlist('research') $$, 'P0001', 'module_not_waitlistable', 'active module has no waitlist');
select throws_ok($$ insert into public.waitlist_entries (user_id, module_id)
                    select '33333333-3333-3333-3333-333333333333', id from public.modules where slug = 'planner' $$,
                 '42501', null, 'direct waitlist insert is blocked');

-- Events.
select lives_ok($$ insert into public.user_events (user_id, event_name) values ('33333333-3333-3333-3333-333333333333', 'dashboard_viewed') $$,
                'user can record own event');
select throws_ok($$ insert into public.user_events (user_id, event_name) values ('44444444-4444-4444-4444-444444444444', 'dashboard_viewed') $$,
                 '42501', null, 'user cannot record events for others');
select throws_ok($$ insert into public.user_events (user_id, event_name) values ('33333333-3333-3333-3333-333333333333', 'Bad Name!') $$,
                 '42501', null, 'clients can only log allowlisted event names');

select * from finish();
rollback;
