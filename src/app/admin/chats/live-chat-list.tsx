"use client";

import Link from "next/link";
import { useState } from "react";
import type { AdminChatList } from "@/chat/admin";
import type { PollTiming } from "@/chat/polling";
import { usePolling } from "../../_components/live-updates";
import { useArrivalChime } from "../../_components/message-sound";

export interface ChatListSettings {
  polling: PollTiming;
  /** IANA time zone the admin pages show times in (Japan time). */
  timeZone: string;
  timeZoneLabel: string;
}

/**
 * Every conversation with every expert (CHT-09), newest first, with filters by expert and "waiting
 * for a reply". The server renders the first list; after that it asks every few seconds while the
 * owner is using the page (rarely in a background tab, ADR 0012), so new conversations and messages
 * appear without reloading.
 */
export function LiveChatList({
  initial,
  expert,
  waitingOnly,
  experts,
  settings,
}: {
  initial: AdminChatList;
  expert: string | null;
  waitingOnly: boolean;
  experts: { slug: string; title: string }[];
  settings: ChatListSettings;
}) {
  const [list, setList] = useState(initial);
  // A chime when any member writes (CHT-12), whatever the filters show.
  const chime = useArrivalChime(initial.latestMemberMessageId);
  const query = new URLSearchParams();
  if (expert) query.set("expert", expert);
  if (waitingOnly) query.set("waiting", "1");
  usePolling(
    async () => {
      const response = await fetch(`/admin/api/chats?${query}`, { cache: "no-store" });
      if (response.status === 401 || response.status === 404) return false;
      if (response.ok) {
        const next = (await response.json()) as AdminChatList;
        setList(next);
        chime(next.latestMemberMessageId);
      }
    },
    settings.polling,
  );

  const time = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: settings.timeZone,
  });

  return (
    <>
      <dl className="mt-8 grid grid-cols-2 gap-3 sm:max-w-md sm:gap-4">
        <div className="flex flex-col-reverse justify-end rounded-2xl border border-line bg-surface p-5">
          <dt className="mt-1 text-sm text-ink-2">Conversations</dt>
          <dd className="text-3xl font-bold tabular-nums text-ink">{list.total}</dd>
        </div>
        <div className="flex flex-col-reverse justify-end rounded-2xl border border-line bg-surface p-5">
          <dt className="mt-1 text-sm text-ink-2">Waiting for a reply</dt>
          <dd className={`text-3xl font-bold tabular-nums ${list.waiting > 0 ? "text-[#b45309]" : "text-ink"}`}>{list.waiting}</dd>
        </div>
      </dl>

      {/* A plain form, so filtering also works without JavaScript; it applies itself on change. */}
      <form method="get" action="/admin/chats" className="mt-8 flex flex-wrap items-end gap-4">
        <div>
          <label htmlFor="chat-filter-expert" className="mb-1.5 block text-sm font-medium text-ink">
            Expert
          </label>
          <select
            id="chat-filter-expert"
            name="expert"
            defaultValue={expert ?? ""}
            onChange={(event) => event.currentTarget.form?.requestSubmit()}
            className="block h-11 rounded-xl border border-line-strong bg-surface px-3 text-base text-ink focus:border-brand focus:ring-4 focus:ring-brand/15 focus:outline-none"
          >
            <option value="">All experts</option>
            {experts.map((e) => (
              <option key={e.slug} value={e.slug}>
                {e.title}
              </option>
            ))}
          </select>
        </div>
        <label className="flex h-11 items-center gap-2 text-base text-ink">
          <input
            type="checkbox"
            name="waiting"
            value="1"
            defaultChecked={waitingOnly}
            onChange={(event) => event.currentTarget.form?.requestSubmit()}
            className="size-5 accent-brand"
          />
          Waiting for a reply only
        </label>
        <noscript>
          <button type="submit" className="h-11 rounded-lg border border-line-strong px-5 font-medium hover:border-ink">
            Apply
          </button>
        </noscript>
      </form>

      {list.rows.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-line bg-surface p-8 text-center text-lg text-ink-2">
          {expert || waitingOnly ? "No conversations match these filters." : "No conversations yet."}
        </p>
      ) : (
        <ul role="list" className="mt-6 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {list.rows.map((row) => (
            <li key={row.id}>
              <Link href={`/admin/chats/${row.id}`} className="grid gap-1 px-5 py-4 hover:bg-tint hover:no-underline sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-4">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-lg font-semibold text-ink">{row.expertTitle}</span>
                    <span className="text-ink-3">·</span>
                    <span className="text-base text-ink">{row.memberName}</span>
                    <span className="text-sm break-all text-ink-3">{row.memberEmail}</span>
                  </p>
                  <p className="mt-1 truncate text-base text-ink-2">
                    <span className="font-medium text-ink">{row.lastSender === "member" ? "Member: " : "Expert: "}</span>
                    {/* A file sent without text shows as "Image: …" or "File: …" (CHT-10). */}
                    {row.preview}
                  </p>
                </div>
                <div className="flex items-center gap-3 sm:flex-col sm:items-end sm:gap-1.5">
                  <time dateTime={row.lastAt} className="text-sm text-ink-3">
                    {time.format(new Date(row.lastAt))}
                  </time>
                  <span className="text-sm text-ink-3">
                    {row.messages} {row.messages === 1 ? "message" : "messages"}
                  </span>
                  {row.waiting ? (
                    <span className="rounded-md bg-warning-wash px-2 py-0.5 text-xs font-semibold text-[#6b4500] ring-1 ring-warning/50">Waiting for a reply</span>
                  ) : (
                    <span className="rounded-md bg-good-wash px-2 py-0.5 text-xs font-semibold text-[#14532d]">Answered</span>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-sm text-ink-3">
        Times in {settings.timeZoneLabel}. Updates by itself every few seconds while you use this page; in a background tab it
        checks only now and then, and catches up as soon as you come back.
      </p>
    </>
  );
}
