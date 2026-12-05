import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";

import { ComingSoon } from "@/components/coming-soon";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Coach" };

export default function Page() {
  return (
    <>
      <PageHeader title="Coach" description="Chat with your trainer." />
      <ComingSoon icon={MessageCircle}>In-app messaging with your trainer is coming soon.</ComingSoon>
    </>
  );
}
