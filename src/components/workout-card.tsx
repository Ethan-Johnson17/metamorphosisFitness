import Link from "next/link";
import { CheckCircle2, Clock, Dumbbell, Lock } from "lucide-react";

import type { CatalogWorkout } from "@/lib/catalog";
import { cn } from "@/lib/utils";

export const DIFFICULTY_LABELS = { beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced" } as const;

/** Thumbnail, or a branded placeholder until the trainer adds one. */
export function WorkoutThumbnail({
  workout,
  className,
}: {
  workout: Pick<CatalogWorkout, "thumbnail_url" | "duration_minutes">;
  className?: string;
}) {
  return (
    <div className={cn("relative aspect-video overflow-hidden rounded-lg bg-secondary", className)}>
      {workout.thumbnail_url ? (
        // eslint-disable-next-line @next/next/no-img-element -- storage URLs; next/image config comes with uploads
        <img src={workout.thumbnail_url} alt="" className="size-full object-cover" />
      ) : (
        <div className="flex size-full items-center justify-center bg-gradient-to-br from-secondary to-accent">
          <Dumbbell className="size-7 text-primary/60" aria-hidden />
        </div>
      )}
      {workout.duration_minutes ? (
        <span className="absolute right-1.5 bottom-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[11px] font-medium text-white">
          {workout.duration_minutes} min
        </span>
      ) : null}
    </div>
  );
}

export function WorkoutCard({
  workout,
  href,
  locked,
  done,
}: {
  workout: CatalogWorkout;
  href: string;
  locked: boolean;
  done?: boolean;
}) {
  return (
    <Link
      href={href}
      className="flex gap-3 rounded-xl border bg-card p-2.5 shadow-xs transition-colors hover:bg-accent/40"
    >
      <WorkoutThumbnail workout={workout} className="w-32 shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 py-0.5">
        <p className="truncate font-medium">{workout.title}</p>
        <p className="truncate text-xs text-muted-foreground">
          {workout.trainer_name} · {DIFFICULTY_LABELS[workout.difficulty]}
        </p>
        <div className="flex items-center gap-2 text-xs">
          {done ? (
            <span className="inline-flex items-center gap-1 font-medium text-primary">
              <CheckCircle2 className="size-3.5" aria-hidden /> Done
            </span>
          ) : locked ? (
            <span className="inline-flex items-center gap-1 text-muted-foreground">
              <Lock className="size-3.5" aria-hidden /> Paid plan
            </span>
          ) : workout.required_tier === "free" ? (
            <span className="rounded-full bg-secondary px-2 py-0.5 font-medium text-primary">Free</span>
          ) : null}
          {workout.duration_minutes ? (
            <span className="inline-flex items-center gap-1 text-muted-foreground">
              <Clock className="size-3.5" aria-hidden /> {workout.duration_minutes} min
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
