import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 py-12">
      <Link href="/" className="text-sm font-medium uppercase tracking-widest text-primary">
        Metamorphosis Fitness
      </Link>
      <h1 className="mt-6 text-2xl font-semibold tracking-tight">Sign in or create an account</h1>
      <p className="mt-2 mb-8 text-sm text-muted-foreground">
        New here? Signing in creates your account, then we&apos;ll ask a few questions to match you with a trainer.
      </p>
      {/* The form reads the URL's ?next= and ?error=, which is request-time data. */}
      <Suspense>
        <LoginForm />
      </Suspense>
    </main>
  );
}
