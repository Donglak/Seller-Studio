-- Sprint 2: entitlements hardening + waitlist/events helpers.
-- user_modules(p_user) is SECURITY DEFINER and takes an arbitrary user id, so clients
-- could read other users' entitlements. Clients now use my_modules(); the parameterised
-- version is reserved for Edge Functions (service role).

revoke execute on function public.user_modules(uuid) from public, anon, authenticated;
grant execute on function public.user_modules(uuid) to service_role;

create or replace function public.my_modules()
returns setof text language sql stable security definer set search_path = '' as $$
  select public.user_modules(auth.uid()) where auth.uid() is not null;
$$;
revoke execute on function public.my_modules() from public, anon;
grant execute on function public.my_modules() to authenticated;

-- Join a module's waitlist by slug (idempotent). Only planned modules accept sign-ups.
create or replace function public.join_waitlist(p_slug text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_module uuid;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  select id into v_module from public.modules where slug = p_slug and status = 'planned';
  if v_module is null then
    raise exception 'module_not_waitlistable' using errcode = 'P0001';
  end if;
  insert into public.waitlist_entries (user_id, module_id) values (auth.uid(), v_module)
  on conflict do nothing;
  insert into public.user_events (user_id, event_name, properties)
  values (auth.uid(), 'waitlist_joined', jsonb_build_object('module', p_slug));
  return true;
end $$;
revoke execute on function public.join_waitlist(text) from public, anon;
grant execute on function public.join_waitlist(text) to authenticated;

-- Waitlist rows are written only through join_waitlist().
drop policy if exists "own insert" on public.waitlist_entries;
revoke insert, update, delete on public.waitlist_entries from anon, authenticated;

-- Event names are a closed set at the DB edge too (keeps the cross-sell engine's input clean).
alter table public.user_events
  add constraint user_events_name_format check (event_name ~ '^[a-z][a-z0-9_]{2,63}$');
