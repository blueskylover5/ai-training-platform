/*
 * What the home page shows (19 November 2026). Since the fresh design of 1 December 2026 (owner's
 * request) the home page has no photos: the hero slideshow and the stock photos of people at
 * laptops are gone, and each challenge has a drawn icon instead (see src/app/page.tsx).
 * Platform logos are in /public/images/platforms; where they come from is in docs/image-credits.md.
 */

export interface Challenge {
  /** Also picks the challenge's icon on the home page. */
  key: "rejected" | "assessment" | "stump" | "no-work" | "quality" | "field";
  title: string;
  text: string;
}

/** "Are you facing these challenges?" */
export const challenges: Challenge[] = [
  {
    key: "rejected",
    title: "Your tasks keep getting rejected",
    text: "Reviewers call your work “too easy”, “low effort” or “not challenging enough”, and you can’t tell what they want.",
  },
  {
    key: "assessment",
    title: "You can’t pass the assessment",
    text: "You failed the qualification test, and there may be only one try left.",
  },
  {
    key: "stump",
    title: "The model solves everything you write",
    text: "Your problems have to defeat models like Gemini, but they keep getting the answer right.",
  },
  {
    key: "no-work",
    title: "No tasks after onboarding",
    text: "You were accepted, but your dashboard has been empty for weeks.",
  },
  {
    key: "quality",
    title: "Your quality score keeps dropping",
    text: "Warnings, lower scores, or the risk of being removed from a project you like.",
  },
  {
    key: "field",
    title: "Your expertise isn’t paying off",
    text: "You’re a nurse, lawyer, engineer or teacher, but can’t find the projects that need your field.",
  },
];

export interface PlatformMark {
  name: string;
  /**
   * The platform's own site icon (the one browsers show in the tab), redrawn as a 128 × 128 PNG; null
   * shows the first letter instead. Shown beside the name.
   */
  logo: string | null;
}

/**
 * Platforms we help with. Names and logos belong to their owners; showing them doesn't mean they
 * endorse us. No links: we never link to hiring platforms directly (AITraining.jobs agreement).
 */
export const platforms: PlatformMark[] = [
  { name: "AfterQuery", logo: "/images/platforms/afterquery.png" },
  { name: "Handshake", logo: "/images/platforms/handshake.png" },
  { name: "Alignedhq", logo: "/images/platforms/alignedhq.png" },
  { name: "Alignerr", logo: "/images/platforms/alignerr.png" },
  { name: "Outlier", logo: "/images/platforms/outlier.png" },
  { name: "Mercor", logo: "/images/platforms/mercor.png" },
  { name: "micro1", logo: "/images/platforms/micro1.png" },
  { name: "DataAnnotation", logo: "/images/platforms/dataannotation.png" },
  { name: "Turing", logo: "/images/platforms/turing.png" },
  { name: "Invisible", logo: "/images/platforms/invisible.png" },
  { name: "Prolific", logo: "/images/platforms/prolific.png" },
  { name: "Welo Data", logo: "/images/platforms/welo-data.png" },
];

/**
 * The platforms the home page hero names when it asks visitors whether they work on any of them
 * (owner's request, 21 November 2026). Each must be in `platforms`, which supplies its logo.
 */
export const heroPlatformNames = ["AfterQuery", "Outlier", "Handshake", "DataAnnotation"] as const;

/**
 * The icon we have for a platform as AITraining.jobs names it, or null. The data may add words after
 * our name ("Handshake AI", "Outlier (Scale AI)"), so a name that starts with ours, followed by a
 * space or "(", also counts. Used by the Best platforms page's top picks.
 */
export function platformLogo(name: string): string | null {
  const theirs = name.trim().toLowerCase();
  const match = platforms.find((p) => {
    const ours = p.name.toLowerCase();
    return theirs === ours || (theirs.startsWith(ours) && /^[\s(]/.test(theirs.slice(ours.length)));
  });
  return match?.logo ?? null;
}
