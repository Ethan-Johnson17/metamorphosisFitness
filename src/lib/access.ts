import type { Database } from "@/lib/supabase/database.types";

export type AccessTier = Database["public"]["Enums"]["access_tier"];
type Role = Database["public"]["Enums"]["user_role"];

const TIER_RANK: Record<AccessTier, number> = { free: 0, programs: 1, coaching: 2 };

export const TIER_LABELS: Record<AccessTier, string> = {
  free: "Free",
  programs: "Programs",
  coaching: "Coaching",
};

/**
 * Whether someone can open content that needs `required`. Mirrors the
 * database's has_tier(): signed-out visitors get free content only, and
 * trainers and admins get everything.
 */
export function canAccess(viewer: { role: Role; tier: AccessTier } | null | undefined, required: AccessTier) {
  if (required === "free") return true;
  if (!viewer) return false;
  if (viewer.role === "trainer" || viewer.role === "admin") return true;
  return TIER_RANK[viewer.tier] >= TIER_RANK[required];
}
