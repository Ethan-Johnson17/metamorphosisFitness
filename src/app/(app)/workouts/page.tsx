import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SlidersHorizontal, Sparkles, X } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { WorkoutCard } from "@/components/workout-card";
import { canAccess } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import { getLibrary, getTags } from "@/lib/catalog";
import {
  DURATIONS,
  FILTER_GROUPS,
  activeFilterCount,
  filterWorkouts,
  filtersFromIntake,
  filtersToQuery,
  parseFilters,
  toggleFilter,
  type FilterKey,
  type LibraryFilters,
} from "@/lib/library";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Workouts" };

export default function WorkoutsPage(props: PageProps<"/workouts">) {
  return (
    <>
      <PageHeader title="Workouts" description="Follow-along videos from your trainers." />
      <Suspense fallback={<LibrarySkeleton />}>
        <Library searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}

function LibrarySkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-3">
      <div className="h-11 animate-pulse rounded-lg bg-muted" />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-24 animate-pulse rounded-xl bg-muted" />
      ))}
    </div>
  );
}

type Option = { key: FilterKey; value: string; label: string };

async function Library({ searchParams }: { searchParams: PageProps<"/workouts">["searchParams"] }) {
  const filters = parseFilters(await searchParams);
  const [workouts, tags, user] = await Promise.all([getLibrary(), getTags(), getCurrentUser()]);

  const options: Record<FilterKey, Option[]> = Object.fromEntries(
    FILTER_GROUPS.map((group) => [
      group.key,
      group.category === null
        ? DURATIONS.map((d) => ({ key: group.key, value: d.value, label: d.label }))
        : tags.filter((t) => t.category === group.category).map((t) => ({ key: group.key, value: t.slug, label: t.label })),
    ]),
  ) as Record<FilterKey, Option[]>;

  const selected = FILTER_GROUPS.flatMap((g) =>
    options[g.key].filter((o) => filters[g.key].includes(o.value)),
  );
  const count = activeFilterCount(filters);
  const results = filterWorkouts(workouts, filters);
  const myFilters = user?.profile.role === "member" ? await intakeFilters(user.id) : null;

  return (
    <div className="flex flex-col gap-4">
      <details className="group rounded-xl border bg-card shadow-xs">
        <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
          <SlidersHorizontal className="size-4 text-muted-foreground" aria-hidden />
          Filters
          {count > 0 ? (
            <span className="rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">{count}</span>
          ) : null}
          <span className="ml-auto text-xs text-muted-foreground group-open:hidden">Show</span>
          <span className="ml-auto hidden text-xs text-muted-foreground group-open:inline">Hide</span>
        </summary>
        <div className="flex flex-col gap-4 border-t px-4 pt-3 pb-4">
          {FILTER_GROUPS.map((group) => (
            <fieldset key={group.key}>
              <legend className="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                {group.label}
              </legend>
              <div className="flex flex-wrap gap-2">
                {options[group.key].map((option) => (
                  <FilterChip key={option.value} filters={filters} option={option} />
                ))}
              </div>
            </fieldset>
          ))}
        </div>
      </details>

      {myFilters && count === 0 ? (
        <Link
          href={`/workouts${filtersToQuery(myFilters)}`}
          scroll={false}
          className="flex items-center gap-2 self-start rounded-full bg-secondary px-3 py-1.5 text-sm font-medium text-primary hover:bg-secondary/80"
        >
          <Sparkles className="size-4" aria-hidden /> Match my goals and equipment
        </Link>
      ) : null}

      {selected.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          {selected.map((option) => (
            <Link
              key={`${option.key}-${option.value}`}
              href={`/workouts${filtersToQuery(toggleFilter(filters, option.key, option.value))}`}
              scroll={false}
              aria-label={`Remove filter: ${option.label}`}
              className="inline-flex items-center gap-1 rounded-full border border-primary bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground"
            >
              {option.label} <X className="size-3" aria-hidden />
            </Link>
          ))}
          <Link href="/workouts" scroll={false} className="text-xs font-medium text-primary underline-offset-4 hover:underline">
            Clear all
          </Link>
        </div>
      ) : null}

      <p className="text-sm text-muted-foreground" aria-live="polite">
        {results.length === 1 ? "1 workout" : `${results.length} workouts`}
      </p>

      {results.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {results.map((workout) => (
            <li key={workout.id}>
              <WorkoutCard
                workout={workout}
                href={`/workouts/${workout.id}`}
                locked={!canAccess(user?.profile, workout.required_tier)}
              />
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-10 text-center">
          <p className="text-sm text-muted-foreground">
            {workouts.length === 0 ? "No workouts have been published yet. Check back soon." : "No workouts match these filters."}
          </p>
          {count > 0 ? (
            <Button asChild variant="outline" size="sm">
              <Link href="/workouts">Clear filters</Link>
            </Button>
          ) : null}
        </div>
      )}
    </div>
  );
}

function FilterChip({ filters, option }: { filters: LibraryFilters; option: Option }) {
  const active = filters[option.key].includes(option.value);
  return (
    <Link
      href={`/workouts${filtersToQuery(toggleFilter(filters, option.key, option.value))}`}
      scroll={false}
      className={cn(
        "rounded-full border px-3 py-1.5 text-sm transition-colors",
        active
          ? "border-primary bg-secondary font-medium text-secondary-foreground"
          : "bg-background text-foreground hover:bg-accent/40",
      )}
    >
      {option.label}
      {active ? <span className="sr-only"> (selected)</span> : null}
    </Link>
  );
}

async function intakeFilters(memberId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("intake_responses")
    .select("goals, equipment")
    .eq("member_id", memberId)
    .maybeSingle();
  return data ? filtersFromIntake(data) : null;
}
