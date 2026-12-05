-- Intake health screen and trainer matching support.

-- Health screen answers. Pregnancy and postpartum programs come later; for
-- now the answer is shown to the trainer and the member is told to check
-- with their healthcare provider.
alter table public.intake_responses
  add column pregnant_or_postpartum boolean not null default false,
  add column health_acknowledged_at timestamptz;

-- Trainer specialties drive matching. Use these values in
-- trainer_profiles.specialties (any others are ignored by the matcher):
--   goal slugs:  build-muscle, lose-fat, get-stronger, mobility, endurance
--   audiences:   beginners, advanced, injury-recovery
comment on column public.trainer_profiles.specialties is
  'Matching keywords: goal slugs (build-muscle, lose-fat, get-stronger, mobility, endurance) and beginners, advanced, injury-recovery.';

-- Trainers who can take members, with how many members each has, so the
-- matcher can balance load. Members cannot read other members' profiles, so
-- this runs as definer and returns only counts.
create function public.matchable_trainers()
returns table (
  trainer_id uuid,
  display_name text,
  bio text,
  specialties text[],
  certifications text[],
  photo_url text,
  member_count integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    t.profile_id,
    t.display_name,
    t.bio,
    t.specialties,
    t.certifications,
    t.photo_url,
    (select count(*)::int from public.profiles m where m.assigned_trainer_id = t.profile_id)
  from public.trainer_profiles t
  join public.profiles p on p.id = t.profile_id
  where p.role in ('trainer', 'admin')
    and t.accepting_members
  order by t.display_name;
$$;

revoke execute on function public.matchable_trainers() from public, anon;
grant execute on function public.matchable_trainers() to authenticated;

-- Members may only choose a trainer who is accepting members. Admins can
-- assign anyone with the trainer role.
create or replace function public.guard_profile_update()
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
     and new.assigned_trainer_id is not null then
    if not exists (
      select 1 from public.profiles
      where id = new.assigned_trainer_id and role in ('trainer', 'admin')
    ) then
      raise exception 'Assigned trainer must have the trainer role';
    end if;

    if auth.uid() is not null and not public.is_admin() and not exists (
      select 1 from public.trainer_profiles
      where profile_id = new.assigned_trainer_id and accepting_members
    ) then
      raise exception 'This trainer is not accepting new members';
    end if;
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
