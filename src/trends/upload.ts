import { desc, eq } from "drizzle-orm";
import { trendsConfig } from "../config";
import type { Db } from "../db/client";
import { trendSnapshots } from "../db/schema";
import { adminAccess, type AdminSettings } from "../visits/admin-auth";
import { collectTrends, type CollectOutcome, type FileKind } from "./collect";
import { formatDataDate } from "./present";
import type { RawStore } from "./raw-store";
import { isJson, unwrapSavedPage } from "./saved-page";

export { unwrapSavedPage } from "./saved-page";

/*
 * TRD-12: while AITraining.jobs refuses our automatic download, the owner saves roles.json and
 * pay.json from a browser and uploads them on /admin/figures. The files go through exactly the
 * same checks and storage as a download (TRD-01, TRD-02); only the way they arrive differs.
 */

export interface UploadedFiles {
  roles: string;
  pay: string;
}

export interface ImportDeps {
  db: Db;
  rawStore: RawStore;
  alert: (message: string) => void | Promise<void>;
}

/** Stores uploaded files as if they had just been downloaded from their usual addresses. */
export async function importUploadedFiles(deps: ImportDeps, files: UploadedFiles): Promise<CollectOutcome[]> {
  const { sources } = trendsConfig;
  const byUrl = new Map<string, string>([
    [sources.roles, files.roles],
    [sources.pay, files.pay],
  ]);
  return collectTrends({
    ...deps,
    sources,
    fetchText: async (url) => {
      const text = byUrl.get(url);
      if (text === undefined) throw new Error(`${url} was not uploaded`);
      return text;
    },
  });
}

export type UploadFiguresResult =
  | { ok: true; lines: string[]; changed: boolean }
  /** `lines` explain each file when the files were read but not all were accepted. */
  | { ok: false; error: string; lines?: string[] };

export interface UploadAsAdminDeps extends ImportDeps {
  authorization: string | null;
  settings: AdminSettings;
  maxBytesPerFile?: number;
}

const fileNames: Record<FileKind, string> = { roles: "roles.json", pay: "pay.json" };

/** What to say when a file or pasted text holds no data. Shared with the upload form. */
export function dataMissing(name: string): string {
  return `${name} doesn't hold the data. Open the link: if you see text that starts with {, select all of it, copy it and paste it in the box for ${name}.`;
}

/** One plain sentence about what happened to an uploaded file. */
export function describeOutcome(outcome: CollectOutcome): string {
  const name = fileNames[outcome.kind as FileKind] ?? outcome.kind;
  switch (outcome.status) {
    case "published":
      return `${name}: the figures for ${formatDataDate(outcome.dataDate)} are now on the site.`;
    case "updated":
      return `${name}: the figures for ${formatDataDate(outcome.dataDate)} were replaced with this newer file.`;
    case "held":
      return `${name}: held for review, not published: ${outcome.reason}.`;
    case "skipped":
      return `${name}: nothing changed, because ${outcome.reason}.`;
    case "rejected":
      return `${name}: not accepted: ${outcome.reason}.`;
  }
}

/**
 * The upload form's work (TRD-12). Checks the admin password again, because Server Actions can be
 * called directly, then the two files, then imports them.
 */
export async function uploadFiguresAsAdmin(
  deps: UploadAsAdminDeps,
  form: { roles: FormDataEntryValue | null; pay: FormDataEntryValue | null },
): Promise<UploadFiguresResult> {
  if (adminAccess(deps.authorization, deps.settings) !== "allowed") {
    return { ok: false, error: "Sign in to the admin pages again, then try once more." };
  }
  const maxBytes = deps.maxBytesPerFile ?? trendsConfig.upload.maxBytesPerFile;
  const texts: Partial<UploadedFiles> = {};
  for (const kind of ["roles", "pay"] as const) {
    // The form sends the data as text, taken out of the saved file in the browser; a file also works.
    const entry = form[kind];
    const size = entry instanceof Blob ? entry.size : typeof entry === "string" ? Buffer.byteLength(entry) : 0;
    if (size === 0) {
      return { ok: false, error: `Choose the ${fileNames[kind]} file you saved, or paste its text.` };
    }
    if (size > maxBytes) {
      return { ok: false, error: `${fileNames[kind]} is larger than ${Math.round(maxBytes / 1024)} KB, so it can't be the right file.` };
    }
    const text = unwrapSavedPage(typeof entry === "string" ? entry : await (entry as Blob).text());
    if (!isJson(text)) {
      return {
        ok: false,
        error: dataMissing(fileNames[kind]),
      };
    }
    texts[kind] = text;
  }

  const outcomes = await importUploadedFiles(deps, texts as UploadedFiles);
  const lines = outcomes.map(describeOutcome);
  const changed = outcomes.some((o) => o.status === "published" || o.status === "updated");
  if (outcomes.some((o) => o.status === "rejected" || o.status === "held")) {
    return { ok: false, error: "Not everything was accepted.", lines };
  }
  return { ok: true, lines, changed };
}

export interface NewestFile {
  kind: FileKind;
  dataDate: string;
  status: string;
  fetchedAt: Date;
}

/** The newest stored roles.json and pay.json, whatever their status, for the admin page. */
export async function newestFiles(db: Db): Promise<NewestFile[]> {
  const found: NewestFile[] = [];
  for (const kind of ["roles", "pay"] as const) {
    const [row] = await db
      .select({ dataDate: trendSnapshots.dataDate, status: trendSnapshots.status, fetchedAt: trendSnapshots.fetchedAt })
      .from(trendSnapshots)
      .where(eq(trendSnapshots.fileKind, kind))
      .orderBy(desc(trendSnapshots.dataDate))
      .limit(1);
    if (row) found.push({ kind, ...row });
  }
  return found;
}
