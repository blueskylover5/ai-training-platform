import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { siteConfig, trendsConfig, visitConfig } from "@/config";
import { getDb } from "@/db/server";
import { formatDataDate } from "@/trends/present";
import { newestFiles } from "@/trends/upload";
import { adminAccess, adminSettings } from "@/visits/admin-auth";
import { pageWidth } from "../../_components/page-width";
import { AdminNav } from "../admin-nav";
import { UploadForm } from "./upload-form";

export const metadata: Metadata = {
  title: `Figures · ${siteConfig.shortName}`,
  robots: { index: false, follow: false },
};

/**
 * TRD-12: the owner uploads roles.json and pay.json, saved from a browser, while AITraining.jobs
 * refuses the automatic download. For the owner only: proxy.ts asks for the admin password.
 */
export default function FiguresPage() {
  const { roles, pay } = trendsConfig.sources;
  return (
    <main className="flex-1">
      <div className={`${pageWidth} py-12 sm:py-16`}>
        <AdminNav current="/admin/figures" />
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-4xl">Figures</h1>
        <p className="mt-3 max-w-3xl text-base leading-7 text-ink-2 sm:text-lg sm:leading-8">
          The Best platforms page updates itself every {trendsConfig.schedule.everyHours} hours from AITraining.jobs. While
          that download is refused, update it here by hand:
        </p>
        <ol className="mt-4 flex max-w-3xl list-decimal flex-col gap-2 pl-6 text-base leading-7 text-ink-2">
          <li>
            Save{" "}
            <a href={roles} target="_blank" rel="noopener noreferrer">
              roles.json
            </a>{" "}
            and{" "}
            <a href={pay} target="_blank" rel="noopener noreferrer">
              pay.json
            </a>
            : right-click each link and choose &ldquo;Save link as&rdquo;. A page saved as .html works too, or paste
            the text instead.
          </li>
          <li>Choose both files below and press Upload.</li>
        </ol>
        <p className="mt-4 max-w-3xl text-base leading-7 text-ink-2">
          The files get the same checks as the automatic update, and the page credits AITraining.jobs with the data&apos;s
          date. Each platform&apos;s new-role and big-pay counts can&apos;t be uploaded: they stay hidden until the
          automatic update works again.
        </p>
        <Suspense fallback={<p className="mt-10 text-ink-2">Loading…</p>}>
          <Current />
        </Suspense>
        <UploadForm maxSavedFileBytes={trendsConfig.upload.maxSavedFileBytes} />
      </div>
    </main>
  );
}

const { timeZone } = visitConfig.admin;
const time = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: timeZone.id,
});

const statusLabel: Record<string, string> = { published: "on the site", held: "held for review" };

/** What the site has now. */
async function Current() {
  // proxy.ts asks for the password first; checked again here in case it ever stops matching.
  if (adminAccess((await headers()).get("authorization"), adminSettings()) !== "allowed") notFound();
  await connection();
  const files = await newestFiles(getDb());
  return (
    <section aria-labelledby="current-heading" className="mt-8">
      <h2 id="current-heading" className="text-xl font-semibold text-ink">
        What the site has now
      </h2>
      {files.length === 0 ? (
        <p className="mt-2 text-base text-ink-2">No figures yet.</p>
      ) : (
        <ul role="list" className="mt-3 flex flex-col gap-1 text-base text-ink-2">
          {files.map((f) => (
            <li key={f.kind}>
              <span className="font-medium text-ink">{f.kind}.json</span>: data for {formatDataDate(f.dataDate)},{" "}
              {statusLabel[f.status] ?? f.status}, stored {time.format(f.fetchedAt)} {timeZone.label}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
