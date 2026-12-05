import type { Database } from "@/lib/supabase/database.types";

export type TagCategory = Database["public"]["Enums"]["tag_category"];
export type Tag = { category: TagCategory; slug: string; label: string };

/** Filter groups on the library screen, in display order. */
export const FILTER_GROUPS = [
  { key: "goal", category: "goal", label: "Goal" },
  { key: "time", category: null, label: "Duration" },
  { key: "equipment", category: "equipment", label: "Equipment" },
  { key: "area", category: "body_area", label: "Body area" },
  { key: "type", category: "workout_type", label: "Type" },
] as const satisfies readonly { key: string; category: TagCategory | null; label: string }[];

export type FilterKey = (typeof FILTER_GROUPS)[number]["key"];

/** Duration buckets, in minutes (inclusive). */
export const DURATIONS = [
  { value: "15", label: "Up to 15 min", min: 0, max: 15 },
  { value: "30", label: "16–30 min", min: 16, max: 30 },
  { value: "45", label: "31–45 min", min: 31, max: 45 },
  { value: "60", label: "Over 45 min", min: 46, max: Infinity },
] as const;

export type LibraryFilters = Record<FilterKey, string[]>;

const FILTER_KEYS = FILTER_GROUPS.map((g) => g.key);

/** Reads filters from the URL, e.g. `?goal=build-muscle,lose-fat&time=30`. */
export function parseFilters(params: Record<string, string | string[] | undefined>): LibraryFilters {
  const filters = {} as LibraryFilters;
  for (const key of FILTER_KEYS) {
    const raw = params[key];
    const joined = Array.isArray(raw) ? raw.join(",") : (raw ?? "");
    const values = joined
      .split(",")
      .map((v) => v.trim())
      .filter((v) => /^[a-z0-9-]{1,40}$/.test(v));
    filters[key] = [...new Set(values)];
  }
  return filters;
}

export function activeFilterCount(filters: LibraryFilters) {
  return FILTER_KEYS.reduce((n, key) => n + filters[key].length, 0);
}

/** The query string for a set of filters, with empty groups left out. */
export function filtersToQuery(filters: Partial<LibraryFilters>) {
  const params = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    const values = filters[key];
    if (values?.length) params.set(key, values.join(","));
  }
  const query = params.toString().replaceAll("%2C", ",");
  return query ? `?${query}` : "";
}

/** The filters with `value` switched on or off in one group. */
export function toggleFilter(filters: LibraryFilters, key: FilterKey, value: string): LibraryFilters {
  const current = filters[key];
  const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
  return { ...filters, [key]: next };
}

type FilterableWorkout = { duration_minutes: number | null; tags: Pick<Tag, "category" | "slug">[] };

/**
 * Workouts matching the filters. Within a group any selected value matches
 * (dumbbells OR kettlebell); across groups every group must match (a goal
 * AND a duration).
 */
export function filterWorkouts<T extends FilterableWorkout>(workouts: readonly T[], filters: LibraryFilters): T[] {
  const buckets = DURATIONS.filter((d) => filters.time.includes(d.value));

  return workouts.filter((workout) => {
    for (const group of FILTER_GROUPS) {
      const selected = filters[group.key];
      if (selected.length === 0 || group.category === null) continue;
      const matches = workout.tags.some((t) => t.category === group.category && selected.includes(t.slug));
      if (!matches) return false;
    }
    if (buckets.length > 0) {
      const minutes = workout.duration_minutes;
      if (minutes == null || !buckets.some((b) => minutes >= b.min && minutes <= b.max)) return false;
    }
    return true;
  });
}

/** Filters built from a member's intake: their goals and the kit they have. */
export function filtersFromIntake(intake: { goals: string[]; equipment: string[] }): Partial<LibraryFilters> {
  const equipment = intake.equipment.includes("none") ? intake.equipment : [...intake.equipment, "none"];
  return { goal: intake.goals, equipment };
}
