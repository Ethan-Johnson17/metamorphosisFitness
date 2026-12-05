-- Local development seed data. Runs after migrations on `supabase db reset`.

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
