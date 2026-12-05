import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronRight, ClipboardList, LogOut, Users } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { TrainerAvatar } from "@/components/trainer-avatar";
import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/actions";
import { requireUser } from "@/lib/auth";
import { getTrainer } from "@/lib/trainers";

export const metadata: Metadata = { title: "Profile" };

const TIER_LABELS = { free: "Free", programs: "Programs", coaching: "Coaching" } as const;

export default function ProfilePage() {
  return (
    <>
      <PageHeader title="Profile" />
      <Suspense fallback={<div aria-hidden className="h-64 animate-pulse rounded-xl bg-muted" />}>
        <Profile />
      </Suspense>
    </>
  );
}

async function Profile() {
  const user = await requireUser("/profile");
  const { profile } = user;
  const trainer = await getTrainer(profile.assigned_trainer_id);
  const isMember = profile.role === "member";

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-xl border bg-card p-5 shadow-xs">
        <p className="text-lg font-semibold">{profile.full_name || "No name yet"}</p>
        {user.email ? <p className="text-sm text-muted-foreground">{user.email}</p> : null}
        <p className="mt-3 inline-flex rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-primary">
          {isMember ? `${TIER_LABELS[profile.tier]} plan` : profile.role === "admin" ? "Admin" : "Trainer"}
        </p>
      </section>

      {isMember ? (
        <section className="overflow-hidden rounded-xl border bg-card shadow-xs">
          {trainer ? (
            <div className="flex items-center gap-4 border-b p-4">
              <TrainerAvatar name={trainer.display_name} photoUrl={trainer.photo_url} className="size-10" />
              <div>
                <p className="text-xs text-muted-foreground">Your trainer</p>
                <p className="font-medium">{trainer.display_name}</p>
              </div>
            </div>
          ) : null}
          <ProfileLink href="/intake/match" icon={Users}>
            {trainer ? "Change trainer" : "Choose a trainer"}
          </ProfileLink>
          <ProfileLink href="/intake" icon={ClipboardList}>
            Update your goals and answers
          </ProfileLink>
        </section>
      ) : null}

      <form action={signOut}>
        <Button type="submit" variant="outline" size="lg" className="w-full">
          <LogOut aria-hidden /> Sign out
        </Button>
      </form>
    </div>
  );
}

function ProfileLink({
  href,
  icon: Icon,
  children,
}: {
  href: string;
  icon: typeof Users;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 border-b px-4 py-3.5 text-sm font-medium last:border-b-0 hover:bg-accent/40"
    >
      <Icon className="size-5 text-muted-foreground" aria-hidden />
      <span className="flex-1">{children}</span>
      <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
    </Link>
  );
}
