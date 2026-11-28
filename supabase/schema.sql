-- ============================================================
-- Intern Readiness Portal — Supabase Schema
-- Run this in: Supabase Dashboard > SQL Editor > New Query
-- ============================================================

-- ── 0. Extensions ────────────────────────────────────────────
create extension if not exists "uuid-ossp";

-- ── 1. Custom ENUM types ──────────────────────────────────────
create type user_role   as enum ('intern', 'hr', 'admin');
create type module_status as enum ('locked', 'in_progress', 'completed');

-- ── 2. Tables ─────────────────────────────────────────────────

-- profiles: extends Supabase auth.users (1-to-1)
create table public.profiles (
  id            uuid        primary key references auth.users(id) on delete cascade,
  role          user_role   not null default 'intern',
  full_name     text        not null default '',
  is_authorized boolean     not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- modules: learning content units
create table public.modules (
  id          uuid        primary key default uuid_generate_v4(),
  title       text        not null,
  content     text        not null default '',
  order_index integer     not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- quizzes: questions per module
create table public.quizzes (
  id             uuid        primary key default uuid_generate_v4(),
  module_id      uuid        not null references public.modules(id) on delete cascade,
  question       text        not null,
  options        jsonb       not null,  -- e.g. ["Option A", "Option B", "Option C", "Option D"]
  correct_answer text        not null,
  created_at     timestamptz not null default now()
);

-- submissions: each quiz attempt by an intern
create table public.submissions (
  id          uuid        primary key default uuid_generate_v4(),
  user_id     uuid        not null references public.profiles(id) on delete cascade,
  module_id   uuid        not null references public.modules(id) on delete cascade,
  score       numeric(5,2) not null check (score >= 0 and score <= 100),
  passed      boolean     not null default false,
  created_at  timestamptz not null default now()
);

-- progress: per-user, per-module status
create table public.progress (
  id          uuid          primary key default uuid_generate_v4(),
  user_id     uuid          not null references public.profiles(id) on delete cascade,
  module_id   uuid          not null references public.modules(id) on delete cascade,
  status      module_status not null default 'locked',
  updated_at  timestamptz   not null default now(),
  unique(user_id, module_id)  -- one row per intern per module
);

-- ── 3. Indexes ────────────────────────────────────────────────
create index idx_quizzes_module_id    on public.quizzes(module_id);
create index idx_submissions_user_id  on public.submissions(user_id);
create index idx_submissions_module_id on public.submissions(module_id);
create index idx_progress_user_id     on public.progress(user_id);
create index idx_progress_module_id   on public.progress(module_id);
create index idx_modules_order_index  on public.modules(order_index);

-- ── 4. Auto-create profile on sign-up ────────────────────────
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    'intern'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ── 5. Auto-update updated_at timestamps ─────────────────────
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute procedure public.set_updated_at();

create trigger set_modules_updated_at
  before update on public.modules
  for each row execute procedure public.set_updated_at();

-- ── 6. Row-Level Security (RLS) & Grants ──────────────────────
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to authenticated, service_role;
grant all on all sequences in schema public to authenticated, service_role;

alter table public.profiles    enable row level security;
alter table public.modules     enable row level security;
alter table public.quizzes     enable row level security;
alter table public.submissions enable row level security;
alter table public.progress    enable row level security;

-- Helper function to read current user's role without triggering RLS recursion
create or replace function public.current_user_role()
returns user_role
language sql
security definer
stable
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- profiles: users can read their own; HR/Admin can read all
create policy "profiles: own read"
  on public.profiles for select
  using (auth.uid() = id);

create policy "profiles: hr_admin read all"
  on public.profiles for select
  using (public.current_user_role() in ('hr', 'admin'));

-- profiles: users can update their own full_name (role & is_authorized guarded in app/triggers)
create policy "profiles: own update"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "profiles: admin update"
  on public.profiles for update
  using (public.current_user_role() in ('hr', 'admin'));

-- modules: everyone authenticated can read; hr and admin can write
create policy "modules: authenticated read"
  on public.modules for select
  using (auth.role() = 'authenticated');

create policy "modules: hr_admin write"
  on public.modules for all
  using (public.current_user_role() in ('hr', 'admin'));

-- quizzes: authenticated can read; hr and admin can write
create policy "quizzes: authenticated read"
  on public.quizzes for select
  using (auth.role() = 'authenticated');

create policy "quizzes: hr_admin write"
  on public.quizzes for all
  using (public.current_user_role() in ('hr', 'admin'));

-- submissions: interns see own; hr/admin see all
create policy "submissions: own read"
  on public.submissions for select
  using (auth.uid() = user_id);

create policy "submissions: hr_admin read all"
  on public.submissions for select
  using (public.current_user_role() in ('hr', 'admin'));

create policy "submissions: intern insert own"
  on public.submissions for insert
  with check (auth.uid() = user_id);

-- progress: interns see/update own; hr/admin see all
create policy "progress: own read"
  on public.progress for select
  using (auth.uid() = user_id);

create policy "progress: hr_admin read all"
  on public.progress for select
  using (public.current_user_role() in ('hr', 'admin'));

create policy "progress: own upsert"
  on public.progress for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ── 7. Seed: one sample module + quiz (for Phase Test) ───────
insert into public.modules (id, title, content, order_index) values
  ('00000000-0000-0000-0000-000000000001', 'Company Orientation', 'Welcome to the Intern Readiness Portal. This module covers company policies, culture, and your first-week checklist.', 1);

insert into public.quizzes (module_id, question, options, correct_answer) values
  ('00000000-0000-0000-0000-000000000001', 'What is the minimum passing score for a quiz?', '["60%", "70%", "80%", "90%"]', '80%'),
  ('00000000-0000-0000-0000-000000000001', 'Which role can authorize interns?', '["Intern", "HR", "Guest", "Observer"]', 'HR');
