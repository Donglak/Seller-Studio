-- Sprint 8: beta feedback. Clients submit through submit_feedback() only (rate-limited); read by the team
-- with the service role / Studio (docs/LAUNCH.md). No client read or write grants on the table.
create table public.feedback (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  page       text,
  message    text not null check (char_length(message) between 3 and 2000),
  created_at timestamptz not null default now()
);
create index feedback_created_idx on public.feedback(created_at desc);
alter table public.feedback enable row level security;
revoke all on public.feedback from anon, authenticated;

-- Errors: 42501 not_authenticated, P0010 feedback_rate_limit (max 10 per user per 24 h), 22023 invalid message.
create or replace function public.submit_feedback(p_message text, p_page text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_id  uuid;
  v_msg text := trim(coalesce(p_message, ''));
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  if char_length(v_msg) < 3 or char_length(v_msg) > 2000 then
    raise exception 'invalid_feedback' using errcode = '22023';
  end if;
  if (select count(*) from public.feedback where user_id = auth.uid() and created_at > now() - interval '24 hours') >= 10 then
    raise exception 'feedback_rate_limit' using errcode = 'P0010';
  end if;
  insert into public.feedback (user_id, page, message) values (auth.uid(), left(p_page, 200), v_msg)
  returning id into v_id;
  return v_id;
end $$;
revoke execute on function public.submit_feedback(text, text) from public, anon;
grant execute on function public.submit_feedback(text, text) to authenticated;
