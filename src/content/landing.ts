/*
 * What the home page shows (19 November 2026). Fresh design (1 December 2026), then at the owner's
 * request the same day: a background video in each hero (home, Best platforms, Experts) and the
 * challenge photos back. Videos are in /public/videos, photos in /public/images; where each one
 * comes from is in docs/image-credits.md.
 */

export interface HeroVideo {
  /** For wider screens: 1280 pixels wide, H.264, no sound. */
  src: string;
  /** For phones (up to 640 pixels wide): a lighter 640-pixel copy. */
  srcSmall: string;
  /** A still from the video: shown while it loads, and instead of it for visitors who ask for less motion. */
  poster: string;
}

/**
 * The heroes' background videos (owner's request, 1 December 2026): free Mixkit stock videos,
 * trimmed and compressed. Decoration only (the headline says it all), so they have no descriptions.
 */
export const heroVideos = {
  // A woman working at her laptop by a window: someone doing AI training work at home.
  home: { src: "/videos/hero-home.mp4", srcSmall: "/videos/hero-home-640.mp4", poster: "/videos/hero-home.jpg" },
  // A laptop showing charts: the platform figures.
  platforms: { src: "/videos/hero-platforms.mp4", srcSmall: "/videos/hero-platforms-640.mp4", poster: "/videos/hero-platforms.jpg" },
  // A woman waving on a video call: talking with an expert.
  experts: { src: "/videos/hero-experts.mp4", srcSmall: "/videos/hero-experts-640.mp4", poster: "/videos/hero-experts.jpg" },
} satisfies Record<string, HeroVideo>;

export interface Challenge {
  key: "rejected" | "assessment" | "stump" | "no-work" | "quality" | "field";
  /** For example "/images/challenges/rejected.jpg". */
  src: string;
  alt: string;
  /** Which part of the photo to keep when the card crops it (CSS object-position); centre by default. */
  position?: string;
  title: string;
  text: string;
}

/** "Are you facing these challenges?": one photo of someone struggling per challenge (back at the owner's request, 1 December 2026). */
export const challenges: Challenge[] = [
  {
    key: "rejected",
    src: "/images/challenges/rejected.jpg",
    alt: "A man at a laptop, holding his head in frustration.",
    title: "Your tasks keep getting rejected",
    text: "Reviewers call your work “too easy”, “low effort” or “not challenging enough”, and you can’t tell what they want.",
  },
  {
    key: "assessment",
    src: "/images/challenges/assessment.jpg",
    alt: "A woman at a laptop with her hand on her head, worried.",
    title: "You can’t pass the assessment",
    text: "You failed the qualification test, and there may be only one try left.",
  },
  {
    key: "stump",
    src: "/images/challenges/stump.jpg",
    alt: "A man at his desk late at night, head in his hand, in front of an AI assistant on screen.",
    title: "The model solves everything you write",
    text: "Your problems have to defeat models like Gemini, but they keep getting the answer right.",
  },
  {
    key: "no-work",
    src: "/images/challenges/no-work.jpg",
    alt: "A woman resting her chin on her hand, waiting in front of her laptop.",
    title: "No tasks after onboarding",
    text: "You were accepted, but your dashboard has been empty for weeks.",
  },
  {
    key: "quality",
    src: "/images/challenges/quality.jpg",
    alt: "A stressed woman with both hands on her head.",
    position: "center 20%",
    title: "Your quality score keeps dropping",
    text: "Warnings, lower scores, or the risk of being removed from a project you like.",
  },
  {
    key: "field",
    src: "/images/challenges/field.jpg",
    alt: "A man at a laptop, hand over his mouth, unsure what to do next.",
    title: "Your expertise isn’t paying off",
    text: "You’re a nurse, lawyer, engineer or teacher, but can’t find the projects that need your field.",
  },
];

export interface WhoForPhoto {
  /** For example "/images/who/questions.jpg". */
  src: string;
  alt: string;
  /** Which part of the photo to keep when the card crops it (CSS object-position); centre by default. */
  position?: string;
}

/**
 * "Who is this for?": one photo per situation, in the same order as the situations on the home page
 * (owner's request, 24 December 2026: the cards looked too plain). CC0; sources in docs/image-credits.md.
 */
export const whoForPhotos: WhoForPhoto[] = [
  { src: "/images/who/questions.jpg", alt: "A man writing in a notebook beside his laptop.", position: "70% center" },
  { src: "/images/who/assessment.jpg", alt: "A young man concentrating hard as he writes his answers to a test.", position: "center 15%" },
  { src: "/images/who/complex-problems.jpg", alt: "A man working out a problem on a whiteboard.", position: "75% center" },
];

export interface CollagePhoto {
  /** For example "/images/what/team.jpg". */
  src: string;
  /** Which part of the photo to keep when the tile crops it (CSS object-position); centre by default. */
  position?: string;
}

/**
 * "What we do": the photo collage beside it, in tile order (tall left, two wide on the right, small
 * and wide along the bottom). Owner's request, 24 December 2026: "about 5 images in an attractive
 * way". Decoration only, so no descriptions. CC0 or Mixkit; sources in docs/image-credits.md.
 */
export const whatWeDoPhotos: CollagePhoto[] = [
  { src: "/images/what/together.jpg", position: "32% center" },
  { src: heroVideos.experts.poster, position: "62% 30%" },
  { src: "/images/what/laptop-notes.jpg", position: "center 40%" },
  { src: "/images/what/writing.jpg", position: "68% center" },
  { src: "/images/what/team.jpg", position: "center 45%" },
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
