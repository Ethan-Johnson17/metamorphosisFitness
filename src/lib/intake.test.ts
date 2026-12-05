import { describe, expect, it } from "vitest";

import { fieldErrors, intakeFromFormData, intakeSchema } from "./intake";

function form(entries: [string, string][]) {
  const f = new FormData();
  for (const [k, v] of entries) f.append(k, v);
  return f;
}

const valid: [string, string][] = [
  ["name", " Sam "],
  ["goals", "build-muscle"],
  ["goals", "mobility"],
  ["experience", "beginner"],
  ["daysPerWeek", "3"],
  ["sessionMinutes", "30"],
  ["equipment", "dumbbells"],
  ["injuries", "  Sore left knee  "],
  ["pregnantOrPostpartum", "no"],
  ["healthAcknowledged", "on"],
];

describe("intakeSchema", () => {
  it("parses a complete form", () => {
    const result = intakeSchema.safeParse(intakeFromFormData(form(valid)));
    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({
      name: "Sam",
      goals: ["build-muscle", "mobility"],
      daysPerWeek: 3,
      sessionMinutes: 30,
      injuries: "Sore left knee",
      pregnantOrPostpartum: false,
      healthAcknowledged: true,
    });
  });

  it("requires a goal, a known session length and the health notice", () => {
    const result = intakeSchema.safeParse(
      intakeFromFormData(
        form(
          valid
            .filter(([k]) => !["goals", "healthAcknowledged", "sessionMinutes"].includes(k))
            .concat([["sessionMinutes", "20"]]),
        ),
      ),
    );
    expect(result.success).toBe(false);
    const fields = result.error!.issues.map((i) => i.path[0]);
    expect(fields).toEqual(expect.arrayContaining(["goals", "healthAcknowledged", "sessionMinutes"]));
  });

  it("reports one message per field", () => {
    const result = intakeSchema.safeParse(intakeFromFormData(form([])));
    const errors = fieldErrors(result.error!);
    expect(errors.name).toBe("Tell us what to call you.");
    expect(errors.goals).toBe("Pick at least one goal.");
    expect(errors.healthAcknowledged).toBe("Please confirm you've read the health notice.");
  });

  it("rejects unknown option values", () => {
    const result = intakeSchema.safeParse(intakeFromFormData(form([...valid, ["goals", "fly"]])));
    expect(result.success).toBe(false);
  });
});
