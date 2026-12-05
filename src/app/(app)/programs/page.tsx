import type { Metadata } from "next";
import { Layers } from "lucide-react";

import { ComingSoon } from "@/components/coming-soon";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Programs" };

export default function Page() {
  return (
    <>
      <PageHeader title="Programs" description="Structured multi-week plans." />
      <ComingSoon icon={Layers}>Multi-week programs, starting with split days like Chest &amp; Arms and Back &amp; Glutes, are coming soon.</ComingSoon>
    </>
  );
}
