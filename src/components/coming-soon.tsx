import type { LucideIcon } from "lucide-react";

/** Placeholder for screens that later build steps fill in. */
export function ComingSoon({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed px-6 py-12 text-center">
      <Icon className="size-8 text-muted-foreground" aria-hidden />
      <p className="mt-3 max-w-xs text-sm text-muted-foreground">{children}</p>
    </div>
  );
}
