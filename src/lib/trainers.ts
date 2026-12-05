import "server-only";

import { createClient } from "@/lib/supabase/server";

/** Public details for one trainer, or null. */
export async function getTrainer(trainerId: string | null) {
  if (!trainerId) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("trainer_profiles")
    .select("profile_id, display_name, photo_url, bio")
    .eq("profile_id", trainerId)
    .maybeSingle();
  return data;
}
