/** Dates as `YYYY-MM-DD` strings in the member's time zone. */
export type DayKey = string;

/** Falls back to UTC when the zone is missing or not one the runtime knows. */
export function safeTimeZone(tz: string | null | undefined): string {
  if (!tz) return "UTC";
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return tz;
  } catch {
    return "UTC";
  }
}

/** The calendar day an instant falls on in `tz`. */
export function dayKey(instant: Date | string, tz: string): DayKey {
  // en-CA formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(instant));
}

export type Month = { year: number; month: number }; // month is 1-12

/** Reads `?month=2026-12`, falling back to `fallback` when missing or invalid. */
export function parseMonth(value: unknown, fallback: Month): Month {
  if (typeof value !== "string") return fallback;
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  if (!match) return fallback;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (year < 2000 || year > 2100 || month < 1 || month > 12) return fallback;
  return { year, month };
}

export function monthOf(key: DayKey): Month {
  return { year: Number(key.slice(0, 4)), month: Number(key.slice(5, 7)) };
}

export function formatMonthParam({ year, month }: Month) {
  return `${year}-${String(month).padStart(2, "0")}`;
}

export function addMonths({ year, month }: Month, delta: number): Month {
  const index = year * 12 + (month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

export function compareMonths(a: Month, b: Month) {
  return a.year * 12 + a.month - (b.year * 12 + b.month);
}

export function monthLabel({ year, month }: Month) {
  return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    Date.UTC(year, month - 1, 1),
  );
}

/**
 * The weeks to draw for a month, Sunday first. Days outside the month are
 * null, so every week has seven cells.
 */
export function monthGrid({ year, month }: Month): (DayKey | null)[][] {
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells: (DayKey | null)[] = Array(firstWeekday).fill(null);
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(`${formatMonthParam({ year, month })}-${String(day).padStart(2, "0")}`);
  }
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (DayKey | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

/**
 * UTC instants that safely cover a whole month in any time zone (a day of
 * margin each side). Filter the results with dayKey() afterwards.
 */
export function monthQueryRange({ year, month }: Month) {
  return {
    from: new Date(Date.UTC(year, month - 1, 0)).toISOString(),
    to: new Date(Date.UTC(year, month, 2)).toISOString(),
  };
}
