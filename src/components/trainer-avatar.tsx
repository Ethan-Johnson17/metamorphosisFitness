import { cn } from "@/lib/utils";

export function TrainerAvatar({
  name,
  photoUrl,
  className,
}: {
  name: string;
  photoUrl?: string | null;
  className?: string;
}) {
  if (photoUrl) {
    // eslint-disable-next-line @next/next/no-img-element -- storage URLs; next/image config comes with uploads
    return <img src={photoUrl} alt="" className={cn("size-12 rounded-full object-cover", className)} />;
  }
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-12 items-center justify-center rounded-full bg-secondary font-semibold text-primary",
        className,
      )}
    >
      {name.charAt(0)}
    </span>
  );
}
