"use client";

import { useEffect, useRef } from "react";

/*
 * Keeping logged-in pages current without reloading (CHT-07): the header's unread count and the
 * Messages page ask the server every few seconds, and a chat tells them at once when it has read
 * something, so a "New" mark or the count clears straight away.
 */

const UNREAD_CHANGED = "atre:unread-changed";

/** Tells the header and the Messages page that what is read may have changed. */
export function announceUnreadChange(): void {
  window.dispatchEvent(new Event(UNREAD_CHANGED));
}

/**
 * Calls `check` every `visibleMs` while the tab is in front (every `hiddenMs` in a background tab),
 * at once when the tab comes back to the front, and at once when a chat announces a change.
 * `check` returns false to stop (for example after being logged out).
 */
export function usePolling(check: () => Promise<boolean | void>, visibleMs: number, hiddenMs: number): void {
  const latest = useRef(check);
  useEffect(() => {
    latest.current = check;
  });

  useEffect(() => {
    let stopped = false;
    let inFlight = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      if (!stopped) timer = setTimeout(run, document.visibilityState === "visible" ? visibleMs : hiddenMs);
    };
    async function run() {
      if (inFlight || stopped) return;
      clearTimeout(timer);
      inFlight = true;
      try {
        if ((await latest.current()) === false) stopped = true;
      } catch {
        // Offline for a moment: the next check tries again.
      } finally {
        inFlight = false;
        schedule();
      }
    }
    const now = () => {
      if (document.visibilityState === "visible") void run();
    };
    schedule();
    document.addEventListener("visibilitychange", now);
    window.addEventListener(UNREAD_CHANGED, now);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", now);
      window.removeEventListener(UNREAD_CHANGED, now);
    };
  }, [visibleMs, hiddenMs]);
}
