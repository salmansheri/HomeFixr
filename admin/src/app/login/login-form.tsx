"use client";

import { useActionState, useEffect, useState } from "react";

import { type LoginState, loginAction } from "./actions";

const input =
  "w-full rounded-lg border border-line-strong bg-surface px-3 py-2.5 text-base outline-none focus:border-accent focus:ring-2 focus:ring-accent/15 aria-invalid:border-danger";
const primary =
  "w-full rounded-lg bg-accent px-4 py-2.5 font-medium text-accent-ink hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50";
const link = "text-sm font-medium text-ink-muted underline underline-offset-4 hover:text-ink disabled:opacity-50 disabled:no-underline";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, { step: "phone" });

  return (
    <>
    {/* Secondary actions submit this separate form, so pressing Enter in the main form always means its primary button. */}
    <form id="login-secondary" action={action} hidden />
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      {state.step === "phone" ? (
        <>
          <div className="space-y-1.5">
            <label htmlFor="phone" className="block text-sm font-medium">
              Admin mobile number
            </label>
            <div className="flex items-center gap-2">
              <span className="text-ink-subtle">+91</span>
              <input
                id="phone"
                name="phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                maxLength={10}
                defaultValue={state.phone}
                aria-invalid={!!state.error}
                aria-describedby={state.error ? "login-error" : undefined}
                className={input}
                autoFocus
                required
              />
            </div>
          </div>
          <ErrorText text={state.error} />
          <button name="intent" value="send" disabled={pending} className={primary}>
            {pending ? "Sending…" : "Send code"}
          </button>
        </>
      ) : (
        <>
          <p className="text-sm text-ink-muted">
            Code sent to{" "}
            <span className="font-medium text-ink">
              +91 {state.phone.slice(0, 5)} {state.phone.slice(5)}
            </span>
            .{" "}
            <button form="login-secondary" name="intent" value="change" className={link}>
              Change
            </button>
          </p>
          <div className="space-y-1.5">
            <label htmlFor="code" className="block text-sm font-medium">
              6-digit code
            </label>
            <input
              id="code"
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              aria-invalid={!!state.error}
              aria-describedby={state.error ? "login-error" : undefined}
              className={`${input} tracking-[0.3em]`}
              autoFocus
              required
            />
            {process.env.NODE_ENV !== "production" ? (
              <p className="text-xs text-ink-subtle">Development: no SMS is sent. The code is 123456 unless changed.</p>
            ) : null}
          </div>
          <ErrorText text={state.error} />
          <button name="intent" value="verify" disabled={pending} className={primary}>
            {pending ? "Checking…" : "Sign in"}
          </button>
          <Resend key={`${state.phone}-${state.resendInSeconds}`} seconds={state.resendInSeconds} disabled={pending} />
        </>
      )}
    </form>
    </>
  );
}

function Resend({ seconds, disabled }: { seconds: number; disabled: boolean }) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  return left > 0 ? (
    <p className="text-sm text-ink-subtle">You can ask for a new code in {left}s.</p>
  ) : (
    <button form="login-secondary" name="intent" value="resend" disabled={disabled} className={link}>
      Send a new code
    </button>
  );
}

function ErrorText({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <p id="login-error" role="alert" className="text-sm text-danger">
      {text}
    </p>
  );
}
