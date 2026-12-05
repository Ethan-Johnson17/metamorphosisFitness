import type { Metadata } from "next";
import { Dumbbell } from "lucide-react";

import { ComingSoon } from "@/components/coming-soon";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Workouts" };

export default function Page() {
  return (
    <>
      <PageHeader title="Workouts" description="Follow-along videos from your trainers." />
      <ComingSoon icon={Dumbbell}>The video library, filterable by goal, duration, equipment and body area, is coming in a later build step.</ComingSoon>
    </>
  );
}
