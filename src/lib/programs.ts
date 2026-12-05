export type ProgramDay = {
  id: string;
  week_number: number;
  day_number: number;
  title: string;
  is_rest_day: boolean;
  workouts: { id: string }[];
};

export type ProgramLog = { program_day_id: string | null; workout_id: string | null; completed_at: string };

export type ProgramProgress<D extends ProgramDay = ProgramDay> = {
  /** Days with every workout logged since the member enrolled. */
  doneDayIds: Set<string>;
  /** Workouts logged per day, as `${dayId}:${workoutId}`. */
  doneWorkouts: Set<string>;
  /** The first training day not yet done, or null when the program is finished. */
  next: D | null;
  done: number;
  total: number;
};

/** Days in program order: week, then day of the week. */
export function sortDays<D extends ProgramDay>(days: readonly D[]): D[] {
  return [...days].sort((a, b) => a.week_number - b.week_number || a.day_number - b.day_number);
}

/** Rest days and days with no workouts are skipped: there is nothing to log. */
export function isTrainingDay(day: ProgramDay) {
  return !day.is_rest_day && day.workouts.length > 0;
}

/**
 * Progress through a program. Members go at their own pace: the next day is
 * the first training day they haven't finished, whatever the date. Only logs
 * from `since` (when they enrolled) count, so restarting starts fresh.
 */
export function programProgress<D extends ProgramDay>(
  days: readonly D[],
  logs: readonly ProgramLog[],
  since: string,
): ProgramProgress<D> {
  const start = new Date(since).getTime();
  const doneWorkouts = new Set<string>();
  for (const log of logs) {
    if (!log.program_day_id || !log.workout_id) continue;
    if (new Date(log.completed_at).getTime() < start) continue;
    doneWorkouts.add(`${log.program_day_id}:${log.workout_id}`);
  }

  const training = sortDays(days).filter(isTrainingDay);
  const doneDayIds = new Set(
    training.filter((d) => d.workouts.every((w) => doneWorkouts.has(`${d.id}:${w.id}`))).map((d) => d.id),
  );

  return {
    doneDayIds,
    doneWorkouts,
    next: training.find((d) => !doneDayIds.has(d.id)) ?? null,
    done: doneDayIds.size,
    total: training.length,
  };
}

/** Groups days by week, in order. */
export function daysByWeek<D extends ProgramDay>(days: readonly D[]): { week: number; days: D[] }[] {
  const weeks = new Map<number, D[]>();
  for (const day of sortDays(days)) {
    weeks.set(day.week_number, [...(weeks.get(day.week_number) ?? []), day]);
  }
  return [...weeks].map(([week, days]) => ({ week, days }));
}

type Recommendable = { trainer_id: string; difficulty: string; accessible: boolean };

/**
 * The program to suggest to a member who isn't following one: prefer
 * programs on their plan, then their trainer's, then their experience level.
 * Ties keep catalog order (newest first).
 */
export function recommendProgram<P extends Recommendable>(
  programs: readonly P[],
  member: { trainerId: string | null; experience: string | null },
): P | null {
  const score = (p: P) =>
    (p.accessible ? 4 : 0) + (p.trainer_id === member.trainerId ? 2 : 0) + (p.difficulty === member.experience ? 1 : 0);
  let best: P | null = null;
  for (const program of programs) {
    if (!best || score(program) > score(best)) best = program;
  }
  return best;
}
