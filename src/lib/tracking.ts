import "server-only";

import { cookies } from "next/headers";

import { safeTimeZone } from "@/lib/calendar";
import type { CatalogProgram } from "@/lib/catalog";
import { programProgress } from "@/lib/programs";
import { createClient } from "@/lib/supabase/server";

/** Cookie the app sets with the browser's time zone, so days and streaks match the member's clock. */
export const TIME_ZONE_COOKIE = "tz";

export async function getTimeZone() {
  const store = await cookies();
  return safeTimeZone(store.get(TIME_ZONE_COOKIE)?.value);
}

/** Consecutive days with a logged workout, ending today or yesterday. */
export async function getStreak(timeZone: string) {
  const supabase = await createClient();
  const { data } = await supabase.rpc("current_streak", { tz: timeZone });
  return data ?? 0;
}

/** The signed-in member's logs between two instants, newest first, with workout titles. */
export async function getLogs(memberId: string, range: { from: string; to: string }) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workout_logs")
    .select("id, workout_id, program_day_id, completed_at, duration_minutes, workouts(title)")
    .eq("member_id", memberId)
    .gte("completed_at", range.from)
    .lt("completed_at", range.to)
    .order("completed_at", { ascending: false });
  if (error) throw error;
  return data;
}

export type LogEntry = Awaited<ReturnType<typeof getLogs>>[number];

/** The member's program enrollments, most recent first. */
export async function getEnrollments(memberId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("program_enrollments")
    .select("id, program_id, status, started_on, created_at, completed_at")
    .eq("member_id", memberId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

export type Enrollment = Awaited<ReturnType<typeof getEnrollments>>[number];

/** The member's active program enrollments, most recent first. */
export async function getActiveEnrollments(memberId: string) {
  return (await getEnrollments(memberId)).filter((e) => e.status === "active");
}

/** The member's logs against any of these program days. */
export async function getProgramLogs(memberId: string, dayIds: string[]) {
  if (dayIds.length === 0) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workout_logs")
    .select("program_day_id, workout_id, completed_at")
    .eq("member_id", memberId)
    .in("program_day_id", dayIds);
  if (error) throw error;
  return data;
}

/**
 * The member's active programs with their progress, most recently started
 * first, and the programs they have finished.
 */
export async function getProgramStatuses(memberId: string, programs: CatalogProgram[]) {
  const enrollments = await getEnrollments(memberId);
  const byId = new Map(programs.map((p) => [p.id, p]));
  const active = enrollments.filter((e) => e.status === "active" && byId.has(e.program_id));
  const logs = await getProgramLogs(
    memberId,
    active.flatMap((e) => byId.get(e.program_id)!.days.map((d) => d.id)),
  );

  return {
    active: active.map((enrollment) => {
      const program = byId.get(enrollment.program_id)!;
      return { enrollment, program, progress: programProgress(program.days, logs, enrollment.created_at) };
    }),
    completedProgramIds: new Set(enrollments.filter((e) => e.status === "completed").map((e) => e.program_id)),
  };
}
