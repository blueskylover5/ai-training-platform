"use client";

import { useActionState, useState } from "react";
import type { AdminAccountResult } from "@/accounts/admin";
import { createExpertLoginAction } from "./actions";

const field =
  "block w-full rounded-xl border border-line-strong bg-surface px-4 py-2.5 text-base text-ink placeholder:text-ink-3 focus:border-brand focus:ring-4 focus:ring-brand/15 focus:outline-none";

export interface ExpertChoice {
  slug: string;
  title: string;
  /** Already has a login: shown, but can't be picked again. */
  taken: boolean;
}

/**
 * ACC-08: the owner creates an expert's login (email and password). The expert then logs in on
 * the log-in page and answers that expert's chats; no sign-up or linking needed.
 */
export function CreateExpertLogin({ experts, passwordMinChars }: { experts: ExpertChoice[]; passwordMinChars: number }) {
  const [result, action, pending] = useActionState<AdminAccountResult | null, FormData>(createExpertLoginAction, null);
  // A new key after each success empties the form for the next expert.
  const [round, setRound] = useState(0);
  const [seen, setSeen] = useState(result);
  if (seen !== result) {
    setSeen(result);
    if (result?.ok) setRound((n) => n + 1);
  }
  const free = experts.filter((e) => !e.taken).length;

  return (
    <section aria-labelledby="new-login-heading" className="mt-10 rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <h2 id="new-login-heading" className="text-xl font-semibold text-ink">
        Create an expert login
      </h2>
      <p className="mt-2 text-base leading-7 text-ink-2">
        Pick an expert and choose the email and password they log in with at <span className="font-medium text-ink">/login</span>.
        They then see that expert&apos;s chats on their Messages page and reply there. {free} of {experts.length} experts have no
        login yet.
      </p>

      {result && (
        <div
          role={result.ok ? "status" : "alert"}
          className={`mt-4 rounded-xl border px-4 py-3 text-base leading-7 text-ink ${
            result.ok ? "border-good/40 bg-good-wash" : "border-error/40 bg-error-wash"
          }`}
        >
          <p>{result.ok ? result.message : result.error}</p>
          {result.ok && result.password && (
            <p className="mt-2">
              <code className="rounded-lg bg-surface px-2 py-1 font-mono text-lg text-ink select-all">{result.password}</code>
            </p>
          )}
        </div>
      )}

      <form key={round} action={action} className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1.2fr)_minmax(0,1fr)_auto] lg:items-end">
        <div>
          <label htmlFor="new-login-expert" className="mb-1.5 block text-sm font-medium text-ink">
            Expert
          </label>
          <select id="new-login-expert" name="expertSlug" required defaultValue="" className={field}>
            <option value="" disabled>
              Choose an expert…
            </option>
            {experts.map((e) => (
              <option key={e.slug} value={e.slug} disabled={e.taken}>
                {e.title}
                {e.taken ? " (has a login)" : ""}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="new-login-email" className="mb-1.5 block text-sm font-medium text-ink">
            Email
          </label>
          <input id="new-login-email" name="email" type="email" required autoComplete="off" className={field} />
        </div>
        <div>
          <label htmlFor="new-login-password" className="mb-1.5 block text-sm font-medium text-ink">
            Password <span className="font-normal text-ink-3">(optional)</span>
          </label>
          <input
            id="new-login-password"
            name="password"
            type="text"
            autoComplete="new-password"
            minLength={passwordMinChars}
            placeholder="Empty: make one up"
            aria-describedby="new-login-password-hint"
            className={field}
          />
        </div>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-11 items-center justify-center rounded-lg bg-brand px-5 text-base font-semibold text-white hover:bg-brand-strong disabled:opacity-60"
        >
          {pending ? "Creating…" : "Create login"}
        </button>
        <p id="new-login-password-hint" className="text-sm leading-6 text-ink-3 lg:col-span-4">
          At least {passwordMinChars} characters, or leave it empty and a password is made up and shown once.
        </p>
      </form>
    </section>
  );
}
