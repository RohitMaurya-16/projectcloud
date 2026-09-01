-- ============================================================
-- ProjectCloud — Full Initial Schema + RLS Policies
-- Run this entire file in the Supabase SQL Editor (or via
-- supabase db push if using the CLI).
-- ============================================================


-- ============================================================
-- 0. EXTENSIONS
-- ============================================================
-- Enable pgcrypto for uuid generation (Supabase enables this by default,
-- but we declare it here to be explicit and safe).
create extension if not exists "pgcrypto";


-- ============================================================
-- 1. PROFILES TABLE
-- ============================================================
-- Mirrors auth.users 1-to-1.
-- role: 'student' | 'institute'
-- Every new sign-up triggers the function below to auto-create a row here.

create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text,
  avatar_url  text,
  bio         text,
  website     text,
  role        text not null default 'student'
                check (role in ('student', 'institute')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on column public.profiles.role is
  'student = regular user; institute = can post events';

-- Auto-create a profile row whenever a new user signs up via Auth.
-- This fires on auth.users INSERT so no application code is required.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, avatar_url, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'avatar_url', ''),
    coalesce(new.raw_user_meta_data->>'role', 'student')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Auto-update updated_at on every profile change.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ──────────────────────────────────────────────────────────────
-- RLS: profiles
-- ──────────────────────────────────────────────────────────────
alter table public.profiles enable row level security;

-- POLICY: Anyone (logged-in or anonymous) can read any profile.
-- Reason: public browsing is a core feature; profile cards are visible to all.
create policy "profiles: public read"
  on public.profiles for select
  using (true);

-- POLICY: A user can only insert their own profile row.
-- Reason: prevents one user from creating a fake profile for another.
create policy "profiles: self insert"
  on public.profiles for insert
  with check (auth.uid() = id);

-- POLICY: A user can only update their own profile.
-- Reason: keeps profile ownership strict.
create policy "profiles: self update"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- POLICY: A user can delete their own profile (cascades to auth.users via FK).
create policy "profiles: self delete"
  on public.profiles for delete
  using (auth.uid() = id);


-- ============================================================
-- 2. PROJECTS TABLE
-- ============================================================
create table if not exists public.projects (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles (id) on delete cascade,
  title         text not null,
  description   text,
  tech_stack    text[] not null default '{}',
  repo_url      text,
  live_url      text,
  thumbnail_url text,
  view_count    bigint not null default 0,  -- denormalised counter, updated by trigger
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists projects_user_id_idx on public.projects (user_id);
create index if not exists projects_created_at_idx on public.projects (created_at desc);

drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

-- ──────────────────────────────────────────────────────────────
-- RLS: projects
-- ──────────────────────────────────────────────────────────────
alter table public.projects enable row level security;

-- POLICY: All visitors can read all projects (public showcase).
create policy "projects: public read"
  on public.projects for select
  using (true);

-- POLICY: Only authenticated users can create a project, and the
-- user_id column must match the authenticated caller's UID.
-- Reason: prevents a user from inserting a project attributed to someone else.
create policy "projects: authenticated insert"
  on public.projects for insert
  with check (auth.uid() = user_id);

-- POLICY: Only the project owner can update their project.
create policy "projects: owner update"
  on public.projects for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- POLICY: Only the project owner can delete their project.
create policy "projects: owner delete"
  on public.projects for delete
  using (auth.uid() = user_id);


-- ============================================================
-- 3. EVENTS TABLE
-- ============================================================
-- Only users with role = 'institute' can INSERT events (enforced by RLS).

create table if not exists public.events (
  id                uuid primary key default gen_random_uuid(),
  institute_id      uuid not null references public.profiles (id) on delete cascade,
  title             text not null,
  description       text,
  event_type        text not null default 'other'
                      check (event_type in ('seminar', 'workshop', 'other')),
  date              timestamptz not null,
  location_or_link  text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists events_institute_id_idx  on public.events (institute_id);
create index if not exists events_date_idx           on public.events (date);
create index if not exists events_event_type_idx     on public.events (event_type);

drop trigger if exists events_set_updated_at on public.events;
create trigger events_set_updated_at
  before update on public.events
  for each row execute function public.set_updated_at();

-- ──────────────────────────────────────────────────────────────
-- RLS: events
-- ──────────────────────────────────────────────────────────────
alter table public.events enable row level security;

-- POLICY: Anyone can read events (public event listing).
create policy "events: public read"
  on public.events for select
  using (true);

-- POLICY: Only users whose profile role = 'institute' can create events,
-- and the institute_id must match their own UID.
-- Reason: prevents students from posting events; prevents spoofing institute_id.
create policy "events: institute insert"
  on public.events for insert
  with check (
    auth.uid() = institute_id
    and (
      select role from public.profiles where id = auth.uid()
    ) = 'institute'
  );

-- POLICY: Only the owning institute can update their event.
create policy "events: institute update"
  on public.events for update
  using (auth.uid() = institute_id)
  with check (auth.uid() = institute_id);

-- POLICY: Only the owning institute can delete their event.
create policy "events: institute delete"
  on public.events for delete
  using (auth.uid() = institute_id);


-- ============================================================
-- 4. PROJECT SESSIONS TABLE  (Realtime Presence tracking)
-- ============================================================
-- Each row represents one active viewer session.
-- Rows are inserted on page-enter and deleted on page-leave
-- (handled via Supabase Realtime channel presence + a short-lived record here).
-- The client_id is a random UUID generated client-side per browser tab.

create table if not exists public.project_sessions (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.projects (id) on delete cascade,
  user_id     uuid references public.profiles (id) on delete set null,  -- null = anonymous
  client_id   uuid not null,           -- unique per browser tab
  user_agent  text,
  last_seen   timestamptz not null default now(),
  created_at  timestamptz not null default now()
);

create index if not exists project_sessions_project_id_idx  on public.project_sessions (project_id);
create index if not exists project_sessions_last_seen_idx   on public.project_sessions (last_seen);

-- ──────────────────────────────────────────────────────────────
-- RLS: project_sessions
-- ──────────────────────────────────────────────────────────────
alter table public.project_sessions enable row level security;

-- POLICY: Any authenticated user can read sessions (to see active viewers).
-- Anonymous/public visitors only see counts via the API layer, not raw rows.
create policy "project_sessions: auth read"
  on public.project_sessions for select
  using (auth.uid() is not null);

-- POLICY: Any user (even anonymous via anon key) can insert a session row.
-- client_id uniqueness is the caller's responsibility.
create policy "project_sessions: anyone insert"
  on public.project_sessions for insert
  with check (true);

-- POLICY: A session row can be updated only by the same client_id.
-- We check this by requiring user_id = auth.uid() OR user_id is null (anon).
-- The canonical update is a heartbeat (last_seen refresh).
create policy "project_sessions: self update"
  on public.project_sessions for update
  using (user_id = auth.uid() or user_id is null);

-- POLICY: Sessions can be deleted by the owning user, or anyone can clean up
-- rows where last_seen is older than 5 minutes (stale sessions).
-- The "stale cleanup" half is handled by the server action — the RLS just
-- allows any authenticated caller to delete rows they own.
create policy "project_sessions: self delete"
  on public.project_sessions for delete
  using (user_id = auth.uid() or user_id is null);


-- ============================================================
-- 5. PROFILE VIEWS TABLE  (Analytics)
-- ============================================================
-- Each row records a single view event on a project.
-- viewer_id is nullable so anonymous views are also counted.
-- Deduplication (e.g. per-IP, per-session) is left to the server action.

create table if not exists public.profile_views (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.projects (id) on delete cascade,
  viewer_id   uuid references public.profiles (id) on delete set null,  -- null = anonymous
  viewed_at   timestamptz not null default now()
);

create index if not exists profile_views_project_id_idx  on public.profile_views (project_id);
create index if not exists profile_views_viewer_id_idx   on public.profile_views (viewer_id);
create index if not exists profile_views_viewed_at_idx   on public.profile_views (viewed_at desc);

-- ──────────────────────────────────────────────────────────────
-- RLS: profile_views
-- ──────────────────────────────────────────────────────────────
alter table public.profile_views enable row level security;

-- POLICY: A project owner can read all view records for their projects.
-- Reason: only the owner should see their own analytics dashboard.
create policy "profile_views: owner read"
  on public.profile_views for select
  using (
    exists (
      select 1 from public.projects
      where projects.id = profile_views.project_id
        and projects.user_id = auth.uid()
    )
  );

-- POLICY: Anyone (including anon) can insert a view event.
-- Reason: public visitors should generate analytics without needing a login.
create policy "profile_views: anyone insert"
  on public.profile_views for insert
  with check (true);

-- No UPDATE or DELETE policies on profile_views — view records are immutable.


-- ============================================================
-- 6. AUTO-INCREMENT view_count ON projects (trigger)
-- ============================================================
-- Every INSERT into profile_views increments the denormalised
-- view_count on the related project row so the listing page
-- can sort by popularity without an expensive aggregate join.

create or replace function public.increment_project_view_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.projects
  set view_count = view_count + 1
  where id = new.project_id;
  return new;
end;
$$;

drop trigger if exists on_profile_view_insert on public.profile_views;
create trigger on_profile_view_insert
  after insert on public.profile_views
  for each row execute function public.increment_project_view_count();


-- ============================================================
-- 7. STORAGE BUCKET: project-thumbnails
-- ============================================================
-- Run this block ONCE to create the bucket and its RLS policies.
-- If your project already has the bucket, skip to the policies section.

insert into storage.buckets (id, name, public)
values ('project-thumbnails', 'project-thumbnails', true)
on conflict (id) do nothing;

-- STORAGE RLS POLICY: Anyone can read/download thumbnails (public bucket).
-- Reason: thumbnails are displayed on the public projects listing.
create policy "thumbnails: public read"
  on storage.objects for select
  using (bucket_id = 'project-thumbnails');

-- STORAGE RLS POLICY: Only authenticated users can upload a thumbnail.
-- The object path must start with their own UID to prevent path-squatting.
-- Recommended path pattern: {user_id}/{filename}
create policy "thumbnails: authenticated upload"
  on storage.objects for insert
  with check (
    bucket_id = 'project-thumbnails'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- STORAGE RLS POLICY: Only the uploader (owner) can update their thumbnail.
create policy "thumbnails: owner update"
  on storage.objects for update
  using (
    bucket_id = 'project-thumbnails'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- STORAGE RLS POLICY: Only the uploader can delete their thumbnail.
create policy "thumbnails: owner delete"
  on storage.objects for delete
  using (
    bucket_id = 'project-thumbnails'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );


-- ============================================================
-- 8. HELPER: analytics aggregate view
-- ============================================================
-- A convenience view used by the dashboard server action.
-- Returns per-project view totals for a given owner.

create or replace view public.project_analytics as
select
  p.id            as project_id,
  p.user_id,
  p.title,
  p.view_count,
  count(pv.id)    as total_views,          -- same as view_count but computed live
  max(pv.viewed_at) as last_viewed_at,
  min(pv.viewed_at) as first_viewed_at
from public.projects p
left join public.profile_views pv on pv.project_id = p.id
group by p.id, p.user_id, p.title, p.view_count;

-- Note: views don't support RLS natively; security is enforced in the
-- server action by filtering on user_id = auth.uid() before returning data.


-- ============================================================
-- 9. REALTIME PUBLICATIONS
-- ============================================================
-- Enable Realtime for the project_sessions table so the presence
-- widget receives live INSERT/DELETE events.

alter publication supabase_realtime add table public.project_sessions;

-- Optional: also replicate profile_views so the dashboard can
-- update without a full page refresh.
alter publication supabase_realtime add table public.profile_views;


-- ============================================================
-- END OF MIGRATION
-- ============================================================
