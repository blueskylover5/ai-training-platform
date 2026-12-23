"use client";

import { useEffect, useRef } from "react";
import { startPolling, type PollTiming } from "@/chat/polling";

/*
 * Keeping logged-in pages current without reloading (CHT-07): the header's unread count, the
 * Messages page, an open chat and the admin Chats pages ask the server every few seconds while
 * someone is using the page, and a chat tells them at once when it has read something, so a "New"
 * mark or the count clears straight away. In a background tab, or when nobody has touched the page
 * for a while, they check rarely, so the database can sleep (ADR 0012).
 */

const UNREAD_CHANGED = "atre:unread-changed";

/** Tells the header and the Messages page that what is read may have changed. */
export function announceUnreadChange(): void {
  window.dispatchEvent(new Event(UNREAD_CHANGED));
}

/** Anything that shows someone is at the page. `focus` and `scroll` don't bubble, so they are caught on the way down. */
const useEvents = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart", "scroll", "focus"] as const;
const listenOptions = { capture: true, passive: true } as const;

/** When someone last clicked, typed, scrolled, touched or moved the mouse on this page (0: not yet watched). */
let lastUse = 0;
const wakers = new Set<() => void>();

function noteUse(): void {
  lastUse = Date.now();
  for (const wake of wakers) wake();
}

/** Watches for use of the page while any live part is on it; `wake` runs on each sign of use. */
function watchUse(wake: () => void): () => void {
  if (wakers.size === 0) {
    // Opening or moving to a page is use.
    if (lastUse === 0) lastUse = Date.now();
    for (const type of useEvents) window.addEventListener(type, noteUse, listenOptions);
  }
  wakers.add(wake);
  return () => {
    wakers.delete(wake);
    if (wakers.size === 0) for (const type of useEvents) window.removeEventListener(type, noteUse, listenOptions);
  };
}

/**
 * Calls `check` every `timing.activeMs` while someone is using the page, at once when the tab comes
 * back to the front or the person comes back to it, and at once when a chat announces a change
 * (unless `onUnreadChange` is false). While the page is away (a background tab, or untouched for
 * `timing.idleAfterMs`), the first check waits `timing.awayFirstMs` and each later one twice as
 * long, up to `timing.awayMaxMs`.
 * `check` returns false to stop (for example after being logged out).
 */
export function usePolling(
  check: () => Promise<boolean | void>,
  timing: PollTiming,
  { enabled = true, onUnreadChange = true }: { enabled?: boolean; onUnreadChange?: boolean } = {},
): void {
  const latest = useRef(check);
  useEffect(() => {
    latest.current = check;
  });

  const { activeMs, idleAfterMs, awayFirstMs, awayMaxMs } = timing;
  useEffect(() => {
    if (!enabled) return;
    const inUse = () => document.visibilityState === "visible" && Date.now() - lastUse < idleAfterMs;
    const poller = startPolling(() => latest.current(), { activeMs, idleAfterMs, awayFirstMs, awayMaxMs }, inUse);
    const stopWatching = watchUse(poller.wake);
    const onVisibility = () => {
      if (document.visibilityState !== "visible") return;
      // Coming back to the tab is use, even though the click was outside the page.
      lastUse = Date.now();
      poller.now();
    };
    const onChange = () => {
      if (document.visibilityState === "visible") poller.now();
    };
    document.addEventListener("visibilitychange", onVisibility);
    if (onUnreadChange) window.addEventListener(UNREAD_CHANGED, onChange);
    return () => {
      poller.stop();
      stopWatching();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener(UNREAD_CHANGED, onChange);
    };
  }, [enabled, onUnreadChange, activeMs, idleAfterMs, awayFirstMs, awayMaxMs]);
}
