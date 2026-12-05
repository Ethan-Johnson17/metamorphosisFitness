import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * A checkbox or radio styled as a tappable card or chip. The native input
 * stays in the DOM (visually hidden) so forms, keyboards and screen readers
 * work as usual.
 */
function Choice({
  className,
  label,
  description,
  type = "checkbox",
  ...props
}: Omit<React.ComponentProps<"input">, "type"> & {
  type?: "checkbox" | "radio";
  label: React.ReactNode;
  description?: React.ReactNode;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-center gap-3 rounded-lg border bg-card px-4 py-3 text-sm shadow-xs transition-colors",
        "hover:bg-accent/40 has-[:checked]:border-primary has-[:checked]:bg-secondary has-[:checked]:text-secondary-foreground",
        "has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50",
        className,
      )}
    >
      <input type={type} className="peer sr-only" {...props} />
      <span
        aria-hidden
        className={cn(
          "flex size-5 shrink-0 items-center justify-center border border-input bg-background transition-colors",
          "peer-checked:border-primary peer-checked:bg-primary",
          "after:size-2 after:bg-primary-foreground after:opacity-0 peer-checked:after:opacity-100",
          type === "radio" ? "rounded-full after:rounded-full" : "rounded-md after:rounded-[2px]",
        )}
      />
      <span className="flex flex-col">
        <span className="font-medium">{label}</span>
        {description ? <span className="text-muted-foreground">{description}</span> : null}
      </span>
    </label>
  );
}

export { Choice };
