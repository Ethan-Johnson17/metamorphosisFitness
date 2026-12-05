"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Choice } from "@/components/ui/choice";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  EQUIPMENT,
  EXPERIENCE,
  GOALS,
  INTAKE_STEPS,
  SESSION_MINUTES,
  fieldErrors,
  intakeFromFormData,
  intakeSchema,
  type FieldErrors,
  type IntakeField,
  type IntakeInput,
} from "@/lib/intake";
import { cn } from "@/lib/utils";

import { saveIntake, type IntakeState } from "./actions";

export type IntakeDefaults = Partial<Omit<IntakeInput, "healthAcknowledged">>;

const DAYS = [1, 2, 3, 4, 5, 6, 7] as const;

export function IntakeForm({ defaults }: { defaults: IntakeDefaults }) {
  const [step, setStep] = useState(0);
  const [clientErrors, setClientErrors] = useState<FieldErrors>({});
  const [state, formAction, pending] = useActionState(saveIntake, {} as IntakeState);
  const formRef = useRef<HTMLFormElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const errors: FieldErrors = { ...state.errors, ...clientErrors };
  const last = step === INTAKE_STEPS.length - 1;

  // If the server rejects an answer, jump back to the step that asks it.
  const [handledErrors, setHandledErrors] = useState(state.errors);
  if (state.errors !== handledErrors) {
    setHandledErrors(state.errors);
    const index = INTAKE_STEPS.findIndex((s) =>
      (s.fields as readonly IntakeField[]).some((f) => state.errors?.[f]),
    );
    if (index >= 0) setStep(index);
  }

  useEffect(() => {
    headingRef.current?.focus();
  }, [step]);

  /** Validates only the current step's questions. */
  function validateStep(index: number) {
    const fields = INTAKE_STEPS[index].fields as readonly IntakeField[];
    const result = intakeSchema.safeParse(intakeFromFormData(new FormData(formRef.current!)));
    const all = result.success ? {} : fieldErrors(result.error);
    const stepErrors = Object.fromEntries(
      Object.entries(all).filter(([field]) => fields.includes(field as IntakeField)),
    ) as FieldErrors;
    setClientErrors(stepErrors);
    return Object.keys(stepErrors).length === 0;
  }

  function goNext() {
    if (validateStep(step)) setStep((s) => s + 1);
  }

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={(event) => {
        if (!validateStep(step)) event.preventDefault();
      }}
      noValidate
      className="flex flex-1 flex-col"
    >
      <div className="mb-8">
        <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
          <span>
            Step {step + 1} of {INTAKE_STEPS.length}
          </span>
          <span>{INTAKE_STEPS[step].title}</span>
        </div>
        <div
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-label="Questionnaire progress"
          aria-valuemin={1}
          aria-valuemax={INTAKE_STEPS.length}
          aria-valuenow={step + 1}
        >
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${((step + 1) / INTAKE_STEPS.length) * 100}%` }}
          />
        </div>
      </div>

      {/* All steps stay mounted so every answer is submitted together. */}
      <Step index={0} current={step} headingRef={headingRef} title="Let's get to know you">
        <Field label="What should we call you?" htmlFor="name" error={errors.name}>
          <Input
            id="name"
            name="name"
            autoComplete="given-name"
            defaultValue={defaults.name}
            aria-invalid={Boolean(errors.name)}
          />
        </Field>
        <Group legend="What are your goals?" hint="Pick up to three." error={errors.goals}>
          {GOALS.map((goal) => (
            <Choice
              key={goal.value}
              name="goals"
              value={goal.value}
              label={goal.label}
              defaultChecked={defaults.goals?.includes(goal.value)}
            />
          ))}
        </Group>
      </Step>

      <Step index={1} current={step} headingRef={headingRef} title="How do you train?">
        <Group legend="Experience" error={errors.experience}>
          {EXPERIENCE.map((level) => (
            <Choice
              key={level.value}
              type="radio"
              name="experience"
              value={level.value}
              label={level.label}
              description={level.description}
              defaultChecked={defaults.experience === level.value}
            />
          ))}
        </Group>
        <Group legend="Days per week you can train" error={errors.daysPerWeek} columns={7}>
          {DAYS.map((days) => (
            <Choice
              key={days}
              type="radio"
              name="daysPerWeek"
              value={days}
              label={days}
              aria-label={`${days} ${days === 1 ? "day" : "days"} a week`}
              defaultChecked={defaults.daysPerWeek === days}
              className="justify-center px-0 [&>span:first-of-type]:hidden"
            />
          ))}
        </Group>
        <Group legend="Time per workout" error={errors.sessionMinutes} columns={4}>
          {SESSION_MINUTES.map((minutes) => (
            <Choice
              key={minutes}
              type="radio"
              name="sessionMinutes"
              value={minutes}
              label={`${minutes} min`}
              defaultChecked={defaults.sessionMinutes === minutes}
              className="justify-center px-0 [&>span:first-of-type]:hidden"
            />
          ))}
        </Group>
      </Step>

      <Step index={2} current={step} headingRef={headingRef} title="What equipment do you have?">
        <Group legend="Equipment" hint="Pick everything you can use." error={errors.equipment}>
          {EQUIPMENT.map((item) => (
            <Choice
              key={item.value}
              name="equipment"
              value={item.value}
              label={item.label}
              defaultChecked={defaults.equipment?.includes(item.value)}
            />
          ))}
        </Group>
      </Step>

      <Step index={3} current={step} headingRef={headingRef} title="A few health questions">
        <Field
          label="Any injuries or conditions your trainer should know about?"
          hint="Optional. Leave blank if none."
          htmlFor="injuries"
          error={errors.injuries}
        >
          <Textarea
            id="injuries"
            name="injuries"
            placeholder="e.g. Old knee injury, lower back pain when deadlifting"
            defaultValue={defaults.injuries}
            aria-invalid={Boolean(errors.injuries)}
          />
        </Field>
        <Group legend="Are you pregnant, or have you given birth in the last 12 months?" columns={2}>
          <Choice
            type="radio"
            name="pregnantOrPostpartum"
            value="no"
            label="No"
            defaultChecked={!defaults.pregnantOrPostpartum}
          />
          <Choice
            type="radio"
            name="pregnantOrPostpartum"
            value="yes"
            label="Yes"
            defaultChecked={defaults.pregnantOrPostpartum}
          />
        </Group>
        <Field label="Anything else?" hint="Optional." htmlFor="notes" error={errors.notes}>
          <Textarea
            id="notes"
            name="notes"
            placeholder="Schedule, preferences, what's worked before…"
            defaultValue={defaults.notes}
            aria-invalid={Boolean(errors.notes)}
          />
        </Field>
        <div className="rounded-lg bg-muted px-4 py-3 text-sm text-muted-foreground">
          Metamorphosis Fitness provides general fitness content, not medical advice. Check with a healthcare
          provider before starting a new exercise program, especially during pregnancy or after giving birth.
        </div>
        <Group error={errors.healthAcknowledged}>
          <Choice name="healthAcknowledged" label="I've read and understand this notice" />
        </Group>
      </Step>

      {state.message ? (
        <p role="alert" className="mt-6 text-sm text-destructive">
          {state.message}
        </p>
      ) : null}

      <div className="sticky bottom-0 mt-auto flex gap-3 bg-background pt-8 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {step > 0 ? (
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => {
              setClientErrors({});
              setStep((s) => s - 1);
            }}
            aria-label="Back"
          >
            <ArrowLeft aria-hidden />
          </Button>
        ) : null}
        {last ? (
          <Button type="submit" size="lg" className="flex-1" disabled={pending}>
            {pending ? <Loader2 className="animate-spin" aria-hidden /> : null}
            Find my trainer
          </Button>
        ) : (
          <Button type="button" size="lg" className="flex-1" onClick={goNext}>
            Continue
          </Button>
        )}
      </div>
    </form>
  );
}

function Step({
  index,
  current,
  title,
  headingRef,
  children,
}: {
  index: number;
  current: number;
  title: string;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  children: React.ReactNode;
}) {
  const active = index === current;
  return (
    <section hidden={!active} aria-hidden={!active} className="flex flex-col gap-8">
      <h1 ref={active ? headingRef : undefined} tabIndex={-1} className="text-2xl font-semibold tracking-tight outline-none">
        {title}
      </h1>
      {children}
    </section>
  );
}

function Field({
  label,
  hint,
  htmlFor,
  error,
  children,
}: {
  label: string;
  hint?: string;
  htmlFor: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={htmlFor}>{label}</Label>
      {hint ? <p className="-mt-1 text-sm text-muted-foreground">{hint}</p> : null}
      {children}
      <ErrorText error={error} />
    </div>
  );
}

function Group({
  legend,
  hint,
  error,
  columns = 1,
  children,
}: {
  legend?: string;
  hint?: string;
  error?: string;
  columns?: 1 | 2 | 4 | 7;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="flex flex-col gap-2" aria-invalid={Boolean(error)}>
      {legend ? <legend className="mb-2 text-sm font-medium">{legend}</legend> : null}
      {hint ? <p className="-mt-1 mb-1 text-sm text-muted-foreground">{hint}</p> : null}
      <div
        className={cn(
          "grid gap-2",
          columns === 2 && "grid-cols-2",
          columns === 4 && "grid-cols-4",
          columns === 7 && "grid-cols-7 gap-1.5",
        )}
      >
        {children}
      </div>
      <ErrorText error={error} />
    </fieldset>
  );
}

function ErrorText({ error }: { error?: string }) {
  return error ? (
    <p role="alert" className="text-sm text-destructive">
      {error}
    </p>
  ) : null;
}
