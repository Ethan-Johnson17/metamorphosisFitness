import type { Metadata } from "next";
import { CalendarCheck } from "lucide-react";

import { ComingSoon } from "@/components/coming-soon";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Log" };

export default function Page() {
  return (
    <>
      <PageHeader title="Log" description="Your completed workouts." />
      <ComingSoon icon={CalendarCheck}>Logged workouts, streaks and a calendar view are coming soon.</ComingSoon>
    </>
  );
}
