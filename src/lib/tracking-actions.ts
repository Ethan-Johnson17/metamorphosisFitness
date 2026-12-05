"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { canAccess } from "@/lib/access";
import { requireUser } from "@/lib/auth";
import { getProgramDay, getPrograms, getWorkout } from "@/lib/catalog";
import { programProgress } from "@/lib/programs";
import { createClient } from "@/lib/supabase/server";
import { getActiveEnrollments, getProgramLogs } from "@/lib/tracking";

export type ActionState = { error?: string; ok?: boolean };

const logSchema = z.object({
  workoutId: z.uuid(),
  programDayId: z.uuid().nullable(),
});

/** Marks a workout complete, counting it toward a program day when given one. */
export async function logWorkout(_prev: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser("/workouts");
  const parsed = logSchema.safeParse({
    workoutId: form.get("workoutId"),
    programDayId: form.get("programDayId") || null,
  });
  if (!parsed.success) return { error: "Something went wrong. Please try again." };
  const { workoutId } = parsed.data;

  const workout = await getWorkout(workoutId);
  if (!workout || !canAccess(user.profile, workout.required_tier)) {
    return { error: "This workout isn't available on your plan." };
  }

  // Only count toward a program the member is following, on a day that has this workout.
  let programDayId: string | null = null;
  let enrollment: { id: string; created_at: string; program_id: string } | undefined;
  if (parsed.data.programDayId) {
    const found = await getProgramDay(parsed.data.programDayId);
    const enrollments = await getActiveEnrollments(user.id);
    enrollment = enrollments.find((e) => e.program_id === found?.program.id);
    if (found && enrollment && found.day.workouts.some((w) => w.id === workoutId)) {
      programDayId = found.day.id;
    }
  }

  const supabase = await createClient();
  const { error } = await supabase.from("workout_logs").insert({
    member_id: user.id,
    workout_id: workoutId,
    program_day_id: programDayId,
    duration_minutes: workout.duration_minutes,
  });
  if (error) return { error: "We couldn't save that. Please try again." };

  if (programDayId && enrollment) await completeProgramIfDone(user.id, enrollment);

  refresh();
  return { ok: true };
}

async function completeProgramIfDone(memberId: string, enrollment: { id: string; created_at: string; program_id: string }) {
  const program = (await getPrograms()).find((p) => p.id === enrollment.program_id);
  if (!program) return;
  const logs = await getProgramLogs(memberId, program.days.map((d) => d.id));
  const progress = programProgress(program.days, logs, enrollment.created_at);
  if (progress.total > 0 && progress.next === null) {
    const supabase = await createClient();
    await supabase
      .from("program_enrollments")
      .update({ status: "completed", completed_at: new Date().toISOString() })
      .eq("id", enrollment.id)
      .eq("member_id", memberId);
  }
}

/** Removes a log the member added by mistake. */
export async function undoLog(form: FormData) {
  const user = await requireUser("/log");
  const logId = z.uuid().safeParse(form.get("logId"));
  if (!logId.success) return;

  const supabase = await createClient();
  await supabase.from("workout_logs").delete().eq("id", logId.data).eq("member_id", user.id);
  refresh();
}

/** Starts a program. Starting one already in progress does nothing. */
export async function enroll(_prev: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser("/programs");
  const programId = z.uuid().safeParse(form.get("programId"));
  if (!programId.success) return { error: "Something went wrong. Please try again." };

  const program = (await getPrograms()).find((p) => p.id === programId.data);
  if (!program || !canAccess(user.profile, program.required_tier)) {
    return { error: "This program isn't available on your plan." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("program_enrollments").insert({ member_id: user.id, program_id: program.id });
  // 23505: already enrolled (one active enrollment per program).
  if (error && error.code !== "23505") return { error: "We couldn't start this program. Please try again." };

  refresh();
  return { ok: true };
}

/** Stops following a program. Logged workouts stay in the member's history. */
export async function leaveProgram(form: FormData) {
  const user = await requireUser("/programs");
  const enrollmentId = z.uuid().safeParse(form.get("enrollmentId"));
  if (!enrollmentId.success) return;

  const supabase = await createClient();
  await supabase
    .from("program_enrollments")
    .update({ status: "abandoned" })
    .eq("id", enrollmentId.data)
    .eq("member_id", user.id)
    .eq("status", "active");
  refresh();
}
