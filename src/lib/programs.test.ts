import { describe, expect, it } from "vitest";

import { daysByWeek, programProgress, recommendProgram, type ProgramDay } from "./programs";

const day = (id: string, week: number, dayNumber: number, workouts: string[], rest = false): ProgramDay => ({
  id,
  week_number: week,
  day_number: dayNumber,
  title: id,
  is_rest_day: rest,
  workouts: workouts.map((w) => ({ id: w })),
});

// Deliberately out of order: progress must follow week, then day.
const days = [
  day("w2d1", 2, 1, ["warmup", "legs"]),
  day("w1d3", 1, 3, [], true),
  day("w1d1", 1, 1, ["warmup", "chest"]),
  day("w1d2", 1, 2, ["back"]),
];

const log = (dayId: string, workoutId: string, at = "2026-12-02T10:00:00Z") => ({
  program_day_id: dayId,
  workout_id: workoutId,
  completed_at: at,
});

describe("programProgress", () => {
  const since = "2026-12-01T00:00:00Z";

  it("starts at the first training day", () => {
    const progress = programProgress(days, [], since);
    expect(progress.next?.id).toBe("w1d1");
    expect(progress).toMatchObject({ done: 0, total: 3 });
  });

  it("needs every workout of a day before the day is done", () => {
    const partial = programProgress(days, [log("w1d1", "warmup")], since);
    expect(partial.next?.id).toBe("w1d1");
    expect(partial.doneWorkouts.has("w1d1:warmup")).toBe(true);

    const full = programProgress(days, [log("w1d1", "warmup"), log("w1d1", "chest")], since);
    expect(full.next?.id).toBe("w1d2");
    expect(full.done).toBe(1);
  });

  it("skips rest days and finishes when every training day is done", () => {
    const logs = [log("w1d1", "warmup"), log("w1d1", "chest"), log("w1d2", "back"), log("w2d1", "warmup"), log("w2d1", "legs")];
    const progress = programProgress(days, logs, since);
    expect(progress.next).toBeNull();
    expect(progress).toMatchObject({ done: 3, total: 3 });
  });

  it("ignores logs from before the member enrolled and logs outside a program", () => {
    const logs = [
      log("w1d1", "warmup", "2026-11-30T10:00:00Z"),
      log("w1d1", "chest", "2026-11-30T10:00:00Z"),
      { program_day_id: null, workout_id: "back", completed_at: "2026-12-02T10:00:00Z" },
    ];
    expect(programProgress(days, logs, since).done).toBe(0);
  });
});

describe("daysByWeek", () => {
  it("groups days by week, in order", () => {
    expect(daysByWeek(days).map((w) => [w.week, w.days.map((d) => d.id)])).toEqual([
      [1, ["w1d1", "w1d2", "w1d3"]],
      [2, ["w2d1"]],
    ]);
  });
});

describe("recommendProgram", () => {
  const program = (id: string, trainer_id: string, difficulty: string, accessible: boolean) => ({
    id,
    trainer_id,
    difficulty,
    accessible,
  });

  it("prefers programs on the member's plan, then their trainer, then their level", () => {
    const programs = [
      program("paid-mine", "alex", "beginner", false),
      program("free-other", "blair", "intermediate", true),
      program("free-mine", "alex", "intermediate", true),
      program("free-mine-level", "alex", "beginner", true),
    ];
    expect(recommendProgram(programs, { trainerId: "alex", experience: "beginner" })?.id).toBe("free-mine-level");
    expect(recommendProgram(programs.slice(0, 2), { trainerId: "alex", experience: "beginner" })?.id).toBe("free-other");
    expect(recommendProgram([], { trainerId: null, experience: null })).toBeNull();
  });
});
