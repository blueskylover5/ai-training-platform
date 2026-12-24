import { siteConfig } from "@/config";

/**
 * The ATRE logo: a mark with a tick, for a problem resolved, and the ATRE wordmark. Orange with a
 * dark tick since the template style (24 December 2026); it was green from 1 December 2026. When the owner's logo file arrives, swap the mark for an <Image> here and
 * everywhere picks it up. `withName` adds "AI Training Resolution Expert" beside it on wider screens.
 */
export function Logo({ withName = false, onDark = false }: { withName?: boolean; onDark?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark className="size-8" />
      <span aria-hidden="true" className={`text-lg font-bold tracking-[0.14em] ${onDark ? "text-white" : "text-ink"}`}>
        ATRE
      </span>
      <span className="sr-only">{`${siteConfig.shortName}, ${siteConfig.name}`}</span>
      {withName && (
        <span
          aria-hidden="true"
          className={`hidden border-l pl-3 text-[0.8125rem] leading-tight ${onDark ? "border-white/25 text-white/70" : "border-line-strong text-ink-3"} sm:block`}
        >
          AI Training
          <br />
          Resolution Expert
        </span>
      )}
    </span>
  );
}

/** The mark alone: also the favicon (src/app/icon.svg), so keep the two alike. */
export function LogoMark({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className={`shrink-0 ${className}`}>
      <rect width="32" height="32" rx="9" className="fill-accent" />
      <path d="M9.5 16.5l4.5 4.5 8.5-10" fill="none" className="stroke-ink" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
