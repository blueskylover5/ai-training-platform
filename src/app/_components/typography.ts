/*
 * Headline styles (fresh design, owner's request of 1 December 2026): page and section titles are
 * set in the editorial serif (--font-display, Newsreader); everything else stays in Geist.
 */
const headline = "font-display font-medium tracking-[-0.02em] text-balance text-ink";

/** A page's one big title (its h1). */
export const pageTitle = `${headline} text-[2.5rem] leading-[1.06] sm:text-6xl sm:leading-[1.04]`;

/** A section's title (an h2). */
export const sectionTitle = `${headline} text-[2rem] leading-[1.1] sm:text-[2.625rem]`;

/** A smaller title, for panels and cards that need one (an h2 or h3). */
export const panelTitle = `${headline} text-2xl leading-tight sm:text-[1.75rem]`;

/** The paragraph under a title. */
export const lede = "text-lg leading-8 text-ink-2 sm:text-xl sm:leading-9";
