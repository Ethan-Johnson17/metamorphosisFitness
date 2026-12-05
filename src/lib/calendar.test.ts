import { describe, expect, it } from "vitest";

import { addMonths, dayKey, monthGrid, monthQueryRange, parseMonth, safeTimeZone } from "./calendar";

describe("dayKey", () => {
  it("uses the member's time zone, not UTC", () => {
    const lateEvening = "2026-12-05T03:30:00Z"; // Dec 4, 7:30pm in Los Angeles
    expect(dayKey(lateEvening, "UTC")).toBe("2026-12-05");
    expect(dayKey(lateEvening, "America/Los_Angeles")).toBe("2026-12-04");
  });

  it("falls back to UTC for unknown zones", () => {
    expect(safeTimeZone("Mars/Olympus")).toBe("UTC");
    expect(safeTimeZone(undefined)).toBe("UTC");
    expect(safeTimeZone("Europe/London")).toBe("Europe/London");
  });
});

describe("months", () => {
  const fallback = { year: 2026, month: 12 };

  it("parses ?month= and rejects bad values", () => {
    expect(parseMonth("2026-02", fallback)).toEqual({ year: 2026, month: 2 });
    expect(parseMonth("2026-13", fallback)).toBe(fallback);
    expect(parseMonth(["2026-02"], fallback)).toBe(fallback);
  });

  it("steps across years", () => {
    expect(addMonths({ year: 2026, month: 12 }, 1)).toEqual({ year: 2027, month: 1 });
    expect(addMonths({ year: 2026, month: 1 }, -1)).toEqual({ year: 2025, month: 12 });
  });

  it("lays a month out in Sunday-first weeks", () => {
    const grid = monthGrid({ year: 2026, month: 12 }); // Dec 1, 2026 is a Tuesday
    expect(grid[0]).toEqual([null, null, "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05"]);
    expect(grid.flat().filter(Boolean)).toHaveLength(31);
    expect(grid.every((week) => week.length === 7)).toBe(true);
  });

  it("queries a day either side of the month", () => {
    expect(monthQueryRange({ year: 2026, month: 12 })).toEqual({
      from: "2026-11-30T00:00:00.000Z",
      to: "2027-01-02T00:00:00.000Z",
    });
  });
});
