"use client";

import { useActionState } from "react";
import type { AdminAccountResult } from "@/accounts/admin";
import { linkExpertAction, resetPasswordAction, unlinkExpertAction } from "./actions";

const smallButton =
  "inline-flex h-9 items-center rounded-full border border-line-strong bg-surface px-4 text-sm font-medium text-ink hover:border-ink disabled:opacity-50";

function Result({ result }: { result: AdminAccountResult | null }) {
  if (!result) return null;
  if (!result.ok) {
    return (
      <p role="alert" className="mt-2 text-sm leading-6 text-error">
        {result.error}
      </p>
    );
  }
  return (
    <div role="status" className="mt-2 text-sm leading-6 text-ink-2">
      <p>{result.message}</p>
      {result.password && (
        <p className="mt-1">
          <code className="rounded-lg bg-tint px-2 py-1 font-mono text-base text-ink select-all">{result.password}</code>
        </p>
      )}
    </div>
  );
}

/** One account's admin actions (ACC-06, CHT-04). */
export function AccountActions({ userId, linkedTo }: { userId: number; linkedTo: string | null }) {
  const [reset, resetAction, resetting] = useActionState(resetPasswordAction, null);
  const [linked, linkAction, linking] = useActionState(linkExpertAction, null);
  const [unlinked, unlinkAction, unlinking] = useActionState(unlinkExpertAction, null);

  return (
    <div className="flex flex-col gap-3">
      <form
        action={resetAction}
        onSubmit={(event) => {
          if (!window.confirm("Set a new temporary password for this account? Their current password stops working.")) event.preventDefault();
        }}
      >
        <input type="hidden" name="userId" value={userId} />
        <button type="submit" disabled={resetting} className={smallButton}>
          {resetting ? "Setting…" : "Set temporary password"}
        </button>
        <Result result={reset} />
      </form>

      {linkedTo ? (
        <form action={unlinkAction}>
          <input type="hidden" name="userId" value={userId} />
          <button type="submit" disabled={unlinking} className={smallButton}>
            {unlinking ? "Unlinking…" : "Unlink expert profile"}
          </button>
          <Result result={unlinked} />
        </form>
      ) : (
        <form action={linkAction}>
          <input type="hidden" name="userId" value={userId} />
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor={`expert-${userId}`} className="sr-only">
              Expert profile
            </label>
            <input
              id={`expert-${userId}`}
              name="expertSlug"
              list="expert-profiles"
              placeholder="Expert profile, e.g. outlier-07"
              className="h-9 w-60 rounded-full border border-line-strong bg-surface px-4 text-sm text-ink placeholder:text-ink-3 focus:border-series focus:ring-4 focus:ring-series/15 focus:outline-none"
            />
            <button type="submit" disabled={linking} className={smallButton}>
              {linking ? "Linking…" : "Link"}
            </button>
          </div>
          <Result result={linked} />
        </form>
      )}
    </div>
  );
}
