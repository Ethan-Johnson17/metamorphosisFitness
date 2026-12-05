-- Local development seed data. Runs after migrations on `supabase db reset`.
--
-- Demo trainers, workouts and programs so the library, programs and log
-- screens have something to show. Local only: do not run this in production.
-- (Library tags ship in a migration, so production already has them.)
--
-- The demo trainers can sign in locally with their email and a code from
-- the local mail inbox.

-- ---------------------------------------------------------------------------
-- Trainers
-- ---------------------------------------------------------------------------

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
) values
  ('00000000-0000-0000-0000-000000000000', '11111111-1111-4111-8111-111111111111', 'authenticated', 'authenticated',
   'alex.trainer@example.com', '', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Alex Rivera"}',
   now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '22222222-2222-4222-8222-222222222222', 'authenticated', 'authenticated',
   'blair.trainer@example.com', '', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Blair Chen"}',
   now(), now(), '', '', '', '')
on conflict (id) do nothing;

insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select u.id::text, u.id, jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
       'email', now(), now(), now()
from auth.users u
where u.id in ('11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222')
on conflict do nothing;

update public.profiles set role = 'trainer'
where id in ('11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222');

insert into public.trainer_profiles (profile_id, display_name, bio, specialties, certifications) values
  ('11111111-1111-4111-8111-111111111111', 'Alex Rivera',
   'Strength coach focused on building muscle with smart, progressive programs.',
   '{build-muscle,get-stronger,advanced}', '{NASM-CPT}'),
  ('22222222-2222-4222-8222-222222222222', 'Blair Chen',
   'Helps new lifters build confidence, lose fat and move without pain.',
   '{lose-fat,mobility,beginners,injury-recovery}', '{ACE-CPT,Corrective Exercise}')
on conflict (profile_id) do nothing;

-- ---------------------------------------------------------------------------
-- Workouts (no video yet: the library shows them with a placeholder)
-- ---------------------------------------------------------------------------

insert into public.workouts (id, trainer_id, title, description, duration_minutes, difficulty, required_tier, is_published, published_at) values
  ('a0000000-0000-4000-8000-000000000001', '22222222-2222-4222-8222-222222222222', 'Full-Body Starter',
   'A gentle, no-equipment session that works every major muscle group. Perfect for your first week.', 20, 'beginner', 'free', true, now()),
  ('a0000000-0000-4000-8000-000000000002', '22222222-2222-4222-8222-222222222222', '10-Minute Mobility Flow',
   'Open up your hips, spine and shoulders. Great on rest days or first thing in the morning.', 10, 'beginner', 'free', true, now()),
  ('a0000000-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111', 'Dynamic Warm-Up',
   'Raise your heart rate and prepare your joints before any strength session.', 8, 'beginner', 'free', true, now()),
  ('a0000000-0000-4000-8000-000000000004', '11111111-1111-4111-8111-111111111111', 'Chest & Arms',
   'Presses, flyes, curls and extensions with dumbbells, built around controlled tempo.', 40, 'intermediate', 'programs', true, now()),
  ('a0000000-0000-4000-8000-000000000005', '11111111-1111-4111-8111-111111111111', 'Back & Glutes',
   'Rows, hinges and hip thrusts to build a strong back and glutes.', 45, 'intermediate', 'programs', true, now()),
  ('a0000000-0000-4000-8000-000000000006', '11111111-1111-4111-8111-111111111111', 'Legs & Core',
   'Squats, lunges and loaded carries, finished with a core circuit.', 40, 'intermediate', 'programs', true, now()),
  ('a0000000-0000-4000-8000-000000000007', '11111111-1111-4111-8111-111111111111', 'Shoulders & Abs',
   'Overhead work and lateral raises, then a short, tough ab finisher.', 30, 'intermediate', 'programs', true, now()),
  ('a0000000-0000-4000-8000-000000000008', '22222222-2222-4222-8222-222222222222', 'Kettlebell HIIT',
   'Swings, cleans and goblet squats in fast intervals.', 25, 'intermediate', 'programs', true, now()),
  ('a0000000-0000-4000-8000-000000000009', '22222222-2222-4222-8222-222222222222', 'Band Burner',
   'A sweaty full-body circuit with just a resistance band.', 20, 'beginner', 'free', true, now()),
  ('a0000000-0000-4000-8000-00000000000a', '22222222-2222-4222-8222-222222222222', 'Cool-Down Stretch',
   'Slow your breathing and stretch out after a hard session.', 10, 'beginner', 'free', true, now()),
  ('a0000000-0000-4000-8000-00000000000b', '11111111-1111-4111-8111-111111111111', 'Heavy Lower Body',
   'Barbell squats, deadlifts and split squats for experienced lifters.', 60, 'advanced', 'programs', true, now()),
  ('a0000000-0000-4000-8000-00000000000c', '11111111-1111-4111-8111-111111111111', 'How to Squat',
   'A short technique demo: stance, bracing and depth.', 5, 'beginner', 'free', true, now())
on conflict (id) do nothing;

insert into public.workout_tags (workout_id, tag_id)
select w.id::uuid, t.id
from (values
  ('a0000000-0000-4000-8000-000000000001', 'goal', 'build-muscle'),
  ('a0000000-0000-4000-8000-000000000001', 'goal', 'lose-fat'),
  ('a0000000-0000-4000-8000-000000000001', 'equipment', 'none'),
  ('a0000000-0000-4000-8000-000000000001', 'body_area', 'full-body'),
  ('a0000000-0000-4000-8000-000000000001', 'workout_type', 'strength'),
  ('a0000000-0000-4000-8000-000000000002', 'goal', 'mobility'),
  ('a0000000-0000-4000-8000-000000000002', 'equipment', 'none'),
  ('a0000000-0000-4000-8000-000000000002', 'body_area', 'full-body'),
  ('a0000000-0000-4000-8000-000000000002', 'workout_type', 'warm-up'),
  ('a0000000-0000-4000-8000-000000000003', 'goal', 'mobility'),
  ('a0000000-0000-4000-8000-000000000003', 'equipment', 'none'),
  ('a0000000-0000-4000-8000-000000000003', 'body_area', 'full-body'),
  ('a0000000-0000-4000-8000-000000000003', 'workout_type', 'warm-up'),
  ('a0000000-0000-4000-8000-000000000004', 'goal', 'build-muscle'),
  ('a0000000-0000-4000-8000-000000000004', 'equipment', 'dumbbells'),
  ('a0000000-0000-4000-8000-000000000004', 'body_area', 'chest'),
  ('a0000000-0000-4000-8000-000000000004', 'body_area', 'arms'),
  ('a0000000-0000-4000-8000-000000000004', 'body_area', 'upper-body'),
  ('a0000000-0000-4000-8000-000000000004', 'workout_type', 'strength'),
  ('a0000000-0000-4000-8000-000000000005', 'goal', 'build-muscle'),
  ('a0000000-0000-4000-8000-000000000005', 'equipment', 'dumbbells'),
  ('a0000000-0000-4000-8000-000000000005', 'body_area', 'back'),
  ('a0000000-0000-4000-8000-000000000005', 'body_area', 'glutes'),
  ('a0000000-0000-4000-8000-000000000005', 'workout_type', 'strength'),
  ('a0000000-0000-4000-8000-000000000006', 'goal', 'build-muscle'),
  ('a0000000-0000-4000-8000-000000000006', 'goal', 'get-stronger'),
  ('a0000000-0000-4000-8000-000000000006', 'equipment', 'dumbbells'),
  ('a0000000-0000-4000-8000-000000000006', 'body_area', 'legs'),
  ('a0000000-0000-4000-8000-000000000006', 'body_area', 'core'),
  ('a0000000-0000-4000-8000-000000000006', 'body_area', 'lower-body'),
  ('a0000000-0000-4000-8000-000000000006', 'workout_type', 'strength'),
  ('a0000000-0000-4000-8000-000000000007', 'goal', 'build-muscle'),
  ('a0000000-0000-4000-8000-000000000007', 'equipment', 'dumbbells'),
  ('a0000000-0000-4000-8000-000000000007', 'body_area', 'shoulders'),
  ('a0000000-0000-4000-8000-000000000007', 'body_area', 'core'),
  ('a0000000-0000-4000-8000-000000000007', 'workout_type', 'strength'),
  ('a0000000-0000-4000-8000-000000000008', 'goal', 'lose-fat'),
  ('a0000000-0000-4000-8000-000000000008', 'goal', 'endurance'),
  ('a0000000-0000-4000-8000-000000000008', 'equipment', 'kettlebell'),
  ('a0000000-0000-4000-8000-000000000008', 'body_area', 'full-body'),
  ('a0000000-0000-4000-8000-000000000008', 'workout_type', 'hiit'),
  ('a0000000-0000-4000-8000-000000000009', 'goal', 'lose-fat'),
  ('a0000000-0000-4000-8000-000000000009', 'goal', 'endurance'),
  ('a0000000-0000-4000-8000-000000000009', 'equipment', 'resistance-bands'),
  ('a0000000-0000-4000-8000-000000000009', 'body_area', 'full-body'),
  ('a0000000-0000-4000-8000-000000000009', 'workout_type', 'hiit'),
  ('a0000000-0000-4000-8000-00000000000a', 'goal', 'mobility'),
  ('a0000000-0000-4000-8000-00000000000a', 'equipment', 'none'),
  ('a0000000-0000-4000-8000-00000000000a', 'body_area', 'full-body'),
  ('a0000000-0000-4000-8000-00000000000a', 'workout_type', 'cool-down'),
  ('a0000000-0000-4000-8000-00000000000b', 'goal', 'get-stronger'),
  ('a0000000-0000-4000-8000-00000000000b', 'equipment', 'full-gym'),
  ('a0000000-0000-4000-8000-00000000000b', 'body_area', 'legs'),
  ('a0000000-0000-4000-8000-00000000000b', 'body_area', 'glutes'),
  ('a0000000-0000-4000-8000-00000000000b', 'body_area', 'lower-body'),
  ('a0000000-0000-4000-8000-00000000000b', 'workout_type', 'strength'),
  ('a0000000-0000-4000-8000-00000000000c', 'goal', 'get-stronger'),
  ('a0000000-0000-4000-8000-00000000000c', 'equipment', 'none'),
  ('a0000000-0000-4000-8000-00000000000c', 'body_area', 'legs'),
  ('a0000000-0000-4000-8000-00000000000c', 'workout_type', 'exercise-demo')
) as w (id, category, slug)
join public.tags t on t.category = w.category::public.tag_category and t.slug = w.slug
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- Programs
-- ---------------------------------------------------------------------------

insert into public.programs (id, trainer_id, title, slug, description, duration_weeks, difficulty, required_tier, is_published, published_at) values
  ('b0000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'Split Foundations', 'split-foundations',
   'Four weeks of combination split days: Chest & Arms, Back & Glutes, Legs & Core and Shoulders & Abs. Four sessions a week with dumbbells.',
   4, 'intermediate', 'programs', true, now()),
  ('b0000000-0000-4000-8000-000000000002', '22222222-2222-4222-8222-222222222222', 'Fresh Start', 'fresh-start',
   'Two easy weeks to build the habit: three short sessions a week, no gym needed.',
   2, 'beginner', 'free', true, now())
on conflict (id) do nothing;

-- Split Foundations: the same week layout, four weeks running.
insert into public.program_days (program_id, week_number, day_number, title, is_rest_day)
select 'b0000000-0000-4000-8000-000000000001', w, d.day_number, d.title, d.is_rest_day
from generate_series(1, 4) as w
cross join (values
  (1, 'Chest & Arms', false),
  (2, 'Back & Glutes', false),
  (3, 'Rest', true),
  (4, 'Legs & Core', false),
  (5, 'Shoulders & Abs', false)
) as d (day_number, title, is_rest_day)
on conflict do nothing;

insert into public.program_day_workouts (program_day_id, workout_id, position)
select pd.id, x.workout_id::uuid, x.position
from public.program_days pd
join (values
  (1, 'a0000000-0000-4000-8000-000000000003', 0),
  (1, 'a0000000-0000-4000-8000-000000000004', 1),
  (2, 'a0000000-0000-4000-8000-000000000003', 0),
  (2, 'a0000000-0000-4000-8000-000000000005', 1),
  (4, 'a0000000-0000-4000-8000-000000000003', 0),
  (4, 'a0000000-0000-4000-8000-000000000006', 1),
  (5, 'a0000000-0000-4000-8000-000000000003', 0),
  (5, 'a0000000-0000-4000-8000-000000000007', 1)
) as x (day_number, workout_id, position) on x.day_number = pd.day_number
where pd.program_id = 'b0000000-0000-4000-8000-000000000001'
on conflict do nothing;

-- Fresh Start: three sessions a week for two weeks.
insert into public.program_days (program_id, week_number, day_number, title, is_rest_day)
select 'b0000000-0000-4000-8000-000000000002', w, d.day_number, d.title, false
from generate_series(1, 2) as w
cross join (values (1, 'Full body'), (3, 'Mobility'), (5, 'Cardio')) as d (day_number, title)
on conflict do nothing;

insert into public.program_day_workouts (program_day_id, workout_id, position)
select pd.id, x.workout_id::uuid, x.position
from public.program_days pd
join (values
  (1, 'a0000000-0000-4000-8000-000000000001', 0),
  (1, 'a0000000-0000-4000-8000-00000000000a', 1),
  (3, 'a0000000-0000-4000-8000-000000000002', 0),
  (5, 'a0000000-0000-4000-8000-000000000009', 0)
) as x (day_number, workout_id, position) on x.day_number = pd.day_number
where pd.program_id = 'b0000000-0000-4000-8000-000000000002'
on conflict do nothing;
