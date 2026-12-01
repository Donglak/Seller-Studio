begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

insert into auth.users (id, email) values ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'fb@test.local');

set local role anon;
select throws_ok($$ select public.submit_feedback('hello there') $$, '42501', null, 'anon cannot submit feedback');

set local role authenticated;
set local request.jwt.claims = '{"sub":"dddddddd-dddd-dddd-dddd-dddddddddddd","role":"authenticated"}';
select isnt(public.submit_feedback('  The keyword tab is great  ', '/apps/research'), null, 'signed-in user submits feedback');
select throws_ok($$ select public.submit_feedback('x') $$, '22023', null, 'too-short message rejected');
select throws_ok($$ select * from public.feedback $$, '42501', null, 'clients cannot read feedback');
select throws_ok($$ insert into public.feedback (user_id, message) values ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'direct') $$,
                 '42501', null, 'clients cannot insert directly');
select lives_ok($$ select public.submit_feedback('note ' || g) from generate_series(2, 10) g $$, 'up to 10 per day');
select throws_ok($$ select public.submit_feedback('one too many') $$, 'P0010', 'feedback_rate_limit', 'rate limit after 10 per day');

select * from finish();
rollback;
