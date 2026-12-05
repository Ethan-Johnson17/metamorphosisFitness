import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, Circle, Clock, Lock, Moon, PartyPopper } from "lucide-react";

import { ProgressBar, dayLabel } from "@/components/program-progress";
import { EnrollButton, PendingButton } from "@/components/tracking-buttons";
import { Button } from "@/components/ui/button";
import { DIFFICULTY_LABELS } from "@/components/workout-card";
import { TIER_LABELS, canAccess } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import { getProgramBySlug, type CatalogProgram, type CatalogProgramDay } from "@/lib/catalog";
import { daysByWeek, isTrainingDay, type ProgramProgress } from "@/lib/programs";
import { getProgramStatuses } from "@/lib/tracking";
import { leaveProgram } from "@/lib/tracking-actions";
import { cn } from "@/lib/utils";

export async function generateMetadata(props: PageProps<"/programs/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const program = await getProgramBySlug(slug);
  return { title: program?.title ?? "Program" };
}

export default function ProgramPage(props: PageProps<"/programs/[slug]">) {
  return (
    <Suspense fallback={<div aria-hidden className="h-96 animate-pulse rounded-xl bg-muted" />}>
      <Program params={props.params} />
    </Suspense>
  );
}

async function Program({ params }: { params: PageProps<"/programs/[slug]">["params"] }) {
  const { slug } = await params;
  const program = await getProgramBySlug(slug);
  if (!program) notFound();

  const user = await getCurrentUser();
  const allowed = canAccess(user?.profile, program.required_tier);
  const statuses = user ? await getProgramStatuses(user.id, [program]) : null;
  const active = statuses?.active[0];
  const finished = statuses?.completedProgramIds.has(program.id) ?? false;

  return (
    <article className="flex flex-col gap-6">
      <Link href="/programs" className="flex items-center gap-1 text-sm font-medium text-primary">
        <ChevronLeft className="size-4" aria-hidden /> All programs
      </Link>

      <header>
        <h1 className="text-2xl font-semibold tracking-tight">{program.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          with {program.trainer_name} · {DIFFICULTY_LABELS[program.difficulty]}
        </p>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="size-4" aria-hidden /> {program.duration_weeks} weeks · {program.sessions_per_week}× a week
          </span>
          {program.average_minutes ? (
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-4" aria-hidden /> ~{program.average_minutes} min a session
            </span>
          ) : null}
        </div>
        {program.description ? <p className="mt-4 leading-relaxed">{program.description}</p> : null}
      </header>

      {active ? (
        <ActiveStatus program={program} enrollmentId={active.enrollment.id} progress={active.progress} />
      ) : !user ? (
        <div className="rounded-xl border bg-card p-4 text-sm shadow-xs">
          <p className="text-muted-foreground">Sign in to start this program and track your progress.</p>
          <Button asChild className="mt-3 w-full" size="lg">
            <Link href={`/login?next=/programs/${program.slug}`}>Sign in</Link>
          </Button>
        </div>
      ) : allowed ? (
        <div className="flex flex-col gap-3">
          {finished ? (
            <p className="flex items-center gap-2 rounded-xl bg-secondary px-4 py-3 text-sm font-medium text-secondary-foreground">
              <PartyPopper className="size-5 text-primary" aria-hidden /> You finished this program. Nice work!
            </p>
          ) : null}
          <EnrollButton programId={program.id} label={finished ? "Start again" : "Start this program"} />
          <p className="text-center text-xs text-muted-foreground">Go at your own pace: the next session is always one tap away.</p>
        </div>
      ) : (
        <div className="rounded-xl bg-accent px-4 py-3 text-sm text-accent-foreground">
          <p className="flex items-center gap-2 font-medium">
            <Lock className="size-4" aria-hidden /> Included with the {TIER_LABELS[program.required_tier]} plan
          </p>
          <p className="mt-1">Paid plans are coming soon. You can look through the plan below in the meantime.</p>
        </div>
      )}

      <Outline program={program} progress={active?.progress} linkWorkouts={allowed} />
    </article>
  );
}

function ActiveStatus({
  program,
  enrollmentId,
  progress,
}: {
  program: CatalogProgram;
  enrollmentId: string;
  progress: ProgramProgress<CatalogProgramDay>;
}) {
  const next = progress.next;
  return (
    <section aria-label="Your progress" className="flex flex-col gap-4 rounded-xl border border-primary bg-card p-4 shadow-xs">
      <ProgressBar done={progress.done} total={progress.total} label={`${program.title} progress`} />
      {next ? (
        <div>
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Up next</p>
          <p className="mt-1 font-semibold">{dayLabel(next)}</p>
          <ul className="mt-3 flex flex-col gap-2">
            {next.workouts.map((workout) => {
              const done = progress.doneWorkouts.has(`${next.id}:${workout.id}`);
              return (
                <li key={workout.id}>
                  <Link
                    href={`/workouts/${workout.id}?day=${next.id}`}
                    className="flex items-center gap-3 rounded-lg border bg-background px-3 py-2.5 text-sm hover:bg-accent/40"
                  >
                    {done ? (
                      <CheckCircle2 className="size-5 text-primary" aria-label="Done" />
                    ) : (
                      <Circle className="size-5 text-muted-foreground" aria-label="Not done yet" />
                    )}
                    <span className="flex-1 font-medium">{workout.title}</span>
                    {workout.duration_minutes ? (
                      <span className="text-muted-foreground">{workout.duration_minutes} min</span>
                    ) : null}
                    <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
      <form action={leaveProgram}>
        <input type="hidden" name="enrollmentId" value={enrollmentId} />
        <PendingButton variant="ghost" size="sm" className="text-muted-foreground">
          Leave program
        </PendingButton>
      </form>
    </section>
  );
}

function Outline({
  program,
  progress,
  linkWorkouts,
}: {
  program: CatalogProgram;
  progress?: ProgramProgress<CatalogProgramDay>;
  linkWorkouts: boolean;
}) {
  const weeks = daysByWeek(program.days);
  const currentWeek = progress?.next?.week_number ?? 1;

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">The plan</h2>
      {weeks.map(({ week, days }) => {
        const training = days.filter(isTrainingDay);
        const doneCount = training.filter((d) => progress?.doneDayIds.has(d.id)).length;
        return (
          <details key={week} open={week === currentWeek} className="group rounded-xl border bg-card shadow-xs">
            <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 [&::-webkit-details-marker]:hidden">
              <span className="font-medium">Week {week}</span>
              {progress ? (
                <span className="text-xs text-muted-foreground">
                  {doneCount}/{training.length} done
                </span>
              ) : null}
              <ChevronRight className="ml-auto size-4 text-muted-foreground transition-transform group-open:rotate-90" aria-hidden />
            </summary>
            <ol className="flex flex-col border-t">
              {days.map((day) => (
                <DayRow
                  key={day.id}
                  day={day}
                  done={progress?.doneDayIds.has(day.id) ?? false}
                  next={progress?.next?.id === day.id}
                  linkWorkouts={linkWorkouts}
                />
              ))}
            </ol>
          </details>
        );
      })}
    </section>
  );
}

function DayRow({
  day,
  done,
  next,
  linkWorkouts,
}: {
  day: CatalogProgramDay;
  done: boolean;
  next: boolean;
  linkWorkouts: boolean;
}) {
  const rest = !isTrainingDay(day);
  return (
    <li className={cn("flex gap-3 border-b px-4 py-3 last:border-b-0", next && "bg-secondary/60")}>
      <span className="mt-0.5">
        {rest ? (
          <Moon className="size-5 text-muted-foreground" aria-label="Rest day" />
        ) : done ? (
          <CheckCircle2 className="size-5 text-primary" aria-label="Done" />
        ) : (
          <Circle className="size-5 text-muted-foreground" aria-label="Not done yet" />
        )}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="text-sm">
          <span className="text-muted-foreground">Day {day.day_number} · </span>
          <span className="font-medium">{day.title}</span>
          {next ? <span className="ml-2 text-xs font-medium text-primary">Up next</span> : null}
        </p>
        {day.notes ? <p className="text-xs text-muted-foreground">{day.notes}</p> : null}
        {!rest ? (
          <ul className="flex flex-col gap-0.5 text-sm">
            {day.workouts.map((workout) => (
              <li key={workout.id}>
                {linkWorkouts ? (
                  <Link href={`/workouts/${workout.id}?day=${day.id}`} className="text-primary underline-offset-4 hover:underline">
                    {workout.title}
                  </Link>
                ) : (
                  <span className="text-muted-foreground">{workout.title}</span>
                )}
                {workout.duration_minutes ? (
                  <span className="text-muted-foreground"> · {workout.duration_minutes} min</span>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </li>
  );
}
