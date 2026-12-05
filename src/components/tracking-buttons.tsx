"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { CheckCircle2, Loader2, Play } from "lucide-react";

import { Button } from "@/components/ui/button";
import { enroll, logWorkout, type ActionState } from "@/lib/tracking-actions";

function ErrorMessage({ state }: { state: ActionState }) {
  return state.error ? (
    <p role="alert" className="text-sm text-destructive">
      {state.error}
    </p>
  ) : null;
}

/** "Mark complete" for a workout, optionally as part of a program day. */
export function LogWorkoutButton({
  workoutId,
  programDayId,
  label = "Mark complete",
}: {
  workoutId: string;
  programDayId?: string | null;
  label?: string;
}) {
  const [state, action, pending] = useActionState(logWorkout, {});

  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="workoutId" value={workoutId} />
      {programDayId ? <input type="hidden" name="programDayId" value={programDayId} /> : null}
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? <Loader2 className="animate-spin" aria-hidden /> : <CheckCircle2 aria-hidden />}
        {label}
      </Button>
      <ErrorMessage state={state} />
    </form>
  );
}

export function EnrollButton({ programId, label = "Start this program" }: { programId: string; label?: string }) {
  const [state, action, pending] = useActionState(enroll, {});

  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="programId" value={programId} />
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Play aria-hidden />}
        {label}
      </Button>
      <ErrorMessage state={state} />
    </form>
  );
}

/** A submit button that shows a spinner while its form is sending. */
export function PendingButton({ children, ...props }: React.ComponentProps<typeof Button>) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} {...props}>
      {pending && props.size === "icon" ? (
        <Loader2 className="animate-spin" aria-hidden />
      ) : (
        <>
          {pending ? <Loader2 className="animate-spin" aria-hidden /> : null}
          {children}
        </>
      )}
    </Button>
  );
}
