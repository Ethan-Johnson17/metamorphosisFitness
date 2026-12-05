-- Metamorphosis Fitness: initial schema
--
-- Covers the MVP data model: profiles and roles, intake, trainer matching,
-- tagged workouts, multi-week programs, enrollments, workout logs and
-- member-trainer messaging. Row-level security is on for every table.
--
-- Access tiers (freemium):
--   free     : free workouts only
--   programs : free + paid workouts and programs
--   coaching : everything above, plus messaging with a trainer
-- Paid tiers are set by an admin for now; Stripe webhooks will set them later.

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------

create type public.user_role as enum ('member', 'trainer', 'admin');
create type public.access_tier as enum ('free', 'programs', 'coaching');
create type public.experience_level as enum ('beginner', 'intermediate', 'advanced');
create type public.tag_category as enum ('goal', 'equipment', 'body_area', 'workout_type');
create type public.video_status as enum ('none', 'uploading', 'processing', 'ready', 'errored');
create type public.enrollment_status as enum ('active', 'completed', 'abandoned');

-- ---------------------------------------------------------------------------
-- Shared trigger: updated_at
-- ---------------------------------------------------------------------------

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Profiles (one per auth user)
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'member',
  tier public.access_tier not null default 'free',
  full_name text,
  avatar_url text,
  -- Trainer matching: the app suggests one from intake, the member confirms
  -- or picks the other trainer.
  suggested_trainer_id uuid references public.profiles (id) on delete set null,
  assigned_trainer_id uuid references public.profiles (id) on delete set null,
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index profiles_assigned_trainer_idx on public.profiles (assigned_trainer_id);

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- Public-facing trainer details (bio, specialties) shown during matching.
create table public.trainer_profiles (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  display_name text not null,
  bio text,
  specialties text[] not null default '{}',
  certifications text[] not null default '{}',
  photo_url text,
  accepting_members boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trainer_profiles_set_updated_at
before update on public.trainer_profiles
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Auth helpers (security definer so policies can call them without recursion)
-- ---------------------------------------------------------------------------

create function public.current_role()
returns public.user_role
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles where id = auth.uid();
$$;

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false);
$$;

create function public.is_trainer()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select role in ('trainer', 'admin') from public.profiles where id = auth.uid()), false);
$$;

-- True when the signed-in user's tier is at least `required`.
-- Trainers and admins always have access.
create function public.has_tier(required public.access_tier)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select p.role in ('trainer', 'admin') or p.tier >= required
     from public.profiles p where p.id = auth.uid()),
    required = 'free'
  );
$$;

-- True when `member` is assigned to the signed-in trainer.
create function public.is_my_member(member uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = member and assigned_trainer_id = auth.uid()
  );
$$;

-- True when `trainer` is the signed-in member's assigned or suggested trainer.
create function public.is_my_trainer(trainer uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and trainer in (assigned_trainer_id, suggested_trainer_id)
  );
$$;

-- ---------------------------------------------------------------------------
-- New user -> profile
-- ---------------------------------------------------------------------------

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Members may edit their own profile, but only admins may change role or
-- tier, and an assigned or suggested trainer must actually be a trainer.
create function public.guard_profile_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.role is distinct from old.role or new.tier is distinct from old.tier then
      raise exception 'Only an admin can change role or tier';
    end if;
  end if;

  if new.assigned_trainer_id is distinct from old.assigned_trainer_id
     and new.assigned_trainer_id is not null
     and not exists (
       select 1 from public.profiles
       where id = new.assigned_trainer_id and role in ('trainer', 'admin')
     ) then
    raise exception 'Assigned trainer must have the trainer role';
  end if;

  if new.suggested_trainer_id is distinct from old.suggested_trainer_id
     and new.suggested_trainer_id is not null
     and not exists (
       select 1 from public.profiles
       where id = new.suggested_trainer_id and role in ('trainer', 'admin')
     ) then
    raise exception 'Suggested trainer must have the trainer role';
  end if;

  return new;
end;
$$;

create trigger profiles_guard_update
before update on public.profiles
for each row execute function public.guard_profile_update();

-- ---------------------------------------------------------------------------
-- Intake questionnaire (one per member, editable)
-- ---------------------------------------------------------------------------

create table public.intake_responses (
  member_id uuid primary key references public.profiles (id) on delete cascade,
  goals text[] not null default '{}',
  experience public.experience_level not null default 'beginner',
  equipment text[] not null default '{}',
  injuries text,
  days_per_week smallint check (days_per_week between 1 and 7),
  session_minutes smallint check (session_minutes between 5 and 180),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger intake_responses_set_updated_at
before update on public.intake_responses
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Tags
-- ---------------------------------------------------------------------------

create table public.tags (
  id uuid primary key default gen_random_uuid(),
  category public.tag_category not null,
  slug text not null,
  label text not null,
  unique (category, slug)
);

-- ---------------------------------------------------------------------------
-- Workouts (videos)
-- ---------------------------------------------------------------------------

create table public.workouts (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null references public.profiles (id) on delete restrict,
  title text not null,
  description text,
  duration_minutes smallint check (duration_minutes > 0),
  difficulty public.experience_level not null default 'beginner',
  -- Lowest tier that can play this workout.
  required_tier public.access_tier not null default 'programs',
  -- Mux: playback IDs use a signed policy, so a playback ID alone cannot
  -- stream a paid video. The server signs a token after checking the tier.
  mux_upload_id text,
  mux_asset_id text unique,
  mux_playback_id text,
  video_status public.video_status not null default 'none',
  thumbnail_url text,
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index workouts_trainer_idx on public.workouts (trainer_id);
create index workouts_published_idx on public.workouts (is_published, required_tier);

create trigger workouts_set_updated_at
before update on public.workouts
for each row execute function public.set_updated_at();

create table public.workout_tags (
  workout_id uuid not null references public.workouts (id) on delete cascade,
  tag_id uuid not null references public.tags (id) on delete cascade,
  primary key (workout_id, tag_id)
);

create index workout_tags_tag_idx on public.workout_tags (tag_id);

-- ---------------------------------------------------------------------------
-- Programs: program -> days (week + day, e.g. "Chest & Arms") -> workouts
-- ---------------------------------------------------------------------------

create table public.programs (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null references public.profiles (id) on delete restrict,
  title text not null,
  slug text not null unique,
  description text,
  duration_weeks smallint not null check (duration_weeks between 1 and 52),
  difficulty public.experience_level not null default 'beginner',
  required_tier public.access_tier not null default 'programs',
  cover_image_url text,
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index programs_trainer_idx on public.programs (trainer_id);

create trigger programs_set_updated_at
before update on public.programs
for each row execute function public.set_updated_at();

create table public.program_days (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs (id) on delete cascade,
  week_number smallint not null check (week_number >= 1),
  day_number smallint not null check (day_number between 1 and 7),
  title text not null, -- e.g. "Chest & Arms", "Back & Glutes", "Rest"
  notes text,
  is_rest_day boolean not null default false,
  unique (program_id, week_number, day_number)
);

create table public.program_day_workouts (
  program_day_id uuid not null references public.program_days (id) on delete cascade,
  workout_id uuid not null references public.workouts (id) on delete restrict,
  position smallint not null default 0,
  primary key (program_day_id, workout_id)
);

create index program_day_workouts_workout_idx on public.program_day_workouts (workout_id);

create table public.program_enrollments (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.profiles (id) on delete cascade,
  program_id uuid not null references public.programs (id) on delete cascade,
  status public.enrollment_status not null default 'active',
  started_on date not null default current_date,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

-- One active enrollment per member per program.
create unique index program_enrollments_one_active_idx
  on public.program_enrollments (member_id, program_id)
  where status = 'active';

-- ---------------------------------------------------------------------------
-- Workout logs
-- ---------------------------------------------------------------------------

create table public.workout_logs (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.profiles (id) on delete cascade,
  workout_id uuid references public.workouts (id) on delete set null,
  program_day_id uuid references public.program_days (id) on delete set null,
  completed_at timestamptz not null default now(),
  duration_minutes smallint check (duration_minutes > 0),
  effort smallint check (effort between 1 and 10), -- perceived exertion
  notes text,
  created_at timestamptz not null default now()
);

create index workout_logs_member_completed_idx on public.workout_logs (member_id, completed_at desc);

-- ---------------------------------------------------------------------------
-- Messaging: one conversation per member-trainer pair
-- ---------------------------------------------------------------------------

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.profiles (id) on delete cascade,
  trainer_id uuid not null references public.profiles (id) on delete cascade,
  last_message_at timestamptz,
  created_at timestamptz not null default now(),
  unique (member_id, trainer_id)
);

create index conversations_trainer_idx on public.conversations (trainer_id, last_message_at desc);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (length(body) between 1 and 4000),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  -- Set when the email notification goes out, so it is sent once.
  notified_at timestamptz
);

create index messages_conversation_created_idx on public.messages (conversation_id, created_at);

create function public.is_conversation_participant(conversation uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.conversations c
    where c.id = conversation and auth.uid() in (c.member_id, c.trainer_id)
  );
$$;

create function public.touch_conversation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.conversations set last_message_at = new.created_at
  where id = new.conversation_id;
  return new;
end;
$$;

create trigger messages_touch_conversation
after insert on public.messages
for each row execute function public.touch_conversation();

-- Marks every message the other participant sent as read.
create function public.mark_conversation_read(conversation uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_conversation_participant(conversation) then
    raise exception 'Not a participant in this conversation';
  end if;

  update public.messages
  set read_at = now()
  where conversation_id = conversation
    and sender_id <> auth.uid()
    and read_at is null;
end;
$$;

-- ---------------------------------------------------------------------------
-- Streaks: consecutive days with at least one logged workout, ending today
-- or yesterday (so a streak is not "broken" before the day is over).
-- ---------------------------------------------------------------------------

create function public.current_streak(tz text default 'UTC')
returns integer
language sql
stable
security invoker
set search_path = ''
as $$
  with days as (
    select distinct (completed_at at time zone tz)::date as d
    from public.workout_logs
    where member_id = auth.uid()
  ),
  anchored as (
    select d, ((now() at time zone tz)::date - d) - (row_number() over (order by d desc))::int as grp
    from days
  )
  select coalesce(count(*)::int, 0)
  from anchored
  where grp = (select min(grp) from anchored)
    and (select max(d) from days) >= (now() at time zone tz)::date - 1;
$$;

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.trainer_profiles enable row level security;
alter table public.intake_responses enable row level security;
alter table public.tags enable row level security;
alter table public.workouts enable row level security;
alter table public.workout_tags enable row level security;
alter table public.programs enable row level security;
alter table public.program_days enable row level security;
alter table public.program_day_workouts enable row level security;
alter table public.program_enrollments enable row level security;
alter table public.workout_logs enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;

-- profiles ------------------------------------------------------------------

create policy "Users read their own profile"
on public.profiles for select to authenticated
using (id = auth.uid());

create policy "Trainers read their members' profiles"
on public.profiles for select to authenticated
using (assigned_trainer_id = auth.uid());

create policy "Members read their trainer's profile"
on public.profiles for select to authenticated
using (public.is_my_trainer(id));

create policy "Admins read all profiles"
on public.profiles for select to authenticated
using (public.is_admin());

create policy "Users update their own profile"
on public.profiles for update to authenticated
using (id = auth.uid())
with check (id = auth.uid());

create policy "Admins update any profile"
on public.profiles for update to authenticated
using (public.is_admin())
with check (public.is_admin());

-- trainer_profiles: public, so visitors can meet the trainers ---------------

create policy "Anyone reads trainer profiles"
on public.trainer_profiles for select to anon, authenticated
using (true);

create policy "Trainers manage their own trainer profile"
on public.trainer_profiles for all to authenticated
using (profile_id = auth.uid() and public.is_trainer())
with check (profile_id = auth.uid() and public.is_trainer());

create policy "Admins manage trainer profiles"
on public.trainer_profiles for all to authenticated
using (public.is_admin())
with check (public.is_admin());

-- intake_responses ----------------------------------------------------------

create policy "Members manage their own intake"
on public.intake_responses for all to authenticated
using (member_id = auth.uid())
with check (member_id = auth.uid());

create policy "Trainers read their members' intake"
on public.intake_responses for select to authenticated
using (public.is_my_member(member_id) or public.is_admin());

-- tags ----------------------------------------------------------------------

create policy "Anyone reads tags"
on public.tags for select to anon, authenticated
using (true);

create policy "Trainers manage tags"
on public.tags for all to authenticated
using (public.is_trainer())
with check (public.is_trainer());

-- workouts: published catalog is public (locked items show as locked; the
-- video itself is gated by signed Mux playback) -----------------------------

create policy "Anyone reads published workouts"
on public.workouts for select to anon, authenticated
using (is_published);

create policy "Trainers read their own workouts"
on public.workouts for select to authenticated
using (trainer_id = auth.uid() or public.is_admin());

create policy "Trainers create workouts"
on public.workouts for insert to authenticated
with check (public.is_trainer() and (trainer_id = auth.uid() or public.is_admin()));

create policy "Trainers update their own workouts"
on public.workouts for update to authenticated
using (trainer_id = auth.uid() or public.is_admin())
with check (public.is_trainer() and (trainer_id = auth.uid() or public.is_admin()));

create policy "Trainers delete their own workouts"
on public.workouts for delete to authenticated
using (trainer_id = auth.uid() or public.is_admin());

create policy "Anyone reads tags of visible workouts"
on public.workout_tags for select to anon, authenticated
using (exists (select 1 from public.workouts w where w.id = workout_id));

create policy "Trainers tag their own workouts"
on public.workout_tags for all to authenticated
using (exists (
  select 1 from public.workouts w
  where w.id = workout_id and (w.trainer_id = auth.uid() or public.is_admin())
))
with check (exists (
  select 1 from public.workouts w
  where w.id = workout_id and (w.trainer_id = auth.uid() or public.is_admin())
));

-- programs ------------------------------------------------------------------

create policy "Anyone reads published programs"
on public.programs for select to anon, authenticated
using (is_published);

create policy "Trainers read their own programs"
on public.programs for select to authenticated
using (trainer_id = auth.uid() or public.is_admin());

create policy "Trainers create programs"
on public.programs for insert to authenticated
with check (public.is_trainer() and (trainer_id = auth.uid() or public.is_admin()));

create policy "Trainers update their own programs"
on public.programs for update to authenticated
using (trainer_id = auth.uid() or public.is_admin())
with check (public.is_trainer() and (trainer_id = auth.uid() or public.is_admin()));

create policy "Trainers delete their own programs"
on public.programs for delete to authenticated
using (trainer_id = auth.uid() or public.is_admin());

-- Program outlines (day titles) are visible with the program; the workouts
-- inside are listed too, and playback is gated per workout.
create policy "Anyone reads days of visible programs"
on public.program_days for select to anon, authenticated
using (exists (select 1 from public.programs p where p.id = program_id));

create policy "Trainers manage days of their own programs"
on public.program_days for all to authenticated
using (exists (
  select 1 from public.programs p
  where p.id = program_id and (p.trainer_id = auth.uid() or public.is_admin())
))
with check (exists (
  select 1 from public.programs p
  where p.id = program_id and (p.trainer_id = auth.uid() or public.is_admin())
));

create policy "Anyone reads workouts of visible program days"
on public.program_day_workouts for select to anon, authenticated
using (exists (select 1 from public.program_days d where d.id = program_day_id));

create policy "Trainers manage workouts of their own program days"
on public.program_day_workouts for all to authenticated
using (exists (
  select 1 from public.program_days d
  join public.programs p on p.id = d.program_id
  where d.id = program_day_id and (p.trainer_id = auth.uid() or public.is_admin())
))
with check (exists (
  select 1 from public.program_days d
  join public.programs p on p.id = d.program_id
  where d.id = program_day_id and (p.trainer_id = auth.uid() or public.is_admin())
));

-- program_enrollments -------------------------------------------------------

create policy "Members read their own enrollments"
on public.program_enrollments for select to authenticated
using (member_id = auth.uid() or public.is_my_member(member_id) or public.is_admin());

create policy "Members enroll in programs their tier allows"
on public.program_enrollments for insert to authenticated
with check (
  member_id = auth.uid()
  and exists (
    select 1 from public.programs p
    where p.id = program_id and p.is_published and public.has_tier(p.required_tier)
  )
);

create policy "Members update their own enrollments"
on public.program_enrollments for update to authenticated
using (member_id = auth.uid())
with check (member_id = auth.uid());

-- workout_logs --------------------------------------------------------------

create policy "Members manage their own logs"
on public.workout_logs for all to authenticated
using (member_id = auth.uid())
with check (member_id = auth.uid());

create policy "Trainers read their members' logs"
on public.workout_logs for select to authenticated
using (public.is_my_member(member_id) or public.is_admin());

-- conversations & messages (coaching tier) ----------------------------------

create policy "Participants read their conversations"
on public.conversations for select to authenticated
using (auth.uid() in (member_id, trainer_id) or public.is_admin());

create policy "Coaching members start a chat with their trainer"
on public.conversations for insert to authenticated
with check (
  member_id = auth.uid()
  and public.has_tier('coaching')
  and trainer_id = (select p.assigned_trainer_id from public.profiles p where p.id = auth.uid())
);

create policy "Trainers start a chat with their members"
on public.conversations for insert to authenticated
with check (trainer_id = auth.uid() and public.is_my_member(member_id));

create policy "Participants read messages"
on public.messages for select to authenticated
using (public.is_conversation_participant(conversation_id) or public.is_admin());

create policy "Participants send messages"
on public.messages for insert to authenticated
with check (
  sender_id = auth.uid()
  and public.is_conversation_participant(conversation_id)
  and (public.is_trainer() or public.has_tier('coaching'))
);

-- Read receipts go through mark_conversation_read(); no direct updates.

-- ---------------------------------------------------------------------------
-- Grants for functions callable from the client
-- ---------------------------------------------------------------------------

revoke execute on function public.mark_conversation_read(uuid) from public, anon;
grant execute on function public.mark_conversation_read(uuid) to authenticated;
revoke execute on function public.current_streak(text) from public, anon;
grant execute on function public.current_streak(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Realtime: stream new messages to chat clients (RLS still applies)
-- ---------------------------------------------------------------------------

alter publication supabase_realtime add table public.messages;

-- ---------------------------------------------------------------------------
-- Storage buckets: avatars and thumbnails (videos live in Mux)
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true), ('thumbnails', 'thumbnails', true)
on conflict (id) do nothing;

create policy "Users upload their own avatar"
on storage.objects for insert to authenticated
with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Users replace their own avatar"
on storage.objects for update to authenticated
using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Users delete their own avatar"
on storage.objects for delete to authenticated
using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Trainers upload thumbnails"
on storage.objects for insert to authenticated
with check (bucket_id = 'thumbnails' and public.is_trainer());

create policy "Trainers replace thumbnails"
on storage.objects for update to authenticated
using (bucket_id = 'thumbnails' and public.is_trainer());

create policy "Trainers delete thumbnails"
on storage.objects for delete to authenticated
using (bucket_id = 'thumbnails' and public.is_trainer());
