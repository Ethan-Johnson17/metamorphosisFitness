"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { requireUser } from "@/lib/auth";
import { fieldErrors, intakeFromFormData, intakeSchema, type FieldErrors } from "@/lib/intake";
import { rankTrainers } from "@/lib/matching";
import { createClient } from "@/lib/supabase/server";

export type IntakeState = { errors?: FieldErrors; message?: string };

/** Saves the questionnaire, picks a suggested trainer, then shows the match. */
export async function saveIntake(_prev: IntakeState, form: FormData): Promise<IntakeState> {
  const user = await requireUser("/intake");

  const parsed = intakeSchema.safeParse(intakeFromFormData(form));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const intake = parsed.data;

  const supabase = await createClient();
  const { error: intakeError } = await supabase.from("intake_responses").upsert({
    member_id: user.id,
    goals: intake.goals,
    experience: intake.experience,
    days_per_week: intake.daysPerWeek,
    session_minutes: intake.sessionMinutes,
    equipment: intake.equipment,
    injuries: intake.injuries || null,
    pregnant_or_postpartum: intake.pregnantOrPostpartum,
    notes: intake.notes || null,
    health_acknowledged_at: new Date().toISOString(),
  });
  if (intakeError) return { message: "We couldn't save your answers. Please try again." };

  const { data: trainers } = await supabase.rpc("matchable_trainers");
  const [best] = rankTrainers(
    { goals: intake.goals, experience: intake.experience, hasInjuries: intake.injuries.length > 0 },
    trainers ?? [],
  );

  const { error: profileError } = await supabase
    .from("profiles")
    .update({ full_name: intake.name, suggested_trainer_id: best?.trainer.trainer_id ?? null })
    .eq("id", user.id);
  if (profileError) return { message: "We couldn't save your answers. Please try again." };

  redirect("/intake/match");
}

/** The member confirms the suggested trainer or picks the other one. */
export async function chooseTrainer(form: FormData) {
  const user = await requireUser("/intake/match");
  const trainerId = z.uuid().nullable().parse(form.get("trainerId") || null);

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      // With no trainer available, keep any trainer the member already has.
      assigned_trainer_id: trainerId ?? user.profile.assigned_trainer_id,
      onboarded_at: user.profile.onboarded_at ?? new Date().toISOString(),
    })
    .eq("id", user.id);
  if (error) redirect("/intake/match?error=choose");

  redirect("/today");
}
