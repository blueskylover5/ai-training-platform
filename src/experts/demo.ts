import { platforms } from "../content/landing";

/*
 * The Experts page's demo profiles (EXP-13, ADR 0010). At the owner's request (30 November 2026)
 * there is one expert for each of 50 AI training platforms, all on one page. Experts have no names
 * on the site (owner's request, 1 December 2026): each is "the <platform> expert". For now the
 * profiles are a fixed demo set, made by a seeded generator so they never change between builds,
 * labelled "Demo" wherever they appear, and with no ratings or results, which would be made-up
 * records. The admin gives each expert a login (ACC-08).
 */

export interface ExpertPlatform {
  slug: string;
  name: string;
  /**
   * The platform's own site icon as a 128 × 128 PNG in /public/images/platforms (owner's request,
   * 1 December 2026), or null where we have none: the placeholder icon shows instead.
   */
  logo: string | null;
}

export interface DemoExpert {
  /** Stable address of the profile: the platform's, such as "outlier". Conversations refer to it. */
  slug: string;
  /** How the site names the expert: "AfterQuery expert". Experts have no personal names on the site. */
  title: string;
  platform: ExpertPlatform;
  specialty: string;
  /** Topics from the controlled list of problem tags (design §6). */
  helpsWith: string[];
  languages: string[];
  /** Picks the colour of the placeholder icon. */
  tone: number;
}

export const platformSlug = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/**
 * The next platforms by open roles in the AITraining.jobs open data of 9 November 2026 (their
 * names as published there), after the 12 the home page lists. Fixed, so profile addresses and
 * conversations stay put when the live figures change.
 */
const morePlatforms = [
  "SuperAnnotate (SME)", "Anyone AI", "RWS TrainAI Community", "Rise Data Labs", "Mindrift", "Sigma AI",
  "Braintrust", "Perle Labs", "TELUS Digital AI", "Volga Partners", "Claru", "Weekday", "Lifted (Upwork)",
  "Babel Audio", "Appen", "Sovrano AI", "TransPerfect DataForce", "RemoExperts", "Innodata", "OpenTrain AI",
  "Terac", "Vetto", "OneForma", "iMerit", "Surge AI", "Scale AI Human Frontier Collective", "DATAmundi",
  "Shaip (Collaborate by Shaip)", "xAI (SpaceXAI)", "Pasiflora AI", "Elsevier Health", "Cohere", "Pila8",
  "RealTrainAI", "Remotasks", "Sama", "Mistral AI", "Fleet AI",
];

/** The 50 platforms with an expert: the home page's 12 (same names and addresses as there) first. */
const platformNames = [...platforms.map((p) => p.name), ...morePlatforms];

/**
 * Platforms beyond the home page's 12 whose own site icon we have, saved as /images/platforms/<address>.png
 * (1 December 2026; sources in docs/image-credits.md). Not here, so with the placeholder icon: Sigma AI
 * (its site has no icon), and Lifted (Upwork), Pasiflora AI and Fleet AI (we couldn't confirm their sites).
 */
const moreLogos = new Set([
  "anyone-ai", "appen", "babel-audio", "braintrust", "claru", "cohere", "datamundi", "elsevier-health", "imerit",
  "innodata", "mindrift", "mistral-ai", "oneforma", "opentrain-ai", "perle-labs", "pila8", "realtrainai",
  "remoexperts", "remotasks", "rise-data-labs", "rws-trainai-community", "sama", "scale-ai-human-frontier-collective",
  "shaip-collaborate-by-shaip", "sovrano-ai", "superannotate-sme", "surge-ai", "telus-digital-ai", "terac",
  "transperfect-dataforce", "vetto", "volga-partners", "weekday", "xai-spacexai",
]);

/** The platform's icon: the home page's own for its 12, then the ones listed above. */
function logoOf(name: string, slug: string): string | null {
  const home = platforms.find((p) => p.name === name);
  if (home) return home.logo;
  return moreLogos.has(slug) ? `/images/platforms/${slug}.png` : null;
}


const specialties = [
  "Coding and code review",
  "Math and reasoning",
  "Writing and editing",
  "Medicine and health",
  "Law and policy",
  "Finance and accounting",
  "Physics, chemistry and biology",
  "Languages and translation",
  "Data labelling and quality checks",
  "Audio and voice",
  "Images and video",
  "Prompt writing and red-teaming",
];

/** The controlled list of problem tags (design §6). */
export const problemTags = [
  "Getting accepted",
  "Assessment preparation",
  "Skills",
  "Tools and setup",
  "Work habits",
  "Payments and taxes",
  "Scams and safety",
  "Career",
];

const otherLanguages = [
  "Spanish", "Portuguese", "French", "German", "Hindi", "Japanese", "Arabic", "Tagalog",
  "Indonesian", "Swahili", "Polish", "Turkish", "Korean", "Mandarin", "Italian", "Vietnamese",
];

/** A small, fast seeded random number generator (mulberry32), so every build makes the same people. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function makeExperts(): DemoExpert[] {
  const random = seeded(20261130);
  const pick = <T,>(items: readonly T[]) => items[Math.floor(random() * items.length)];
  return platformNames.map((platformName) => {
    const slug = platformSlug(platformName);
    // Drawn in this order, so every build makes the same details.
    const specialty = pick(specialties);
    const helpsWith = shuffled(problemTags, random).slice(0, 3);
    const languages = ["English", ...shuffled(otherLanguages, random).slice(0, Math.floor(random() * 3))];
    // The time zone was drawn here; it is no longer shown (owner's request, 1 December 2026). The
    // draw stays so every expert's other details stay as they were.
    random();
    const tone = Math.floor(random() * 6);
    return {
      slug,
      title: `${platformName} expert`,
      platform: { slug, name: platformName, logo: logoOf(platformName, slug) },
      specialty,
      helpsWith,
      languages,
      tone,
    };
  });
}

let all: DemoExpert[] | undefined;

/** Every demo expert, one per platform, A to Z by platform name. */
export function demoExperts(): DemoExpert[] {
  all ??= makeExperts().sort((a, b) => a.platform.name.localeCompare(b.platform.name, "en", { sensitivity: "base" }));
  return all;
}

export function findExpert(slug: string): DemoExpert | null {
  return demoExperts().find((e) => e.slug === slug) ?? null;
}
