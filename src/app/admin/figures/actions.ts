"use server";

import { refresh } from "next/cache";
import { headers } from "next/headers";
import { getDb } from "@/db/server";
import { alert, rawStoreFor } from "@/trends/run";
import { uploadFiguresAsAdmin, type UploadFiguresResult } from "@/trends/upload";
import { adminSettings } from "@/visits/admin-auth";

/*
 * The Figures page's Server Action (TRD-12). proxy.ts asks for the admin password before the page
 * loads; uploadFiguresAsAdmin checks it again, because Server Actions can be called directly.
 */
export async function uploadFiguresAction(_previous: UploadFiguresResult | null, form: FormData): Promise<UploadFiguresResult> {
  const db = getDb();
  const result = await uploadFiguresAsAdmin(
    { authorization: (await headers()).get("authorization"), settings: adminSettings(), db, rawStore: rawStoreFor(db), alert },
    { roles: form.get("roles"), pay: form.get("pay") },
  );
  // Re-render the page's "What the site has now" whenever the files were read, even if one was refused.
  if (result.ok || result.lines) refresh();
  return result;
}
