import { NextResponse, type NextRequest } from "next/server";

import { destinationAfterSignIn } from "@/lib/auth";
import { safeNextPath } from "@/lib/redirects";
import { createClient } from "@/lib/supabase/server";

/** Google and Apple sign-in land here with a one-time code to exchange. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(new URL(await destinationAfterSignIn(next), origin));
    }
  }

  const login = new URL("/login", origin);
  login.searchParams.set("error", "provider");
  login.searchParams.set("next", next);
  return NextResponse.redirect(login);
}
