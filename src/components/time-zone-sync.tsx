"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

const COOKIE = "tz"; // Matches TIME_ZONE_COOKIE in lib/tracking.

/**
 * Saves the browser's time zone in a cookie so the server can work out
 * "today" and streaks on the member's clock. Re-renders once if it changed.
 */
export function TimeZoneSync() {
  const router = useRouter();

  useEffect(() => {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!zone) return;
    const current = document.cookie
      .split("; ")
      .find((c) => c.startsWith(`${COOKIE}=`))
      ?.slice(COOKIE.length + 1);
    if (current && decodeURIComponent(current) === zone) return;

    document.cookie = `${COOKIE}=${encodeURIComponent(zone)}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  }, [router]);

  return null;
}
