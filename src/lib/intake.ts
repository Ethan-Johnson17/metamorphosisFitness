import { z } from "zod";

/** Answer options for the intake questionnaire. Slugs match the seeded tags. */
export const GOALS = [
  { value: "build-muscle", label: "Build muscle" },
  { value: "lose-fat", label: "Lose fat" },
  { value: "get-stronger", label: "Get stronger" },
  { value: "mobility", label: "Move better" },
  { value: "endurance", label: "Build endurance" },
] as const;

export const EXPERIENCE = [
  { value: "beginner", label: "Beginner", description: "New to training, or coming back after a long break" },
  { value: "intermediate", label: "Intermediate", description: "Training regularly for 6 months or more" },
  { value: "advanced", label: "Advanced", description: "Several years of consistent, structured training" },
] as const;

export const EQUIPMENT = [
  { value: "none", label: "No equipment" },
  { value: "dumbbells", label: "Dumbbells" },
  { value: "resistance-bands", label: "Resistance bands" },
  { value: "kettlebell", label: "Kettlebell" },
  { value: "full-gym", label: "Full gym" },
] as const;

export const SESSION_MINUTES = [15, 30, 45, 60] as const;

type Values<T extends readonly { value: string }[]> = T[number]["value"];
export type Goal = Values<typeof GOALS>;
export type Experience = Values<typeof EXPERIENCE>;
export type Equipment = Values<typeof EQUIPMENT>;

const values = <T extends readonly { value: string }[]>(options: T) =>
  options.map((o) => o.value) as unknown as [Values<T>, ...Values<T>[]];

export const intakeSchema = z.object({
  name: z.string().trim().min(1, "Tell us what to call you.").max(80, "Keep this under 80 characters."),
  goals: z
    .array(z.enum(values(GOALS)))
    .min(1, "Pick at least one goal.")
    .max(3, "Pick up to three goals."),
  experience: z.enum(values(EXPERIENCE), { error: "Choose your experience level." }),
  daysPerWeek: z.coerce
    .number({ error: "Choose how many days a week." })
    .int()
    .min(1, "Choose how many days a week.")
    .max(7),
  sessionMinutes: z.coerce
    .number({ error: "Choose a session length." })
    .refine((n) => (SESSION_MINUTES as readonly number[]).includes(n), "Choose a session length."),
  equipment: z.array(z.enum(values(EQUIPMENT))).min(1, "Pick at least one option."),
  injuries: z.string().trim().max(1000, "Keep this under 1,000 characters.").optional().default(""),
  pregnantOrPostpartum: z.boolean(),
  notes: z.string().trim().max(1000, "Keep this under 1,000 characters.").optional().default(""),
  healthAcknowledged: z.literal(true, { error: "Please confirm you've read the health notice." }),
});

export type IntakeInput = z.infer<typeof intakeSchema>;
export type IntakeField = keyof IntakeInput;

/** The questionnaire's steps, in order, with the fields each one asks. */
export const INTAKE_STEPS = [
  { title: "About you", fields: ["name", "goals"] },
  { title: "Your training", fields: ["experience", "daysPerWeek", "sessionMinutes"] },
  { title: "Equipment", fields: ["equipment"] },
  { title: "Health", fields: ["injuries", "pregnantOrPostpartum", "notes", "healthAcknowledged"] },
] as const satisfies readonly { title: string; fields: readonly IntakeField[] }[];

export type FieldErrors = Partial<Record<IntakeField, string>>;

/** First error message per field, for showing next to each question. */
export function fieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const field = issue.path[0] as IntakeField | undefined;
    if (field && !errors[field]) errors[field] = issue.message;
  }
  return errors;
}

/** Reads the intake form's FormData into the shape `intakeSchema` expects. */
export function intakeFromFormData(form: FormData) {
  return {
    name: form.get("name") ?? "",
    goals: form.getAll("goals"),
    experience: form.get("experience") ?? undefined,
    daysPerWeek: form.get("daysPerWeek") ?? undefined,
    sessionMinutes: form.get("sessionMinutes") ?? undefined,
    equipment: form.getAll("equipment"),
    injuries: form.get("injuries") ?? "",
    pregnantOrPostpartum: form.get("pregnantOrPostpartum") === "yes",
    notes: form.get("notes") ?? "",
    healthAcknowledged: form.get("healthAcknowledged") === "on",
  };
}

export function labelFor(options: readonly { value: string; label: string }[], value: string) {
  return options.find((o) => o.value === value)?.label ?? value;
}
