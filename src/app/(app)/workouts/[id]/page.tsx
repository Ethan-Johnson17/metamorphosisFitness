import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CheckCircle2, ChevronLeft, Clock, Gauge, Lock, PlayCircle, Undo2 } from "lucide-react";

import { PendingButton, LogWorkoutButton } from "@/components/tracking-buttons";
import { Button } from "@/components/ui/button";
import { VideoPlayer } from "@/components/video-player";
import { DIFFICULTY_LABELS, WorkoutThumbnail } from "@/components/workout-card";
import { TIER_LABELS, canAccess } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import { dayKey } from "@/lib/calendar";
import { getPlaybackId, getProgramDay, getWorkout, type CatalogWorkout } from "@/lib/catalog";
import { playbackTokens } from "@/lib/mux";
import { getActiveEnrollments, getLogs, getTimeZone } from "@/lib/tracking";
import { undoLog } from "@/lib/tracking-actions";

export async function generateMetadata(props: PageProps<"/workouts/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const workout = await getWorkout(id);
  return { title: workout?.title ?? "Workout" };
}

export default function WorkoutPage(props: PageProps<"/workouts/[id]">) {
  return (
    <Suspense fallback={<div aria-hidden className="aspect-video animate-pulse rounded-xl bg-muted" />}>
      <Workout params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Workout({
  params,
  searchParams,
}: {
  params: PageProps<"/workouts/[id]">["params"];
  searchParams: PageProps<"/workouts/[id]">["searchParams"];
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const workout = await getWorkout(id);
  if (!workout) notFound();

  const user = await getCurrentUser();
  const allowed = canAccess(user?.profile, workout.required_tier);

  // Opened from a program day: link back, and count the log toward that day.
  const dayParam = typeof query.day === "string" ? query.day : null;
  const programDay = dayParam ? await getProgramDay(dayParam) : null;
  const inProgram = programDay?.day.workouts.some((w) => w.id === workout.id) ? programDay : null;
  // Logs count toward the day only while the member is following that program.
  const enrolled =
    inProgram && user
      ? (await getActiveEnrollments(user.id)).some((e) => e.program_id === inProgram.program.id)
      : false;

  return (
    <article className="flex flex-col gap-5">
      {inProgram ? (
        <Link
          href={`/programs/${inProgram.program.slug}`}
          className="flex items-center gap-1 text-sm font-medium text-primary"
        >
          <ChevronLeft className="size-4" aria-hidden />
          {inProgram.program.title} · Week {inProgram.day.week_number}: {inProgram.day.title}
        </Link>
      ) : (
        <Link href="/workouts" className="flex items-center gap-1 text-sm font-medium text-primary">
          <ChevronLeft className="size-4" aria-hidden /> All workouts
        </Link>
      )}

      {allowed ? <Player workout={workout} /> : <LockedVideo workout={workout} signedIn={Boolean(user)} />}

      <header>
        <h1 className="text-2xl font-semibold tracking-tight">{workout.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">with {workout.trainer_name}</p>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          {workout.duration_minutes ? (
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-4" aria-hidden /> {workout.duration_minutes} min
            </span>
          ) : null}
          <span className="inline-flex items-center gap-1.5">
            <Gauge className="size-4" aria-hidden /> {DIFFICULTY_LABELS[workout.difficulty]}
          </span>
        </div>
      </header>

      {allowed && user ? (
        <LogSection workout={workout} memberId={user.id} programDayId={enrolled ? inProgram!.day.id : null} />
      ) : null}
      {allowed && !user ? (
        <div className="rounded-xl border bg-card p-4 text-sm shadow-xs">
          <p className="text-muted-foreground">Sign in to track this workout and build your streak.</p>
          <Button asChild variant="outline" className="mt-3 w-full">
            <Link href={`/login?next=/workouts/${workout.id}`}>Sign in</Link>
          </Button>
        </div>
      ) : null}

      {workout.description ? <p className="leading-relaxed">{workout.description}</p> : null}

      {workout.tags.length > 0 ? (
        <ul className="flex flex-wrap gap-2" aria-label="Tags">
          {workout.tags.map((tag) => (
            <li key={`${tag.category}-${tag.slug}`} className="rounded-full bg-secondary px-2.5 py-1 text-xs text-secondary-foreground">
              {tag.label}
            </li>
          ))}
        </ul>
      ) : null}
    </article>
  );
}

async function Player({ workout }: { workout: CatalogWorkout }) {
  const playbackId = await getPlaybackId(workout.id);
  const tokens = playbackId ? playbackTokens(playbackId) : null;

  if (playbackId && tokens) {
    return <VideoPlayer playbackId={playbackId} tokens={tokens} title={workout.title} />;
  }

  return (
    <div className="relative">
      <WorkoutThumbnail workout={workout} className="rounded-xl" />
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-xl bg-black/45 text-center text-white">
        <PlayCircle className="size-10 opacity-80" aria-hidden />
        <p className="px-6 text-sm font-medium">
          {playbackId ? "The video can't play right now. Please try again later." : "Video coming soon"}
        </p>
      </div>
    </div>
  );
}

function LockedVideo({ workout, signedIn }: { workout: CatalogWorkout; signedIn: boolean }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <WorkoutThumbnail workout={workout} className="rounded-xl" />
        <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-black/55 text-white">
          <Lock className="size-9" aria-hidden />
        </div>
      </div>
      <div className="rounded-xl bg-accent px-4 py-3 text-sm text-accent-foreground">
        <p className="font-medium">Included with the {TIER_LABELS[workout.required_tier]} plan</p>
        <p className="mt-1">
          {signedIn
            ? "Paid plans are coming soon. In the meantime, try one of the free workouts."
            : "Sign in to see what's included in your plan, or browse the free workouts."}
        </p>
        <div className="mt-3 flex gap-2">
          {signedIn ? null : (
            <Button asChild size="sm">
              <Link href={`/login?next=/workouts/${workout.id}`}>Sign in</Link>
            </Button>
          )}
          <Button asChild size="sm" variant="outline">
            <Link href="/workouts">Free workouts</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

async function LogSection({
  workout,
  memberId,
  programDayId,
}: {
  workout: CatalogWorkout;
  memberId: string;
  programDayId: string | null;
}) {
  const timeZone = await getTimeZone();
  const now = new Date();
  const today = dayKey(now, timeZone);
  // A day either side covers "today" in any time zone; dayKey() narrows it.
  const logs = await getLogs(memberId, {
    from: new Date(now.getTime() - 36 * 3600_000).toISOString(),
    to: new Date(now.getTime() + 36 * 3600_000).toISOString(),
  });
  const doneToday = logs.find(
    (log) =>
      log.workout_id === workout.id &&
      dayKey(log.completed_at, timeZone) === today &&
      (!programDayId || log.program_day_id === programDayId),
  );

  if (!doneToday) {
    return <LogWorkoutButton workoutId={workout.id} programDayId={programDayId} />;
  }

  return (
    <div className="flex items-center gap-3 rounded-xl border border-primary bg-secondary px-4 py-3">
      <CheckCircle2 className="size-6 shrink-0 text-primary" aria-hidden />
      <div className="flex-1">
        <p className="font-medium">Completed today</p>
        <p className="text-sm text-muted-foreground">Nice work. It&apos;s in your log.</p>
      </div>
      <form action={undoLog}>
        <input type="hidden" name="logId" value={doneToday.id} />
        <PendingButton variant="ghost" size="sm">
          <Undo2 aria-hidden /> Undo
        </PendingButton>
      </form>
    </div>
  );
}
