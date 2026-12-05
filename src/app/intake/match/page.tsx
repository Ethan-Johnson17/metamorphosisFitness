import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Award, Check, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import type { Experience, Goal } from "@/lib/intake";
import { rankTrainers, type TrainerMatch } from "@/lib/matching";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

import { chooseTrainer } from "../actions";

export const metadata: Metadata = { title: "Meet your trainer" };

type Trainer = Database["public"]["Functions"]["matchable_trainers"]["Returns"][number];

export default function MatchPage(props: PageProps<"/intake/match">) {
  return (
    <Suspense fallback={<div aria-hidden className="h-96 animate-pulse rounded-xl bg-muted" />}>
      <Match searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Match({ searchParams }: { searchParams: PageProps<"/intake/match">["searchParams"] }) {
  const user = await requireUser("/intake/match");
  const supabase = await createClient();

  const [{ data: intake }, { data: trainers }] = await Promise.all([
    supabase.from("intake_responses").select("*").eq("member_id", user.id).maybeSingle(),
    supabase.rpc("matchable_trainers"),
  ]);
  if (!intake) redirect("/intake");

  const ranked = rankTrainers(
    {
      goals: intake.goals as Goal[],
      experience: intake.experience as Experience,
      hasInjuries: Boolean(intake.injuries),
    },
    trainers ?? [],
  );

  // Lead with the trainer saved as the suggestion; it is the same as the top
  // ranked one unless trainers changed since the intake was submitted.
  const suggestedId = user.profile.suggested_trainer_id ?? ranked[0]?.trainer.trainer_id;
  const ordered = [
    ...ranked.filter((m) => m.trainer.trainer_id === suggestedId),
    ...ranked.filter((m) => m.trainer.trainer_id !== suggestedId),
  ];
  const currentId = user.profile.assigned_trainer_id;
  const chooseFailed = (await searchParams).error === "choose";

  return (
    <div className="flex flex-col gap-6 pb-10">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">
          {currentId ? "Your trainer" : "Meet your trainer"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {ordered.length > 1
            ? "Based on your answers, we think this trainer is the best fit. You can pick the other trainer instead."
            : "Based on your answers, here's who will coach you."}
        </p>
      </header>

      {intake.pregnant_or_postpartum ? (
        <p className="rounded-lg bg-accent px-4 py-3 text-sm text-accent-foreground">
          Because you&apos;re pregnant or recently gave birth, please get the go-ahead from your healthcare provider
          before you start. Your trainer will see this and adjust your plan. Dedicated prenatal and postpartum
          programs are coming soon.
        </p>
      ) : null}

      {chooseFailed ? (
        <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          We couldn&apos;t save your choice. That trainer may have stopped taking new members; please pick again.
        </p>
      ) : null}

      {ordered.length === 0 ? (
        <NoTrainers />
      ) : (
        <ul className="flex flex-col gap-4">
          {ordered.map((match) => (
            <li key={match.trainer.trainer_id}>
              <TrainerCard
                match={match}
                suggested={match.trainer.trainer_id === suggestedId}
                current={match.trainer.trainer_id === currentId}
              />
            </li>
          ))}
        </ul>
      )}

      {currentId ? (
        <Button asChild variant="ghost">
          <Link href="/profile">Keep my current trainer</Link>
        </Button>
      ) : null}
    </div>
  );
}

function TrainerCard({ match, suggested, current }: { match: TrainerMatch<Trainer>; suggested: boolean; current: boolean }) {
  const { trainer, reasons } = match;
  const firstName = trainer.display_name.split(" ")[0];

  return (
    <article className={`rounded-xl border bg-card p-5 shadow-xs ${suggested ? "border-primary" : ""}`}>
      {suggested ? (
        <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-primary">
          <Sparkles className="size-3.5" aria-hidden /> Recommended for you
        </p>
      ) : null}
      <div className="flex items-center gap-4">
        {trainer.photo_url ? (
          // eslint-disable-next-line @next/next/no-img-element -- storage URLs; next/image config comes with uploads
          <img src={trainer.photo_url} alt="" className="size-16 rounded-full object-cover" />
        ) : (
          <span aria-hidden className="flex size-16 items-center justify-center rounded-full bg-secondary text-xl font-semibold text-primary">
            {trainer.display_name.charAt(0)}
          </span>
        )}
        <div>
          <h2 className="text-lg font-semibold">{trainer.display_name}</h2>
          {trainer.certifications.length > 0 ? (
            <p className="flex items-center gap-1 text-sm text-muted-foreground">
              <Award className="size-4" aria-hidden /> {trainer.certifications.join(", ")}
            </p>
          ) : null}
        </div>
      </div>
      {trainer.bio ? <p className="mt-4 text-sm">{trainer.bio}</p> : null}
      {reasons.length > 0 ? (
        <ul className="mt-4 flex flex-col gap-1.5 text-sm">
          {reasons.map((reason) => (
            <li key={reason} className="flex gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden /> {reason}
            </li>
          ))}
        </ul>
      ) : null}
      <form action={chooseTrainer} className="mt-5">
        <input type="hidden" name="trainerId" value={trainer.trainer_id} />
        <Button type="submit" size="lg" className="w-full" variant={suggested ? "default" : "outline"} disabled={current}>
          {current ? `${firstName} is your trainer` : `Train with ${firstName}`}
        </Button>
      </form>
    </article>
  );
}

function NoTrainers() {
  return (
    <div className="rounded-xl border border-dashed p-6 text-center">
      <p className="text-sm text-muted-foreground">
        Our trainers aren&apos;t taking new members right now. You can still use the free workouts, and we&apos;ll
        match you with a trainer as soon as a spot opens.
      </p>
      <form action={chooseTrainer} className="mt-4">
        <input type="hidden" name="trainerId" value="" />
        <Button type="submit">Continue to the app</Button>
      </form>
    </div>
  );
}
