import type { Metadata } from "next";
import { Suspense } from "react";

import { ThemeSwitch } from "../theme-switch";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in · HomeFixr Admin" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <div className="mx-auto w-full max-w-sm space-y-6 pt-[12vh]">
      <div className="flex items-center justify-between">
        <p className="font-semibold tracking-tight">
          HomeFixr <span className="font-normal text-ink-subtle">Admin</span>
        </p>
        <ThemeSwitch />
      </div>
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Sign in</h1>
        <p className="text-sm text-ink-muted">For HomeFixr staff. We’ll send a one-time code to your phone.</p>
      </div>
      <div className="card p-6">
        <Suspense fallback={<LoginForm />}>
          <LoginFormWithNext searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function LoginFormWithNext({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const { next } = await searchParams;
  return <LoginForm next={typeof next === "string" ? next : undefined} />;
}
