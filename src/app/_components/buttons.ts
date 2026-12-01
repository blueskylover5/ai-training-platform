/*
 * The site's buttons (fresh design, owner's request of 1 December 2026): softly squared corners,
 * one solid green action per view, quiet outlined ones beside it. Add a size: `buttonSize.md` or
 * `buttonSize.lg`, or your own height and padding.
 */
const base =
  "inline-flex items-center justify-center gap-2 rounded-lg text-center font-semibold transition-colors hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-wait disabled:opacity-60";

export const primaryButton = `${base} bg-brand text-white hover:bg-brand-strong focus-visible:outline-brand`;

export const secondaryButton = `${base} border border-line-strong bg-surface text-ink hover:border-ink focus-visible:outline-ink`;

/** White with a green border and green text: a second action beside a green one (owner's request, 1 December 2026). */
export const brandOutlineButton = `${base} border border-brand bg-white text-brand hover:bg-brand-wash focus-visible:outline-brand`;

/** On a hero's dark video: a white button, and an outlined one beside it. */
export const lightButton = `${base} bg-white text-ink hover:bg-white/90 focus-visible:outline-white`;

export const ghostButton = `${base} border border-white/45 text-white hover:border-white hover:bg-white/10 focus-visible:outline-white`;

/** Outlined until pointed at, then green: for a button repeated down a page, such as each expert's Chat button. */
export const quietButton = `${base} border border-line-strong bg-surface text-ink hover:border-brand hover:bg-brand hover:text-white focus-visible:outline-brand`;

export const buttonSize = {
  sm: "h-9 px-3.5 text-sm",
  md: "h-11 px-5 text-base",
  lg: "h-12 px-6 text-base",
} as const;
