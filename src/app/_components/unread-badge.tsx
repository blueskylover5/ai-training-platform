"use client";

import { useState } from "react";
import { usePolling } from "./live-updates";
import { useArrivalChime } from "./message-sound";

/**
 * The header's count of conversations with something new (CHT-07). The server renders the first
 * number; after that the badge asks every few seconds and whenever a chat has read something, so it
 * appears and clears without reloading, on every page. Each time the other side sends something new,
 * it chimes (CHT-12): this is the one place that does, so an open chat doesn't chime twice.
 */
export function UnreadBadge({
  initial,
  initialLatestIncoming,
  pollMs,
  hiddenPollMs,
}: {
  initial: number;
  /** The newest message number from the other side when the page was made; nothing up to it chimes. */
  initialLatestIncoming: number;
  pollMs: number;
  hiddenPollMs: number;
}) {
  const [unread, setUnread] = useState(initial);
  const chime = useArrivalChime(initialLatestIncoming);
  usePolling(
    async () => {
      const response = await fetch("/api/chat/unread", { cache: "no-store" });
      if (response.status === 401) return false;
      if (response.ok) {
        const data = (await response.json()) as { unread: number; latestIncoming?: number };
        setUnread(data.unread);
        if (typeof data.latestIncoming === "number") chime(data.latestIncoming);
      }
    },
    pollMs,
    hiddenPollMs,
  );
  if (unread <= 0) return null;
  return (
    <span className="min-w-5 rounded-full bg-brand px-1.5 text-center text-xs leading-5 font-semibold text-white tabular-nums">
      {unread}
      <span className="sr-only"> with new messages</span>
    </span>
  );
}
