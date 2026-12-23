/*
 * Headline styles (fresh design, owner's request of 1 December 2026): page and section titles are
 * set in the editorial serif (--font-display, Newsreader); everything else stays in Geist.
 */
const headline = "font-display font-medium tracking-[-0.02em] text-balance";
const bigTitle = "text-[2.5rem] leading-[1.06] sm:text-6xl sm:leading-[1.04]";

/** A page's one big title (its h1). */
export const pageTitle = `${headline} ${bigTitle} text-ink`;

/** The same, in white, over a hero's background video. */
export const heroTitle = `${headline} ${bigTitle} text-white`;

/** A section's title (an h2). */
export const sectionTitle = `${headline} text-[2rem] leading-[1.1] text-ink sm:text-[2.625rem]`;

/** The same, in white, on a dark panel. */
export const sectionTitleOnDark = `${headline} text-[2rem] leading-[1.1] text-white sm:text-[2.625rem]`;

/** A smaller title, for panels and cards that need one (an h2 or h3). */
export const panelTitle = `${headline} text-2xl leading-tight text-ink sm:text-[1.75rem]`;

/** The paragraph under a title. */
export const lede = "text-lg leading-8 text-ink-2 sm:text-xl sm:leading-9";

/** The same, over a hero's background video. */
export const heroLede = "text-lg leading-8 text-white/85 sm:text-xl sm:leading-9";
