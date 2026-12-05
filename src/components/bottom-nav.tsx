"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarCheck, Dumbbell, Home, Layers, MessageCircle } from "lucide-react";

import { cn } from "@/lib/utils";

const items = [
  { href: "/today", label: "Today", icon: Home },
  { href: "/workouts", label: "Workouts", icon: Dumbbell },
  { href: "/programs", label: "Programs", icon: Layers },
  { href: "/log", label: "Log", icon: CalendarCheck },
  { href: "/messages", label: "Coach", icon: MessageCircle },
] as const;

/**
 * The tab bar. It reads the URL to highlight the current tab, so render it
 * inside <Suspense> with <BottomNavShell /> as the fallback: on dynamic routes
 * the URL is only known at request time.
 */
export function BottomNav() {
  return <BottomNavShell pathname={usePathname()} />;
}

/** The tab bar with no tab highlighted until the URL is known. */
export function BottomNavShell({ pathname = null }: { pathname?: string | null }) {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur supports-[backdrop-filter]:bg-background/80"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {items.map(({ href, label, icon: Icon }) => {
          const active = pathname !== null && (pathname === href || pathname.startsWith(`${href}/`));
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium transition-colors",
                  active ? "text-primary" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="size-5" aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
