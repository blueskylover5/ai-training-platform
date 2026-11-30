"use client";

import Link from "next/link";
import { useActionState, useEffect, useState, type ReactNode } from "react";
import type { AccountField, AccountFormState } from "@/accounts/credentials";
import { logInAction, signUpAction } from "../_actions/account";

const initial: AccountFormState = { status: "idle" };

export const inputClass =
  "block w-full rounded-xl border border-line-strong bg-surface px-4 py-3 text-base text-ink placeholder:text-ink-3 focus:border-series focus:outline-none focus:ring-4 focus:ring-series/15 aria-[invalid=true]:border-error";

/** The settings the form needs, passed in so server-only configuration never reaches the browser. */
export interface AccountFormSettings {
  nameMaxChars: number;
  emailMaxChars: number;
  passwordMinChars: number;
  passwordMaxChars: number;
  honeypotField: string;
}

/** Sign-up and log-in (ACC-01, ACC-02). Works without JavaScript too; the Server Action checks everything again. */
export function AccountForm({ mode, next, settings }: { mode: "signup" | "login"; next: string; settings: AccountFormSettings }) {
  const [state, formAction, pending] = useActionState(mode === "signup" ? signUpAction : logInAction, initial);
  const values = state.status === "idle" ? null : state.values;
  const errors = state.status === "invalid" ? state.errors : {};
  const [showPassword, setShowPassword] = useState(false);

  // A new key on the notice makes screen readers announce it again, even when the answer repeats.
  const [attempt, setAttempt] = useState(0);
  const [seen, setSeen] = useState(state);
  if (seen !== state) {
    setSeen(state);
    setAttempt((n) => n + 1);
  }

  // Signed in: load the page the person came from afresh, so it sees the new session cookie.
  useEffect(() => {
    if (state.status === "done") window.location.assign(state.next);
  }, [state]);

  const other = mode === "signup" ? "/login" : "/signup";
  const otherHref = next === "/experts" ? other : `${other}?next=${encodeURIComponent(next)}`;
  const describedBy = (field: AccountField, extra?: string) =>
    [errors[field] ? `account-${field}-error` : null, extra].filter(Boolean).join(" ") || undefined;

  return (
    <form action={formAction} className="relative flex flex-col gap-5">
      <input type="hidden" name="next" value={next} />
      <Notice key={attempt} state={state} mode={mode} otherHref={otherHref} />

      {mode === "signup" && (
        <Field id="account-name" label="Your name" hint="Experts see this name when you message them." error={errors.name}>
          <input
            id="account-name"
            name="name"
            type="text"
            required
            autoComplete="name"
            maxLength={settings.nameMaxChars}
            defaultValue={values?.name}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={describedBy("name", "account-name-hint")}
            className={inputClass}
          />
        </Field>
      )}

      <Field id="account-email" label="Email" error={errors.email}>
        <input
          id="account-email"
          name="email"
          type="email"
          required
          autoComplete={mode === "signup" ? "email" : "username"}
          inputMode="email"
          maxLength={settings.emailMaxChars}
          defaultValue={values?.email}
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={describedBy("email")}
          className={inputClass}
        />
      </Field>

      <Field
        id="account-password"
        label="Password"
        hint={mode === "signup" ? `At least ${settings.passwordMinChars} characters.` : undefined}
        error={errors.password}
      >
        <div className="relative">
          <input
            id="account-password"
            name="password"
            type={showPassword ? "text" : "password"}
            required
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            minLength={mode === "signup" ? settings.passwordMinChars : undefined}
            maxLength={settings.passwordMaxChars}
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={describedBy("password", mode === "signup" ? "account-password-hint" : undefined)}
            className={`${inputClass} pr-20`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((s) => !s)}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-2 my-auto h-9 rounded-lg px-3 text-sm font-medium text-ink-2 hover:bg-tint hover:text-ink"
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
      </Field>

      {mode === "signup" && (
        // Left empty by people, who never see it; bots tend to fill it in.
        <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
          <label htmlFor="account-hp">Leave this field empty</label>
          <input id="account-hp" name={settings.honeypotField} type="text" tabIndex={-1} autoComplete="off" />
        </div>
      )}

      <button
        type="submit"
        disabled={pending || state.status === "done"}
        className="mt-1 inline-flex h-13 items-center justify-center rounded-full bg-brand px-8 text-lg font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-wait disabled:opacity-60"
      >
        {mode === "signup" ? (pending ? "Creating your account…" : "Create account") : pending ? "Logging in…" : "Log in"}
      </button>

      <p className="text-center text-base text-ink-2">
        {mode === "signup" ? "Already have an account? " : "New here? "}
        <Link href={otherHref} className="font-semibold">
          {mode === "signup" ? "Log in" : "Create an account"}
        </Link>
      </p>
      {mode === "login" && (
        <p className="text-center text-sm leading-6 text-ink-3">
          Forgot your password? <Link href="/contact">Contact us</Link> and we&apos;ll help you get back in.
        </p>
      )}
    </form>
  );
}

function Notice({ state, mode, otherHref }: { state: AccountFormState; mode: "signup" | "login"; otherHref: string }) {
  const box = "rounded-xl border px-5 py-4 text-base leading-7 text-ink";
  switch (state.status) {
    case "idle":
      return null;
    case "done":
      return (
        <p role="status" className={`${box} border-good/40 bg-good-wash`}>
          You&apos;re logged in. Taking you back… <Link href={state.next}>Continue</Link>
        </p>
      );
    case "invalid":
      return (
        <p role="alert" className={`${box} border-error/40 bg-error-wash`}>
          Please check the {Object.keys(state.errors).length === 1 ? "field" : "fields"} marked below.
        </p>
      );
    case "taken":
      return (
        <p role="alert" className={`${box} border-warning/60 bg-warning-wash`}>
          There&apos;s already an account with this email. <Link href={otherHref}>Log in</Link> instead?
        </p>
      );
    case "wrong":
      return (
        <p role="alert" className={`${box} border-error/40 bg-error-wash`}>
          That email and password don&apos;t match an account. Please check them and try again.
        </p>
      );
    case "limited":
      return (
        <p role="alert" className={`${box} border-warning/60 bg-warning-wash`}>
          {mode === "signup"
            ? "Too many accounts have been created from your connection recently. Please try again later."
            : "Too many tries. Please wait 15 minutes and try again."}
        </p>
      );
    case "error":
      return (
        <p role="alert" className={`${box} border-error/40 bg-error-wash`}>
          Sorry, something went wrong on our side. Please try again in a few minutes.
        </p>
      );
  }
}

function Field({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-base font-medium text-ink">
        {label}
      </label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="mt-2 text-sm leading-6 text-ink-3">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-2 text-base leading-6 text-error">
          {error}
        </p>
      )}
    </div>
  );
}
