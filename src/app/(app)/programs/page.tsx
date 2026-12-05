import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CalendarDays, CheckCircle2, Clock, Layers, Lock } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { ProgressBar } from "@/components/program-progress";
import { DIFFICULTY_LABELS } from "@/components/workout-card";
import { canAccess } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import { getPrograms, type CatalogProgram } from "@/lib/catalog";
import { getProgramStatuses } from "@/lib/tracking";

export const metadata: Metadata = { title: "Programs" };

export default function ProgramsPage() {
  return (
    <>
      <PageHeader title="Programs" description="Structured multi-week plans." />
      <Suspense
        fallback={
          <div aria-hidden className="flex flex-col gap-4">
            <div className="h-48 animate-pulse rounded-xl bg-muted" />
            <div className="h-48 animate-pulse rounded-xl bg-muted" />
          </div>
        }
      >
        <Programs />
      </Suspense>
    </>
  );
}

async function Programs() {
  const [programs, user] = await Promise.all([getPrograms(), getCurrentUser()]);
  const statuses = user ? await getProgramStatuses(user.id, programs) : null;

  if (programs.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-xl border border-dashed px-6 py-12 text-center">
        <Layers className="size-8 text-muted-foreground" aria-hidden />
        <p className="mt-3 max-w-xs text-sm text-muted-foreground">
          No programs have been published yet. Check back soon.
        </p>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-4">
      {programs.map((program) => {
        const active = statuses?.active.find((a) => a.program.id === program.id);
        return (
          <li key={program.id}>
            <ProgramCard
              program={program}
              locked={!canAccess(user?.profile, program.required_tier)}
              progress={active?.progress}
              completed={statuses?.completedProgramIds.has(program.id) ?? false}
            />
          </li>
        );
      })}
    </ul>
  );
}

function ProgramCard({
  program,
  locked,
  progress,
  completed,
}: {
  program: CatalogProgram;
  locked: boolean;
  progress?: { done: number; total: number };
  completed: boolean;
}) {
  return (
    <Link
      href={`/programs/${program.slug}`}
      className="block overflow-hidden rounded-xl border bg-card shadow-xs transition-colors hover:bg-accent/40"
    >
      <div className="relative h-28 bg-gradient-to-br from-primary to-primary/60">
        {program.cover_image_url ? (
          // eslint-disable-next-line @next/next/no-img-element -- storage URLs; next/image config comes with uploads
          <img src={program.cover_image_url} alt="" className="size-full object-cover" />
        ) : null}
        <span className="absolute top-3 left-3 rounded-full bg-background/90 px-2.5 py-1 text-xs font-medium">
          {progress ? "In progress" : completed ? "Completed" : locked ? "Paid plan" : program.required_tier === "free" ? "Free" : DIFFICULTY_LABELS[program.difficulty]}
        </span>
      </div>
      <div className="flex flex-col gap-3 p-4">
        <div>
          <h2 className="text-lg font-semibold">{program.title}</h2>
          <p className="text-sm text-muted-foreground">
            with {program.trainer_name} · {DIFFICULTY_LABELS[program.difficulty]}
          </p>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="size-4" aria-hidden /> {program.duration_weeks} weeks · {program.sessions_per_week}× a week
          </span>
          {program.average_minutes ? (
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-4" aria-hidden /> ~{program.average_minutes} min
            </span>
          ) : null}
          {locked ? (
            <span className="inline-flex items-center gap-1.5">
              <Lock className="size-4" aria-hidden /> Paid plan
            </span>
          ) : null}
          {completed && !progress ? (
            <span className="inline-flex items-center gap-1.5 text-primary">
              <CheckCircle2 className="size-4" aria-hidden /> Finished
            </span>
          ) : null}
        </div>
        {progress ? <ProgressBar done={progress.done} total={progress.total} label={`${program.title} progress`} /> : null}
      </div>
    </Link>
  );
}
