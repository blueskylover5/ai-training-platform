"use client";

import { useActionState, useState } from "react";
import type { UploadFiguresResult } from "@/trends/upload";
import { uploadFiguresAction } from "./actions";

const field =
  "block w-full rounded-xl border border-line-strong bg-surface px-3 py-2 text-base text-ink file:mr-3 file:rounded-full file:border-0 file:bg-tint file:px-4 file:py-1.5 file:font-semibold file:text-ink focus:border-brand focus:ring-4 focus:ring-brand/15 focus:outline-none";

/** TRD-12: the two saved files go up together, and the page says what happened to each. */
export function UploadForm() {
  const [result, action, pending] = useActionState<UploadFiguresResult | null, FormData>(uploadFiguresAction, null);
  // A new key after each success empties the file boxes for next time.
  const [round, setRound] = useState(0);
  const [seen, setSeen] = useState(result);
  if (seen !== result) {
    setSeen(result);
    if (result?.ok) setRound((n) => n + 1);
  }
  const lines = result?.lines ?? [];

  return (
    <section aria-labelledby="upload-heading" className="mt-10 rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <h2 id="upload-heading" className="text-xl font-semibold text-ink">
        Upload the files
      </h2>

      {result && (
        <div
          role={result.ok ? "status" : "alert"}
          className={`mt-4 rounded-xl border px-4 py-3 text-base leading-7 text-ink ${
            result.ok ? "border-good/40 bg-good-wash" : "border-error/40 bg-error-wash"
          }`}
        >
          {!result.ok && <p className="font-semibold">{result.error}</p>}
          {lines.length > 0 && (
            <ul className={`${result.ok ? "" : "mt-1"} flex flex-col gap-1`}>
              {lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <form key={round} action={action} className="mt-5 grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] md:items-end">
        <div>
          <label htmlFor="upload-roles" className="mb-1.5 block text-sm font-medium text-ink">
            roles.json
          </label>
          <input id="upload-roles" name="roles" type="file" accept=".json,.html,.htm,.txt,application/json,text/html,text/plain" required className={field} />
        </div>
        <div>
          <label htmlFor="upload-pay" className="mb-1.5 block text-sm font-medium text-ink">
            pay.json
          </label>
          <input id="upload-pay" name="pay" type="file" accept=".json,.html,.htm,.txt,application/json,text/html,text/plain" required className={field} />
        </div>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-11 items-center justify-center rounded-full bg-accent px-6 text-base font-bold text-ink hover:bg-accent-strong disabled:opacity-60"
        >
          {pending ? "Uploading…" : "Upload"}
        </button>
      </form>
    </section>
  );
}
