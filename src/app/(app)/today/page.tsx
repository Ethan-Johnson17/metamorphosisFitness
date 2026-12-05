import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ChevronRight, Flame, PartyPopper, UserRound } from "lucide-react";

import { ProgressBar, dayLabel } from "@/components/program-progress";
import { TrainerAvatar } from "@/components/trainer-avatar";
import { Button } from "@/components/ui/button";
import { WorkoutCard } from "@/components/workout-card";
import { canAccess } from "@/lib/access";
import { needsOnboarding, requireUser } from "@/lib/auth";
import { dayKey } from "@/lib/calendar";
import { getLibrary, getPrograms, type CatalogProgramDay } from "@/lib/catalog";
import { filterWorkouts, filtersFromIntake, parseFilters } from "@/lib/library";
import { recommendProgram } from "@/lib/programs";
import { createClient } from "@/lib/supabase/server";
import { getTrainer } from "@/lib/trainers";
import { getLogs, getProgramStatuses, getStreak, getTimeZone } from "@/lib/tracking";

export const metadata: Metadata = { title: "Today" };

export default function TodayPage() {
  return (
    <Suspense fallback={<div aria-hidden className="h-40 animate-pulse rounded-xl bg-muted" />}>
      <Today />
    </Suspense>
  );
}

async function Today() {
  const user = await requireUser("/today");
  if (needsOnboarding(user.profile)) redirect("/intake");

  const supabase = await createClient();
  const timeZone = await getTimeZone();
  const now = new Date();
  const [trainer, programs, library, streak, recentLogs, { data: intake }] = await Promise.all([
    getTrainer(user.profile.assigned_trainer_id),
    getPrograms(),
    getLibrary(),
    getStreak(timeZone),
    getLogs(user.id, { from: new Date(now.getTime() - 8 * 86400_000).toISOString(), to: now.toISOString() }),
    supabase.from("intake_responses").select("goals, equipment, experience").eq("member_id", user.id).maybeSingle(),
  ]);
  const statuses = await getProgramStatuses(user.id, programs);

  const firstName = user.profile.full_name?.split(" ")[0];
  const today = dayKey(now, timeZone);
  const doneToday = recentLogs.filter((log) => dayKey(log.completed_at, timeZone) === today).length;

  // Program: continue the most recent one, or suggest one.
  const current = statuses.active[0];
  const suggestion = current
    ? null
    : recommendProgram(
        programs.map((p) => ({ ...p, accessible: canAccess(user.profile, p.required_tier) })),
        { trainerId: user.profile.assigned_trainer_id, experience: intake?.experience ?? null },
      );

  // A few workouts that fit the member's goals and kit, then any they can open.
  const accessible = library.filter((w) => canAccess(user.profile, w.required_tier));
  const matching = intake ? filterWorkouts(accessible, { ...parseFilters({}), ...filtersFromIntake(intake) }) : [];
  const picks = [...matching, ...accessible.filter((w) => !matching.includes(w))].slice(0, 3);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Welcome back</p>
          <h1 className="text-2xl font-semibold tracking-tight">{firstName ? `Hi, ${firstName}` : "Hi there"}</h1>
        </div>
        <Link
          href="/profile"
          aria-label="Your profile"
          className="flex size-10 items-center justify-center rounded-full bg-secondary text-primary"
        >
          <UserRound className="size-5" aria-hidden />
        </Link>
      </header>

      <Link
        href="/log"
        className="flex items-center gap-4 rounded-xl border bg-card p-4 shadow-xs transition-colors hover:bg-accent/40"
      >
        <span className="flex size-12 items-center justify-center rounded-full bg-orange-100 text-orange-600 dark:bg-orange-950 dark:text-orange-400">
          <Flame className="size-6" aria-hidden />
        </span>
        <div className="flex-1">
          <p className="text-lg font-semibold">
            {streak === 1 ? "1 day streak" : `${streak} day streak`}
          </p>
          <p className="text-sm text-muted-foreground">
            {doneToday > 0
              ? `${doneToday === 1 ? "1 workout" : `${doneToday} workouts`} done today. Great work!`
              : streak > 0
                ? "Train today to keep it going."
                : "Finish a workout to start a streak."}
          </p>
        </div>
        <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
      </Link>

      {current ? (
        <section className="flex flex-col gap-4 rounded-xl border border-primary bg-card p-4 shadow-xs">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Your program</p>
              <Link href={`/programs/${current.program.slug}`} className="font-semibold hover:underline">
                {current.program.title}
              </Link>
            </div>
          </div>
          <ProgressBar done={current.progress.done} total={current.progress.total} label={`${current.program.title} progress`} />
          {current.progress.next ? (
            <>
              <div>
                <p className="text-xs text-muted-foreground">Up next</p>
                <p className="font-medium">{dayLabel(current.progress.next)}</p>
              </div>
              <Button asChild size="lg">
                <Link href={nextSessionHref(current.progress.next, current.progress.doneWorkouts)}>Start session</Link>
              </Button>
            </>
          ) : (
            <p className="flex items-center gap-2 text-sm font-medium">
              <PartyPopper className="size-5 text-primary" aria-hidden /> All sessions done!
            </p>
          )}
        </section>
      ) : suggestion ? (
        <section className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-xs">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {statuses.completedProgramIds.size > 0 ? "Ready for your next program?" : "Start a program"}
          </p>
          <div>
            <p className="font-semibold">{suggestion.title}</p>
            <p className="text-sm text-muted-foreground">
              {suggestion.duration_weeks} weeks · {suggestion.sessions_per_week}× a week · with {suggestion.trainer_name}
            </p>
          </div>
          <div className="flex gap-2">
            <Button asChild className="flex-1">
              <Link href={`/programs/${suggestion.slug}`}>View program</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/programs">See all</Link>
            </Button>
          </div>
        </section>
      ) : null}

      {picks.length > 0 ? (
        <section className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-semibold">Workouts for you</h2>
            <Link href="/workouts" className="text-sm font-medium text-primary">
              Browse all
            </Link>
          </div>
          <ul className="flex flex-col gap-3">
            {picks.map((workout) => (
              <li key={workout.id}>
                <WorkoutCard workout={workout} href={`/workouts/${workout.id}`} locked={false} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {trainer ? (
        <Link
          href="/messages"
          className="flex items-center gap-4 rounded-xl border bg-card p-4 shadow-xs transition-colors hover:bg-accent/40"
        >
          <TrainerAvatar name={trainer.display_name} photoUrl={trainer.photo_url} />
          <div className="flex-1">
            <p className="text-xs text-muted-foreground">Your trainer</p>
            <p className="font-medium">{trainer.display_name}</p>
          </div>
          <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
        </Link>
      ) : null}
    </div>
  );
}

/** The first workout of a program day the member hasn't done yet. */
function nextSessionHref(day: CatalogProgramDay, doneWorkouts: Set<string>) {
  const workout = day.workouts.find((w) => !doneWorkouts.has(`${day.id}:${w.id}`)) ?? day.workouts[0];
  return `/workouts/${workout.id}?day=${day.id}`;
}
