"use client";

import { useSyncExternalStore } from "react";

const noSubscribe = () => () => {};
const timeFormat = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
const dateFormat = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" });

/** A message time in the reader's own time zone: the time today, otherwise the date. Browser only. */
export function RelativeTime({ iso, className }: { iso: string; className?: string }) {
  const inBrowser = useSyncExternalStore(noSubscribe, () => true, () => false);
  const date = new Date(iso);
  const today = inBrowser && date.toDateString() === new Date().toDateString();
  return (
    <time dateTime={iso} className={className}>
      {inBrowser ? (today ? timeFormat.format(date) : dateFormat.format(date)) : ""}
    </time>
  );
}
