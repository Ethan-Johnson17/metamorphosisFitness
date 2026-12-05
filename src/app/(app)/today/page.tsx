import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ChevronRight, Dumbbell, UserRound } from "lucide-react";

import { ComingSoon } from "@/components/coming-soon";
import { TrainerAvatar } from "@/components/trainer-avatar";
import { needsOnboarding, requireUser } from "@/lib/auth";
import { getTrainer } from "@/lib/trainers";

export const metadata: Metadata = { title: "Today" };

export default function TodayPage() {
  return (
    <Suspense fallback={<div aria-hidden className="h-40 animate-pulse rounded-xl bg-muted" />}>
      <Today />
    </Suspense>
  );
}

async function Today() {
  const user = await requireUser("/today");
  if (needsOnboarding(user.profile)) redirect("/intake");

  const trainer = await getTrainer(user.profile.assigned_trainer_id);
  const firstName = user.profile.full_name?.split(" ")[0];

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Welcome back</p>
          <h1 className="text-2xl font-semibold tracking-tight">{firstName ? `Hi, ${firstName}` : "Hi there"}</h1>
        </div>
        <Link
          href="/profile"
          aria-label="Your profile"
          className="flex size-10 items-center justify-center rounded-full bg-secondary text-primary"
        >
          <UserRound className="size-5" aria-hidden />
        </Link>
      </header>

      {trainer ? (
        <Link
          href="/messages"
          className="flex items-center gap-4 rounded-xl border bg-card p-4 shadow-xs transition-colors hover:bg-accent/40"
        >
          <TrainerAvatar name={trainer.display_name} photoUrl={trainer.photo_url} />
          <div className="flex-1">
            <p className="text-xs text-muted-foreground">Your trainer</p>
            <p className="font-medium">{trainer.display_name}</p>
          </div>
          <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
        </Link>
      ) : null}

      <ComingSoon icon={Dumbbell}>
        Your next workout, streak and program progress will show here once programs are built.
      </ComingSoon>
    </div>
  );
}
