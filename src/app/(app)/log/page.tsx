import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CalendarCheck, ChevronLeft, ChevronRight, Flame, Trash2 } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { PendingButton } from "@/components/tracking-buttons";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import {
  addMonths,
  compareMonths,
  dayKey,
  formatMonthParam,
  monthGrid,
  monthLabel,
  monthOf,
  monthQueryRange,
  parseMonth,
  type DayKey,
} from "@/lib/calendar";
import { getLogs, getStreak, getTimeZone, type LogEntry } from "@/lib/tracking";
import { undoLog } from "@/lib/tracking-actions";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Log" };

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];
const WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function LogPage(props: PageProps<"/log">) {
  return (
    <>
      <PageHeader title="Log" description="Your completed workouts." />
      <Suspense
        fallback={
          <div aria-hidden className="flex flex-col gap-4">
            <div className="h-24 animate-pulse rounded-xl bg-muted" />
            <div className="h-80 animate-pulse rounded-xl bg-muted" />
          </div>
        }
      >
        <Log searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}

/** Formats a day key like "Saturday, December 5". */
function formatDay(key: DayKey) {
  return new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }).format(
    new Date(`${key}T12:00:00Z`),
  );
}

async function Log({ searchParams }: { searchParams: PageProps<"/log">["searchParams"] }) {
  const user = await requireUser("/log");
  const [query, timeZone] = await Promise.all([searchParams, getTimeZone()]);

  const today = dayKey(new Date(), timeZone);
  const thisMonth = monthOf(today);
  const requested = parseMonth(query.month, thisMonth);
  const month = compareMonths(requested, thisMonth) > 0 ? thisMonth : requested;
  const monthParam = formatMonthParam(month);

  const [streak, allLogs] = await Promise.all([getStreak(timeZone), getLogs(user.id, monthQueryRange(month))]);
  const logs = allLogs
    .map((log) => ({ ...log, day: dayKey(log.completed_at, timeZone) }))
    .filter((log) => log.day.startsWith(monthParam));

  const byDay = new Map<DayKey, (LogEntry & { day: DayKey })[]>();
  for (const log of logs) byDay.set(log.day, [...(byDay.get(log.day) ?? []), log]);
  const minutes = logs.reduce((sum, log) => sum + (log.duration_minutes ?? 0), 0);
  const isCurrentMonth = compareMonths(month, thisMonth) === 0;

  return (
    <div className="flex flex-col gap-6">
      <section className="grid grid-cols-3 gap-3">
        <Stat label="Day streak" value={streak} icon={<Flame className="size-4 text-orange-500" aria-hidden />} />
        <Stat label={isCurrentMonth ? "This month" : "Workouts"} value={logs.length} />
        <Stat label="Minutes" value={minutes} />
      </section>

      <section aria-labelledby="calendar-heading" className="rounded-xl border bg-card p-4 shadow-xs">
        <div className="mb-3 flex items-center justify-between">
          <Button asChild variant="ghost" size="icon" aria-label="Previous month">
            <Link href={`/log?month=${formatMonthParam(addMonths(month, -1))}`} scroll={false}>
              <ChevronLeft aria-hidden />
            </Link>
          </Button>
          <h2 id="calendar-heading" className="font-semibold">
            {monthLabel(month)}
          </h2>
          {isCurrentMonth ? (
            <span className="size-10" aria-hidden />
          ) : (
            <Button asChild variant="ghost" size="icon" aria-label="Next month">
              <Link href={`/log?month=${formatMonthParam(addMonths(month, 1))}`} scroll={false}>
                <ChevronRight aria-hidden />
              </Link>
            </Button>
          )}
        </div>
        <table className="w-full table-fixed text-center text-sm">
          <thead>
            <tr>
              {WEEKDAYS.map((d, i) => (
                <th key={i} scope="col" className="pb-2 text-xs font-medium text-muted-foreground">
                  <abbr title={WEEKDAY_NAMES[i]} className="no-underline">
                    {d}
                  </abbr>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {monthGrid(month).map((week, i) => (
              <tr key={i}>
                {week.map((key, j) => {
                  if (!key) return <td key={j} />;
                  const count = byDay.get(key)?.length ?? 0;
                  const isToday = key === today;
                  return (
                    <td key={j} className="p-0.5">
                      <span
                        className={cn(
                          "mx-auto flex size-9 items-center justify-center rounded-full",
                          count > 0 && "bg-primary font-semibold text-primary-foreground",
                          isToday && count === 0 && "ring-2 ring-primary ring-inset",
                          key > today && "text-muted-foreground/50",
                        )}
                      >
                        {Number(key.slice(8))}
                        <span className="sr-only">
                          {count > 0 ? `, ${count} workout${count > 1 ? "s" : ""}` : ""}
                          {isToday ? ", today" : ""}
                        </span>
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section aria-labelledby="history-heading" className="flex flex-col gap-3">
        <h2 id="history-heading" className="text-lg font-semibold">
          History
        </h2>
        {logs.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-10 text-center">
            <CalendarCheck className="size-8 text-muted-foreground" aria-hidden />
            <p className="max-w-xs text-sm text-muted-foreground">
              {isCurrentMonth
                ? "No workouts logged this month yet. Finish a workout and tap Mark complete to log it."
                : "No workouts logged this month."}
            </p>
            {isCurrentMonth ? (
              <Button asChild variant="outline" size="sm">
                <Link href="/workouts">Find a workout</Link>
              </Button>
            ) : null}
          </div>
        ) : (
          [...byDay].map(([day, entries]) => (
            <div key={day}>
              <h3 className="mb-2 text-sm font-medium text-muted-foreground">
                {day === today ? "Today" : formatDay(day)}
              </h3>
              <ul className="overflow-hidden rounded-xl border bg-card shadow-xs">
                {entries.map((log) => (
                  <li key={log.id} className="flex items-center gap-3 border-b px-4 py-3 last:border-b-0">
                    <div className="min-w-0 flex-1">
                      {log.workout_id && log.workouts ? (
                        <Link href={`/workouts/${log.workout_id}`} className="font-medium hover:underline">
                          {log.workouts.title}
                        </Link>
                      ) : (
                        <span className="font-medium">Workout</span>
                      )}
                      <p className="text-xs text-muted-foreground">
                        {new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone }).format(
                          new Date(log.completed_at),
                        )}
                        {log.duration_minutes ? ` · ${log.duration_minutes} min` : ""}
                        {log.program_day_id ? " · Program" : ""}
                      </p>
                    </div>
                    <form action={undoLog}>
                      <input type="hidden" name="logId" value={log.id} />
                      <PendingButton variant="ghost" size="icon" aria-label={`Remove ${log.workouts?.title ?? "workout"} from your log`}>
                        <Trash2 className="text-muted-foreground" aria-hidden />
                      </PendingButton>
                    </form>
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </section>
    </div>
  );
}

function Stat({ label, value, icon }: { label: string; value: number; icon?: React.ReactNode }) {
  return (
    <div className="rounded-xl border bg-card px-3 py-3 shadow-xs">
      <p className="flex items-center gap-1 text-2xl font-semibold">
        {value}
        {icon}
      </p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
