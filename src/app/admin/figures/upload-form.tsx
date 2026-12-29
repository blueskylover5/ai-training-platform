"use client";

import { useActionState, useState } from "react";
import { isJson, unwrapSavedPage } from "@/trends/saved-page";
import type { UploadFiguresResult } from "@/trends/upload";
import { uploadFiguresAction } from "./actions";

const field =
  "block w-full rounded-xl border border-line-strong bg-surface px-3 py-2 text-base text-ink focus:border-brand focus:ring-4 focus:ring-brand/15 focus:outline-none";
const fileField = `${field} file:mr-3 file:rounded-full file:border-0 file:bg-tint file:px-4 file:py-1.5 file:font-semibold file:text-ink`;

const kinds = [
  { kind: "roles", name: "roles.json" },
  { kind: "pay", name: "pay.json" },
] as const;

/** Mirrors dataMissing in src/trends/upload.ts, which can't be imported into the browser. */
const dataMissing = (name: string) =>
  `${name} doesn't hold the data. Open the link: if you see text that starts with {, select all of it, copy it and paste it in the box for ${name}.`;

/**
 * TRD-12: takes the data out of each saved file (or pasted text) here in the browser, so only the
 * data goes to the server, however much more a browser put in the saved page.
 */
async function prepare(form: FormData, maxSavedFileBytes: number): Promise<FormData | string> {
  const prepared = new FormData();
  for (const { kind, name } of kinds) {
    const pasted = String(form.get(`${kind}Text`) ?? "").trim();
    const file = form.get(kind);
    let text = pasted;
    if (!text && file instanceof File && file.size > 0) {
      if (file.size > maxSavedFileBytes) {
        return `${name} is larger than ${Math.round(maxSavedFileBytes / 1024 / 1024)} MB, so it can't be the right file.`;
      }
      text = await file.text();
    }
    if (!text) return `Choose the ${name} file you saved, or paste its text.`;
    const data = unwrapSavedPage(text);
    if (!isJson(data)) return dataMissing(name);
    prepared.set(kind, data);
  }
  return prepared;
}

/** TRD-12: the two saved files go up together, and the page says what happened to each. */
export function UploadForm({ maxSavedFileBytes }: { maxSavedFileBytes: number }) {
  const [result, action, pending] = useActionState<UploadFiguresResult | null, FormData>(async (previous, form) => {
    const prepared = await prepare(form, maxSavedFileBytes);
    if (typeof prepared === "string") return { ok: false, error: prepared };
    return uploadFiguresAction(previous, prepared);
  }, null);
  // A new key after each success empties the boxes for next time.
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

      <form key={round} action={action} className="mt-5 flex flex-col gap-5">
        <div className="grid gap-4 md:grid-cols-2">
          {kinds.map(({ kind, name }) => (
            <div key={kind}>
              <label htmlFor={`upload-${kind}`} className="mb-1.5 block text-sm font-medium text-ink">
                {name}
              </label>
              <input
                id={`upload-${kind}`}
                name={kind}
                type="file"
                accept=".json,.html,.htm,.txt,application/json,text/html,text/plain"
                className={fileField}
              />
            </div>
          ))}
        </div>
        <details className="rounded-xl bg-tint px-4 py-3">
          <summary className="cursor-pointer text-base font-medium text-ink">Or paste the text instead</summary>
          <p className="mt-2 text-sm leading-6 text-ink-2">
            Open each link, select all the text (Ctrl+A), copy it (Ctrl+C) and paste it here (Ctrl+V). Pasted text is used
            in place of a chosen file.
          </p>
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            {kinds.map(({ kind, name }) => (
              <div key={kind}>
                <label htmlFor={`paste-${kind}`} className="mb-1.5 block text-sm font-medium text-ink">
                  {name} text
                </label>
                <textarea id={`paste-${kind}`} name={`${kind}Text`} rows={4} spellCheck={false} className={`${field} font-mono text-sm`} />
              </div>
            ))}
          </div>
        </details>
        <div>
          <button
            type="submit"
            disabled={pending}
            className="inline-flex h-11 items-center justify-center rounded-full bg-accent px-6 text-base font-bold text-ink hover:bg-accent-strong disabled:opacity-60"
          >
            {pending ? "Uploading…" : "Upload"}
          </button>
        </div>
      </form>
    </section>
  );
}
