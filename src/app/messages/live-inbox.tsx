"use client";

import Link from "next/link";
import { useState } from "react";
import type { InboxRowView } from "@/chat/inbox-view";
import type { PollTiming } from "@/chat/polling";
import { MemberAvatar, PlatformIcon } from "../_components/expert-avatar";
import { usePolling } from "../_components/live-updates";
import { delay } from "../_components/motion";
import { RelativeTime } from "../_components/relative-time";

/**
 * The Messages page's list (CHT-07). The server renders the first rows; after that the list asks
 * every few seconds while someone is using the page (rarely in a background tab, ADR 0012), so new
 * conversations, latest messages and "New" marks appear and clear without reloading. Rows look like
 * a messenger app's chat list (owner's request, 24 December 2026).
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
      <div className="mt-8 animate-fade-up rounded-3xl border border-line bg-surface/90 p-8 text-center shadow-[0_30px_70px_-45px_rgba(17,22,20,0.4)] backdrop-blur-md sm:p-12">
        <span aria-hidden="true" className="mx-auto flex size-16 items-center justify-center rounded-full bg-brand-wash text-brand">
          <svg viewBox="0 0 24 24" className="size-8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
            <path d="M12 4c4.7 0 8.5 3.1 8.5 7s-3.8 7-8.5 7c-.9 0-1.8-.1-2.6-.3L5 19.5l1.2-3.4C4.6 14.8 3.5 13 3.5 11c0-3.9 3.8-7 8.5-7z" />
          </svg>
        </span>
        <p className="mt-5 text-lg font-semibold text-ink">No conversations yet</p>
        {side === "member" ? (
          <>
            <p className="mt-2 text-base leading-7 text-ink-2">Find an expert who knows your platform and say hello.</p>
            <Link
              href="/experts"
              className="mt-6 inline-flex h-12 items-center rounded-lg bg-brand px-6 font-semibold text-white transition-colors hover:bg-brand-strong hover:no-underline"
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
    <ul
      role="list"
      className="mt-8 overflow-hidden rounded-3xl border border-line bg-surface/90 p-1.5 shadow-[0_30px_70px_-45px_rgba(17,22,20,0.4)] backdrop-blur-md sm:p-2"
    >
      {rows.map((row, i) => (
        <li key={row.conversationId} className="enter" style={delay(Math.min(i, 8), 60)}>
          <Link
            href={row.href}
            className="flex items-center gap-3.5 rounded-2xl px-3 py-3 transition-[background-color,transform] duration-150 hover:bg-tint hover:no-underline active:scale-[0.99] active:bg-tint sm:gap-4 sm:px-4"
          >
            {row.platform ? (
              <PlatformIcon platform={row.platform} tone={row.tone} size="list" />
            ) : (
              <MemberAvatar initials={row.initials ?? "?"} tone={row.tone} />
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-3">
                <p className={`truncate text-base text-ink sm:text-[1.0625rem] ${row.unread ? "font-bold" : "font-semibold"}`}>{row.name}</p>
                {row.lastAt && (
                  <RelativeTime iso={row.lastAt} className={`shrink-0 text-xs ${row.unread ? "font-semibold text-brand" : "text-ink-3"}`} />
                )}
              </div>
              <div className="mt-0.5 flex items-center justify-between gap-3">
                <p className={`truncate text-sm leading-6 sm:text-[0.9375rem] ${row.unread ? "font-medium text-ink" : "text-ink-2"}`}>{row.preview}</p>
                {row.unread && (
                  <span className="shrink-0 animate-bubble-in rounded-full bg-brand px-2 text-xs leading-5 font-semibold text-white">
                    New<span className="sr-only"> messages</span>
                  </span>
                )}
              </div>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
