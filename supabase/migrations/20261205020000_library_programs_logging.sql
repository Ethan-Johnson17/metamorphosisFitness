-- Video library, programs and workout logging.

-- ---------------------------------------------------------------------------
-- Library tags. These were local seed data; they are reference data the app
-- needs in every environment, so they now ship as a migration.
-- ---------------------------------------------------------------------------

insert into public.tags (category, slug, label) values
  ('goal', 'build-muscle', 'Build muscle'),
  ('goal', 'lose-fat', 'Lose fat'),
  ('goal', 'get-stronger', 'Get stronger'),
  ('goal', 'mobility', 'Mobility'),
  ('goal', 'endurance', 'Endurance'),
  ('equipment', 'none', 'No equipment'),
  ('equipment', 'dumbbells', 'Dumbbells'),
  ('equipment', 'resistance-bands', 'Resistance bands'),
  ('equipment', 'kettlebell', 'Kettlebell'),
  ('equipment', 'full-gym', 'Full gym'),
  ('body_area', 'full-body', 'Full body'),
  ('body_area', 'upper-body', 'Upper body'),
  ('body_area', 'lower-body', 'Lower body'),
  ('body_area', 'core', 'Core'),
  ('body_area', 'chest', 'Chest'),
  ('body_area', 'back', 'Back'),
  ('body_area', 'arms', 'Arms'),
  ('body_area', 'shoulders', 'Shoulders'),
  ('body_area', 'glutes', 'Glutes'),
  ('body_area', 'legs', 'Legs'),
  ('workout_type', 'strength', 'Strength'),
  ('workout_type', 'hiit', 'HIIT'),
  ('workout_type', 'warm-up', 'Warm-up'),
  ('workout_type', 'cool-down', 'Cool-down'),
  ('workout_type', 'exercise-demo', 'Exercise demo')
on conflict (category, slug) do nothing;

-- ---------------------------------------------------------------------------
-- Workout logs
-- ---------------------------------------------------------------------------

-- Program progress reads a member's logs by program day.
create index workout_logs_member_program_day_idx
  on public.workout_logs (member_id, program_day_id)
  where program_day_id is not null;

-- A log that counts toward a program day must be for a workout in that day.
create function public.guard_workout_log()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.program_day_id is not null and (
    new.workout_id is null or not exists (
      select 1 from public.program_day_workouts
      where program_day_id = new.program_day_id and workout_id = new.workout_id
    )
  ) then
    raise exception 'That workout is not part of this program day';
  end if;
  return new;
end;
$$;

create trigger workout_logs_guard
before insert or update on public.workout_logs
for each row execute function public.guard_workout_log();
