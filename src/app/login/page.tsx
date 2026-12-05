import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Sign in" };

// Placeholder: email, Google and Apple sign-in arrive in build step 3.
export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 py-12">
      <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Sign-in with email, Google or Apple is coming in the next build step.
      </p>
      <Link href="/" className="mt-6 text-sm font-medium text-primary underline-offset-4 hover:underline">
        Back to home
      </Link>
    </main>
  );
}
