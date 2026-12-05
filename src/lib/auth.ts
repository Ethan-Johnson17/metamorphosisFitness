import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";

import { safeNextPath } from "@/lib/redirects";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";

export type Profile = Tables<"profiles">;

/**
 * The signed-in user and their profile, or null. Cached for the request, so
 * several components can call it. Reads cookies: render callers behind
 * <Suspense>.
 */
export const getCurrentUser = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", claims.sub).single();
  if (!profile) return null;

  return { id: claims.sub, email: claims.email as string | undefined, profile };
});

/** Like getCurrentUser, but sends signed-out visitors to the login page. */
export async function requireUser(next = "/today") {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

/** Members must finish the intake before using the app; staff skip it. */
export function needsOnboarding(profile: Profile) {
  return profile.role === "member" && !profile.onboarded_at;
}

/** Where to send someone right after they sign in. */
export async function destinationAfterSignIn(next: unknown) {
  const user = await getCurrentUser();
  if (user && needsOnboarding(user.profile)) return "/intake";
  return safeNextPath(next);
}
