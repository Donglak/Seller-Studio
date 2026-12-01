-- Sprint 7 security review (docs/SECURITY.md): least-privilege table grants for client roles.
-- RLS already blocked these paths; this removes the table-level privileges themselves (defense in depth).

-- 1. Client roles never TRUNCATE (bypasses RLS), REFERENCE or add TRIGGERs; anon never writes.
revoke truncate, references, trigger on all tables in schema public from anon, authenticated;
revoke insert, update, delete on all tables in schema public from anon;

-- Future tables start with read-only grants for client roles (writes must be granted explicitly).
alter default privileges for role postgres in schema public
  revoke insert, update, delete, truncate, references, trigger on tables from anon, authenticated;

-- 2. Signed-in clients: only the writes the app performs.
--    workspaces.name · product_ideas.is_saved · profiles display fields · recommendations.status (column grants
--    already exist for the last three) · user_events insert (client business events only).
revoke insert, update, delete on public.projects from authenticated;
revoke insert, delete on public.workspaces, public.profiles, public.product_ideas, public.recommendations from authenticated;
revoke update on public.workspaces from authenticated;
grant update (name) on public.workspaces to authenticated;
revoke update, delete on public.user_events from authenticated;

-- Projects are created/updated only by SQL functions (research jobs, Free Tool claim).
drop policy if exists "member all" on public.projects;
create policy "member read" on public.projects for select to authenticated using (public.is_workspace_member(workspace_id));

-- Extra workspaces are a later feature (multi-workspace); the default one comes from handle_new_user().
drop policy if exists "owner insert" on public.workspaces;

-- Clients may only log their own UI business events; lifecycle events (purchase, research, claim, waitlist)
-- are written by SQL functions and cannot be forged from the browser.
drop policy if exists "own insert" on public.user_events;
create policy "own client events" on public.user_events for insert to authenticated
  with check (
    user_id = auth.uid()
    and event_name in ('dashboard_viewed', 'idea_saved', 'create_product_clicked',
                       'upgrade_prompt_viewed', 'upgrade_prompt_clicked')
  );

-- 3. Functions: the trigger function is never callable directly; the RLS helper is for signed-in users only.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.is_workspace_member(uuid) from public, anon;
grant execute on function public.is_workspace_member(uuid) to authenticated;

alter default privileges for role postgres in schema public revoke execute on functions from public, anon;
