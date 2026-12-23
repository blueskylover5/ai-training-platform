"use client";

import { useState, type ReactNode } from "react";

/**
 * A strip that slides slowly sideways for ever (owner's request, 24 December 2026: "add animations"),
 * showing `children` twice so the loop has no seam. It is decoration: the page lists the same things
 * for screen readers elsewhere. It stops while pointed at, and its button stops it for good, so
 * anyone who finds the movement distracting can still it.
 */
export function Marquee({ children, className = "" }: { children: ReactNode; className?: string }) {
  const [paused, setPaused] = useState(false);
  return (
    <div className={className}>
      <div
        aria-hidden="true"
        className="marquee overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]"
      >
        <div className="flex w-max animate-marquee" style={paused ? { animationPlayState: "paused" } : undefined}>
          <div className="flex shrink-0 items-center">{children}</div>
          <div className="flex shrink-0 items-center">{children}</div>
        </div>
      </div>
      <div className="mt-4 flex justify-center">
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-ink-3 transition-colors hover:bg-tint hover:text-ink focus-visible:outline-2 focus-visible:outline-brand"
        >
          {paused ? (
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3" fill="currentColor">
              <path d="M4.5 2.75v10.5L13 8z" />
            </svg>
          ) : (
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3" fill="currentColor">
              <path d="M4 2.75h2.75v10.5H4zM9.25 2.75H12v10.5H9.25z" />
            </svg>
          )}
          {paused ? "Play" : "Pause"}
          <span className="sr-only"> the moving logos</span>
        </button>
      </div>
    </div>
  );
}
