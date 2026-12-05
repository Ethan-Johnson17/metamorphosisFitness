import { describe, expect, it } from "vitest";

import { canAccess } from "./access";
import { activeFilterCount, filterWorkouts, filtersFromIntake, filtersToQuery, parseFilters, toggleFilter } from "./library";

const workout = (id: string, minutes: number | null, tags: [string, string][]) => ({
  id,
  duration_minutes: minutes,
  tags: tags.map(([category, slug]) => ({ category: category as "goal", slug })),
});

const workouts = [
  workout("starter", 20, [["goal", "lose-fat"], ["equipment", "none"], ["body_area", "full-body"]]),
  workout("chest", 40, [["goal", "build-muscle"], ["equipment", "dumbbells"], ["body_area", "chest"]]),
  workout("kb", 25, [["goal", "lose-fat"], ["equipment", "kettlebell"], ["body_area", "full-body"]]),
  workout("demo", null, [["goal", "get-stronger"], ["equipment", "none"]]),
];
const ids = (list: { id: string }[]) => list.map((w) => w.id);

describe("parseFilters", () => {
  it("reads comma-separated and repeated values, dropping junk and duplicates", () => {
    const filters = parseFilters({ goal: "lose-fat,build-muscle,lose-fat", equipment: ["none", "kettlebell"], area: "<script>" });
    expect(filters.goal).toEqual(["lose-fat", "build-muscle"]);
    expect(filters.equipment).toEqual(["none", "kettlebell"]);
    expect(filters.area).toEqual([]);
    expect(activeFilterCount(filters)).toBe(4);
  });
});

describe("filterWorkouts", () => {
  it("returns everything with no filters", () => {
    expect(ids(filterWorkouts(workouts, parseFilters({})))).toEqual(["starter", "chest", "kb", "demo"]);
  });

  it("matches any value within a group and every group across groups", () => {
    expect(ids(filterWorkouts(workouts, parseFilters({ equipment: "none,kettlebell" })))).toEqual(["starter", "kb", "demo"]);
    expect(ids(filterWorkouts(workouts, parseFilters({ goal: "lose-fat", equipment: "none" })))).toEqual(["starter"]);
  });

  it("filters by duration bucket and skips workouts with no duration", () => {
    expect(ids(filterWorkouts(workouts, parseFilters({ time: "30" })))).toEqual(["starter", "kb"]);
    expect(ids(filterWorkouts(workouts, parseFilters({ time: "15,45" })))).toEqual(["chest"]);
  });
});

describe("filter URLs", () => {
  it("toggles a value and builds a readable query string", () => {
    const on = toggleFilter(parseFilters({ goal: "lose-fat" }), "time", "30");
    expect(filtersToQuery(on)).toBe("?goal=lose-fat&time=30");
    const off = toggleFilter(on, "goal", "lose-fat");
    expect(filtersToQuery(off)).toBe("?time=30");
    expect(filtersToQuery(toggleFilter(off, "time", "30"))).toBe("");
  });

  it("builds filters from an intake, always including no-equipment workouts", () => {
    expect(filtersFromIntake({ goals: ["build-muscle"], equipment: ["dumbbells"] })).toEqual({
      goal: ["build-muscle"],
      equipment: ["dumbbells", "none"],
    });
  });
});

describe("canAccess", () => {
  it("gives visitors free content only", () => {
    expect(canAccess(null, "free")).toBe(true);
    expect(canAccess(null, "programs")).toBe(false);
  });

  it("compares member tiers and lets staff see everything", () => {
    expect(canAccess({ role: "member", tier: "free" }, "programs")).toBe(false);
    expect(canAccess({ role: "member", tier: "programs" }, "programs")).toBe(true);
    expect(canAccess({ role: "member", tier: "coaching" }, "programs")).toBe(true);
    expect(canAccess({ role: "member", tier: "programs" }, "coaching")).toBe(false);
    expect(canAccess({ role: "trainer", tier: "free" }, "coaching")).toBe(true);
  });
});
