/*
 * Headline styles. Template style (owner's request, 24 December 2026): heavy geometric sans
 * headlines (DM Sans), tight letter spacing; a headline can set some of its words in `thinWords`
 * for the template's mix of bold and light. Small orange labels over titles are <Eyebrow>.
 */
const headline = "font-display font-extrabold tracking-[-0.035em] text-balance";
const bigTitle = "text-[2.625rem] leading-[1.04] sm:text-6xl sm:leading-[1.02]";

/** A page's one big title (its h1). */
export const pageTitle = `${headline} ${bigTitle} text-ink`;

/** The same, in white, on a hero's dark background. */
export const heroTitle = `${headline} ${bigTitle} text-white`;

/** A section's title (an h2). */
export const sectionTitle = `${headline} text-[2.125rem] leading-[1.08] text-ink sm:text-5xl sm:leading-[1.05]`;

/** The same, in white, on a dark panel. */
export const sectionTitleOnDark = `${headline} text-[2.125rem] leading-[1.08] text-white sm:text-5xl sm:leading-[1.05]`;

/** A smaller title, for panels and cards that need one (an h2 or h3). */
export const panelTitle = "font-display text-2xl font-bold leading-tight tracking-[-0.02em] text-ink sm:text-[1.75rem]";

/** Words inside a headline set light, for the template's bold-and-light headlines. */
export const thinWords = "font-light tracking-[-0.02em]";

/** The paragraph under a title. */
export const lede = "text-lg leading-8 text-ink-2 sm:text-xl sm:leading-9";

/** The same, on a hero's dark background. */
export const heroLede = "text-lg leading-8 text-white/75 sm:text-xl sm:leading-9";
