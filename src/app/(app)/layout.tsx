import { Suspense } from "react";

import { BottomNav, BottomNavShell } from "@/components/bottom-nav";
import { TimeZoneSync } from "@/components/time-zone-sync";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <main className="mx-auto w-full max-w-lg flex-1 px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[calc(5rem+env(safe-area-inset-bottom))]">
        {children}
      </main>
      <Suspense fallback={<BottomNavShell />}>
        <BottomNav />
      </Suspense>
      <TimeZoneSync />
    </>
  );
}
