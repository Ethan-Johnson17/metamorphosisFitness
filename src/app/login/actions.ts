"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { destinationAfterSignIn } from "@/lib/auth";
import { safeNextPath } from "@/lib/redirects";
import { createClient } from "@/lib/supabase/server";

export type EmailSignInState =
  | { step: "email"; error?: string; email?: string }
  | { step: "code"; email: string; error?: string };

const emailSchema = z.email("Enter a valid email address.");
const codeSchema = z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code from your email.");

/**
 * Email sign-in in two steps, driven by one form state:
 *   1. "email": send a 6-digit code (new addresses get an account).
 *   2. "code":  check the code and sign in.
 */
export async function emailSignIn(prev: EmailSignInState, form: FormData): Promise<EmailSignInState> {
  const intent = form.get("intent");
  if (intent === "change-email") return { step: "email", email: prev.email };
  if (intent === "resend") return sendCode(prev.email ?? "");
  if (prev.step === "email") return sendCode(String(form.get("email") ?? ""));

  const parsed = codeSchema.safeParse(String(form.get("code") ?? ""));
  if (!parsed.success) return { step: "code", email: prev.email, error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ email: prev.email, token: parsed.data, type: "email" });
  if (error) {
    return {
      step: "code",
      email: prev.email,
      error: "That code is wrong or has expired. Check it, or send a new one.",
    };
  }

  redirect(await destinationAfterSignIn(form.get("next")));
}

async function sendCode(rawEmail: string): Promise<EmailSignInState> {
  const parsed = emailSchema.safeParse(rawEmail.trim().toLowerCase());
  if (!parsed.success) return { step: "email", email: rawEmail, error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data,
    options: { shouldCreateUser: true },
  });
  if (error) {
    return {
      step: "email",
      email: parsed.data,
      error:
        error.status === 429
          ? "Too many attempts. Wait a minute, then try again."
          : "We couldn't send a code. Check the address and try again.",
    };
  }

  return { step: "code", email: parsed.data };
}

const providerSchema = z.enum(["google", "apple"]);

/** Google or Apple: hand off to the provider, which returns to /auth/callback. */
export async function signInWithProvider(form: FormData) {
  const provider = providerSchema.parse(form.get("provider"));
  const next = safeNextPath(form.get("next"));

  const origin = (await headers()).get("origin") ?? process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const callback = new URL("/auth/callback", origin);
  callback.searchParams.set("next", next);

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: callback.toString() },
  });
  if (error || !data.url) redirect(`/login?error=provider&next=${encodeURIComponent(next)}`);

  redirect(data.url);
}
