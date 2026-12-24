/*
 * The site's buttons. Template style (owner's request, 24 December 2026): fully rounded pills; the
 * main action is bright orange with dark text, often with a dark round arrow at its end (<ArrowCircle>
 * with `buttonSize.arrow`). Add a size: `buttonSize.md`, `buttonSize.lg`, or your own height and padding.
 */
const base =
  "inline-flex items-center justify-center gap-2 rounded-full text-center font-bold transition-[background-color,border-color,color,transform] duration-200 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 active:scale-[0.98] disabled:cursor-wait disabled:opacity-60";

/** The one main action of a view: bright orange, dark text. */
export const primaryButton = `${base} bg-accent text-ink hover:bg-accent-strong focus-visible:outline-brand`;

export const secondaryButton = `${base} border border-line-strong bg-surface text-ink hover:border-ink focus-visible:outline-ink`;

/** Outlined in dark ink, filled dark when pointed at: a second action beside an orange one. */
export const brandOutlineButton = `${base} border border-ink bg-white text-ink hover:bg-ink hover:text-white focus-visible:outline-ink`;

/** On a dark background: a white button, and an outlined one beside it. */
export const lightButton = `${base} bg-white text-ink hover:bg-white/90 focus-visible:outline-white`;

export const ghostButton = `${base} border border-white/30 text-white hover:border-white hover:bg-white/10 focus-visible:outline-white`;

/** Outlined until pointed at, then orange: for a button repeated down a page, such as each expert's Chat button. */
export const quietButton = `${base} border border-line-strong bg-surface text-ink hover:border-accent hover:bg-accent hover:text-ink focus-visible:outline-brand`;

export const buttonSize = {
  sm: "h-9 px-4 text-sm",
  md: "h-11 px-5 text-base",
  lg: "h-12 px-6 text-base",
  /** With an <ArrowCircle> at the end: room for the circle on the right. */
  arrow: "h-14 gap-4 pr-2 pl-7 text-base",
} as const;
