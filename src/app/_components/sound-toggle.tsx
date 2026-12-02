"use client";

import { setSoundOn, useSoundOn } from "./message-sound";

/** Switches the new-message chime on or off for this browser (CHT-12). */
export function SoundToggle({ className = "" }: { className?: string }) {
  const on = useSoundOn();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => setSoundOn(!on)}
      title={on ? "A sound plays when a message arrives. Click to switch it off." : "Click to play a sound when a message arrives."}
      className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-sm font-medium text-ink-2 transition-colors hover:border-line-strong hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${className}`}
    >
      <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3.5 8v4h3l4 3.5v-11l-4 3.5z" fill="currentColor" stroke="none" />
        {on ? (
          <>
            <path d="M13.5 7.5a3.5 3.5 0 0 1 0 5" />
            <path d="M15.5 5.5a6.4 6.4 0 0 1 0 9" />
          </>
        ) : (
          <path d="M13.5 7.5l4 5M17.5 7.5l-4 5" />
        )}
      </svg>
      {/* The word hides on phones to save room; screen readers still hear it. */}
      <span className="sr-only sm:not-sr-only">Sound</span>
      <span aria-hidden="true" className={`rounded px-1 text-xs font-semibold ${on ? "bg-brand-wash text-brand-ink" : "bg-tint text-ink-3"}`}>
        {on ? "On" : "Off"}
      </span>
    </button>
  );
}
