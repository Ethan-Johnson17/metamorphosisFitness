import type { Metadata } from "next";
import { Suspense } from "react";

import { requireUser } from "@/lib/auth";
import type { Equipment, Experience, Goal } from "@/lib/intake";
import { createClient } from "@/lib/supabase/server";

import { IntakeForm, type IntakeDefaults } from "./intake-form";

export const metadata: Metadata = { title: "Get started" };

export default function IntakePage() {
  return (
    <Suspense fallback={<FormSkeleton />}>
      <Intake />
    </Suspense>
  );
}

async function Intake() {
  const user = await requireUser("/intake");
  const supabase = await createClient();
  const { data: intake } = await supabase
    .from("intake_responses")
    .select("*")
    .eq("member_id", user.id)
    .maybeSingle();

  // Prefill from earlier answers when a member retakes the questionnaire.
  const defaults: IntakeDefaults = {
    name: user.profile.full_name ?? "",
    goals: (intake?.goals ?? []) as Goal[],
    experience: intake?.experience as Experience | undefined,
    daysPerWeek: intake?.days_per_week ?? undefined,
    sessionMinutes: intake?.session_minutes ?? undefined,
    equipment: (intake?.equipment ?? []) as Equipment[],
    injuries: intake?.injuries ?? "",
    pregnantOrPostpartum: intake?.pregnant_or_postpartum ?? false,
    notes: intake?.notes ?? "",
  };

  return <IntakeForm defaults={defaults} />;
}

function FormSkeleton() {
  return (
    <div aria-hidden className="flex animate-pulse flex-col gap-6">
      <div className="h-1.5 rounded-full bg-muted" />
      <div className="h-8 w-2/3 rounded bg-muted" />
      <div className="h-11 rounded-md bg-muted" />
      <div className="h-48 rounded-md bg-muted" />
    </div>
  );
}
