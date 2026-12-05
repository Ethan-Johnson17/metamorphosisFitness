import type { Metadata } from "next";
import { Home } from "lucide-react";

import { ComingSoon } from "@/components/coming-soon";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Today" };

export default function Page() {
  return (
    <>
      <PageHeader title="Today" description="Your plan for today." />
      <ComingSoon icon={Home}>Your next workout, streak and program progress will show here once you finish the intake.</ComingSoon>
    </>
  );
}
