-- ============================================================
-- Seed 4 Test Users (2 Interns, 1 HR, 1 Admin) + Enhanced RLS
-- Run this in: Supabase Dashboard > SQL Editor > New Query
-- ============================================================

create extension if not exists pgcrypto;

do $$
declare
  v_intern1_id uuid := '11111111-1111-1111-1111-111111111111';
  v_intern2_id uuid := '22222222-2222-2222-2222-222222222222';
  v_hr_id      uuid := '33333333-3333-3333-3333-333333333333';
  v_admin_id   uuid := '44444444-4444-4444-4444-444444444444';
  v_pw_hash    text := crypt('Password123!', gen_salt('bf'));
begin
  -- Remove previous test accounts if re-running this script
  delete from auth.users
  where email in (
    'intern1@company.com',
    'intern2@company.com',
    'hr@company.com',
    'admin@company.com'
  );

  -- 1. Insert into auth.users (triggers handle_new_user -> creates profiles)
  insert into auth.users (
    id, instance_id, aud, role, email, encrypted_password,
    email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change
  ) values
    (
      v_intern1_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'intern1@company.com', v_pw_hash, now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Alex Intern"}'::jsonb,
      now(), now(), '', '', '', ''
    ),
    (
      v_intern2_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'intern2@company.com', v_pw_hash, now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Maya Intern"}'::jsonb,
      now(), now(), '', '', '', ''
    ),
    (
      v_hr_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'hr@company.com', v_pw_hash, now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Sarah HR"}'::jsonb,
      now(), now(), '', '', '', ''
    ),
    (
      v_admin_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'admin@company.com', v_pw_hash, now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Admin User"}'::jsonb,
      now(), now(), '', '', '', ''
    );

  -- 2. Insert matching auth.identities (required by Supabase signInWithPassword)
  insert into auth.identities (
    id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at
  ) values
    (v_intern1_id, v_intern1_id, jsonb_build_object('sub', v_intern1_id::text, 'email', 'intern1@company.com'), 'email', v_intern1_id::text, now(), now(), now()),
    (v_intern2_id, v_intern2_id, jsonb_build_object('sub', v_intern2_id::text, 'email', 'intern2@company.com'), 'email', v_intern2_id::text, now(), now(), now()),
    (v_hr_id,      v_hr_id,      jsonb_build_object('sub', v_hr_id::text,      'email', 'hr@company.com'),      'email', v_hr_id::text,      now(), now(), now()),
    (v_admin_id,   v_admin_id,   jsonb_build_object('sub', v_admin_id::text,   'email', 'admin@company.com'),   'email', v_admin_id::text,   now(), now(), now());

  -- 3. Set exact roles & authorization in public.profiles
  update public.profiles set role = 'intern', full_name = 'Alex Intern', is_authorized = false where id = v_intern1_id;
  update public.profiles set role = 'intern', full_name = 'Maya Intern', is_authorized = true  where id = v_intern2_id;
  update public.profiles set role = 'hr',     full_name = 'Sarah HR',    is_authorized = true  where id = v_hr_id;
  update public.profiles set role = 'admin',  full_name = 'Admin User',  is_authorized = true  where id = v_admin_id;
end $$;

-- ============================================================
-- Fix Grants + RLS Recursion + Enhanced RLS Rules
-- ============================================================

grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to authenticated, service_role;
grant all on all sequences in schema public to authenticated, service_role;

create or replace function public.current_user_role()
returns user_role
language sql
security definer
stable
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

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
