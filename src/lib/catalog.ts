import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";

import type { Tag } from "@/lib/library";
import type { Enums } from "@/lib/supabase/database.types";
import { createPublicClient } from "@/lib/supabase/public";

/**
 * The public catalog: published workouts, programs and tags. It is the same
 * for every visitor, so it is cached and shared. Access is decided per viewer
 * when rendering; video playback is gated separately by signed Mux tokens.
 *
 * Anything that publishes or edits content must call updateTag(CATALOG_TAG).
 */
export const CATALOG_TAG = "catalog";

const isUuid = (value: string) => z.uuid().safeParse(value).success;

async function trainerNames() {
  const supabase = createPublicClient();
  const { data, error } = await supabase.from("trainer_profiles").select("profile_id, display_name");
  if (error) throw error;
  return new Map(data.map((t) => [t.profile_id, t.display_name]));
}

const WORKOUT_FIELDS =
  "id, trainer_id, title, description, duration_minutes, difficulty, required_tier, thumbnail_url, video_status, published_at, workout_tags(tags(category, slug, label))";

type WorkoutRow = {
  id: string;
  trainer_id: string;
  title: string;
  description: string | null;
  duration_minutes: number | null;
  difficulty: Enums<"experience_level">;
  required_tier: Enums<"access_tier">;
  thumbnail_url: string | null;
  video_status: Enums<"video_status">;
  workout_tags: { tags: Tag | null }[];
};

function toWorkout(row: WorkoutRow, names: Map<string, string>) {
  const { workout_tags, ...rest } = row;
  return {
    ...rest,
    trainer_name: names.get(row.trainer_id) ?? "Metamorphosis trainer",
    tags: workout_tags.flatMap((wt) => (wt.tags ? [wt.tags] : [])),
  };
}

export type CatalogWorkout = ReturnType<typeof toWorkout>;

/** Every published workout, newest first. */
export async function getLibrary(): Promise<CatalogWorkout[]> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");

  const supabase = createPublicClient();
  const [{ data, error }, names] = await Promise.all([
    supabase
      .from("workouts")
      .select(WORKOUT_FIELDS)
      .eq("is_published", true)
      .order("published_at", { ascending: false }),
    trainerNames(),
  ]);
  if (error) throw error;
  return (data as unknown as WorkoutRow[]).map((row) => toWorkout(row, names));
}

/** One published workout, or null. */
export async function getWorkout(id: string): Promise<CatalogWorkout | null> {
  if (!isUuid(id)) return null;
  const workouts = await getLibrary();
  return workouts.find((w) => w.id === id) ?? null;
}

/**
 * The Mux playback ID for a published workout with a ready video. Kept out of
 * the shared catalog: callers must check access before using it.
 */
export async function getPlaybackId(workoutId: string): Promise<string | null> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");

  if (!isUuid(workoutId)) return null;
  const supabase = createPublicClient();
  const { data } = await supabase
    .from("workouts")
    .select("mux_playback_id, video_status")
    .eq("id", workoutId)
    .eq("is_published", true)
    .maybeSingle();
  return data?.video_status === "ready" ? data.mux_playback_id : null;
}

/** Library filter options, by category. */
export async function getTags(): Promise<Tag[]> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");

  const supabase = createPublicClient();
  const { data, error } = await supabase.from("tags").select("category, slug, label").order("label");
  if (error) throw error;
  return data;
}

const PROGRAM_FIELDS = `
  id, trainer_id, title, slug, description, duration_weeks, difficulty, required_tier, cover_image_url, published_at,
  program_days(id, week_number, day_number, title, notes, is_rest_day,
    program_day_workouts(position, workouts(${WORKOUT_FIELDS})))
`;

type ProgramRow = {
  id: string;
  trainer_id: string;
  title: string;
  slug: string;
  description: string | null;
  duration_weeks: number;
  difficulty: Enums<"experience_level">;
  required_tier: Enums<"access_tier">;
  cover_image_url: string | null;
  program_days: {
    id: string;
    week_number: number;
    day_number: number;
    title: string;
    notes: string | null;
    is_rest_day: boolean;
    program_day_workouts: { position: number; workouts: WorkoutRow | null }[];
  }[];
};

function toProgram(row: ProgramRow, names: Map<string, string>) {
  const { program_days, ...rest } = row;
  const days = program_days
    .map(({ program_day_workouts, ...day }) => ({
      ...day,
      // Unpublished workouts are hidden from members, so they drop out here.
      workouts: program_day_workouts
        .filter((pdw) => pdw.workouts)
        .sort((a, b) => a.position - b.position)
        .map((pdw) => toWorkout(pdw.workouts!, names)),
    }))
    .sort((a, b) => a.week_number - b.week_number || a.day_number - b.day_number);
  const trainingDays = days.filter((d) => !d.is_rest_day && d.workouts.length > 0);

  return {
    ...rest,
    trainer_name: names.get(row.trainer_id) ?? "Metamorphosis trainer",
    days,
    sessions_per_week: Math.round(trainingDays.length / Math.max(row.duration_weeks, 1)),
    average_minutes: trainingDays.length
      ? Math.round(
          trainingDays.reduce((sum, d) => sum + d.workouts.reduce((s, w) => s + (w.duration_minutes ?? 0), 0), 0) /
            trainingDays.length,
        )
      : null,
  };
}

export type CatalogProgram = ReturnType<typeof toProgram>;
export type CatalogProgramDay = CatalogProgram["days"][number];

/** Every published program, newest first, with its days and workouts. */
export async function getPrograms(): Promise<CatalogProgram[]> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");

  const supabase = createPublicClient();
  const [{ data, error }, names] = await Promise.all([
    supabase
      .from("programs")
      .select(PROGRAM_FIELDS)
      .eq("is_published", true)
      .order("published_at", { ascending: false }),
    trainerNames(),
  ]);
  if (error) throw error;
  return (data as unknown as ProgramRow[]).map((row) => toProgram(row, names));
}

export async function getProgramBySlug(slug: string) {
  return (await getPrograms()).find((p) => p.slug === slug) ?? null;
}

/** A program day and its program, for linking a workout back to its plan. */
export async function getProgramDay(dayId: string) {
  if (!isUuid(dayId)) return null;
  for (const program of await getPrograms()) {
    const day = program.days.find((d) => d.id === dayId);
    if (day) return { program, day };
  }
  return null;
}
