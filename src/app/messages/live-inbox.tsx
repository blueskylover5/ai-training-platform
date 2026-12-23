"use client";

import Link from "next/link";
import { useState } from "react";
import type { InboxRowView } from "@/chat/inbox-view";
import type { PollTiming } from "@/chat/polling";
import { DemoTag, MemberAvatar, PlatformIcon } from "../_components/expert-avatar";
import { usePolling } from "../_components/live-updates";
import { RelativeTime } from "../_components/relative-time";

/**
 * The Messages page's list (CHT-07). The server renders the first rows; after that the list asks
 * every few seconds while someone is using the page (rarely in a background tab, ADR 0012), so new
 * conversations, latest messages and "New" marks appear and clear without reloading.
 */
export function LiveInbox({
  initial,
  side,
  polling,
}: {
  initial: InboxRowView[];
  side: "member" | "expert";
  polling: PollTiming;
}) {
  const [rows, setRows] = useState(initial);
  usePolling(
    async () => {
      const response = await fetch("/api/chat/inbox", { cache: "no-store" });
      if (response.status === 401) return false;
      if (response.ok) setRows(((await response.json()) as { rows: InboxRowView[] }).rows);
    },
    polling,
  );

  if (rows.length === 0) {
    return (
      <div className="mt-8 rounded-2xl border border-line bg-surface p-8 text-center">
        <p className="text-lg font-semibold text-ink">No conversations yet</p>
        {side === "member" ? (
          <>
            <p className="mt-2 text-base leading-7 text-ink-2">Find an expert who knows your platform and say hello.</p>
            <Link
              href="/experts"
              className="mt-5 inline-flex h-11 items-center rounded-lg bg-brand px-5 font-semibold text-white hover:bg-brand-strong hover:no-underline"
            >
              Find an expert →
            </Link>
          </>
        ) : (
          <p className="mt-2 text-base leading-7 text-ink-2">When a member writes to you, the conversation appears here.</p>
        )}
      </div>
    );
  }

  return (
    <ul role="list" className="mt-8 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
      {rows.map((row) => (
        <li key={row.conversationId}>
          <Link href={row.href} className="flex items-center gap-4 px-4 py-4 hover:bg-tint hover:no-underline sm:px-6">
            {row.platform ? (
              <PlatformIcon platform={row.platform} tone={row.tone} size="sm" />
            ) : (
              <MemberAvatar initials={row.initials ?? "?"} tone={row.tone} />
            )}
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2">
                <span className={`text-lg text-ink ${row.unread ? "font-bold" : "font-semibold"}`}>{row.name}</span>
                {row.demo && <DemoTag />}
              </p>
              <p className={`mt-0.5 truncate text-base ${row.unread ? "font-medium text-ink" : "text-ink-2"}`}>{row.preview}</p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1.5">
              {row.lastAt && <RelativeTime iso={row.lastAt} className="text-sm text-ink-3" />}
              {row.unread && (
                <span className="rounded-md bg-brand px-1.5 py-0.5 text-xs font-semibold text-white">
                  New<span className="sr-only"> messages</span>
                </span>
              )}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
