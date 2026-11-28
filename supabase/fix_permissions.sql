-- ============================================================
-- Fix Service Role Permissions & RLS Infinite Recursion
-- Run this in: Supabase Dashboard > SQL Editor > New Query
-- (Safe to run anytime — does NOT delete any users or data)
-- ============================================================

-- 1. Grant schema & table privileges so authenticated users and service_role can access tables
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to authenticated, service_role;
grant all on all sequences in schema public to authenticated, service_role;
grant all on all routines in schema public to authenticated, service_role;

-- 2. Helper function to read current user's role without triggering RLS recursion
create or replace function public.current_user_role()
returns user_role
language sql
security definer
stable
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

grant execute on function public.current_user_role() to authenticated, service_role;

-- 3. Replace recursive RLS policies with non-recursive ones
drop policy if exists "profiles: own read" on public.profiles;
create policy "profiles: own read"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "profiles: hr_admin read all" on public.profiles;
create policy "profiles: hr_admin read all"
  on public.profiles for select
  using (public.current_user_role() in ('hr', 'admin'));

drop policy if exists "profiles: own update" on public.profiles;
create policy "profiles: own update"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "profiles: admin update" on public.profiles;
create policy "profiles: admin update"
  on public.profiles for update
  using (public.current_user_role() in ('hr', 'admin'));

drop policy if exists "modules: admin write" on public.modules;
drop policy if exists "modules: hr_admin write" on public.modules;
create policy "modules: hr_admin write"
  on public.modules for all
  using (public.current_user_role() in ('hr', 'admin'));

drop policy if exists "quizzes: admin write" on public.quizzes;
drop policy if exists "quizzes: hr_admin write" on public.quizzes;
create policy "quizzes: hr_admin write"
  on public.quizzes for all
  using (public.current_user_role() in ('hr', 'admin'));

drop policy if exists "submissions: hr_admin read all" on public.submissions;
create policy "submissions: hr_admin read all"
  on public.submissions for select
  using (public.current_user_role() in ('hr', 'admin'));

drop policy if exists "progress: hr_admin read all" on public.progress;
create policy "progress: hr_admin read all"
  on public.progress for select
  using (public.current_user_role() in ('hr', 'admin'));
