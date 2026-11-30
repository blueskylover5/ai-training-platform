import { expertsConfig } from "../config";
import { platforms, type PlatformMark } from "../content/landing";

/*
 * The Experts page's demo profiles (EXP-13, ADR 0010). At the owner's request (30 November 2026)
 * the experts are a fixed set for now: `expertsConfig.perPlatform` for each platform the home page
 * lists, made up by a seeded generator so they never change between builds. They are invented
 * people, labelled "Demo" wherever they appear, and carry no ratings or results, which would be
 * made-up records. Real experts replace them later.
 */

export interface ExpertPlatform {
  slug: string;
  name: string;
  logo: string | null;
}

export interface DemoExpert {
  /** Stable address of the profile, such as "outlier-07"; conversations refer to it. */
  slug: string;
  /** First name and last initial. */
  name: string;
  initials: string;
  platform: ExpertPlatform;
  specialty: string;
  /** Topics from the controlled list of problem tags (design §6). */
  helpsWith: string[];
  languages: string[];
  timeZone: string;
  /** Picks the avatar colour. */
  tone: number;
}

export const platformSlug = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export const expertPlatforms: ExpertPlatform[] = platforms.map((p: PlatformMark) => ({
  slug: platformSlug(p.name),
  name: p.name,
  logo: p.logo,
}));

const firstNames = [
  "Aiko", "Amara", "Ana", "Andrei", "Arjun", "Ayesha", "Bea", "Carlos", "Chen", "Chidi", "Daniel", "Dara",
  "Diego", "Elena", "Emeka", "Fatima", "Felix", "Grace", "Hana", "Hiro", "Ines", "Isaac", "Jae", "Jonas",
  "Kai", "Kemi", "Kenji", "Laila", "Leo", "Lina", "Luca", "Maya", "Mateo", "Mei", "Mina", "Nadia",
  "Naveen", "Nia", "Noah", "Omar", "Priya", "Rafael", "Rania", "Ravi", "Rosa", "Sami", "Sara", "Sean",
  "Sofia", "Tariq", "Tomas", "Uma", "Victor", "Yara", "Yuki", "Zainab", "Zoe", "Ivan", "Lucia", "Theo",
];
const initialsPool = "ABCDEFGHIJKLMNOPRSTVWYZ";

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

const timeZones = [
  "UTC−8", "UTC−7", "UTC−6", "UTC−5", "UTC−3", "UTC+0", "UTC+1", "UTC+2", "UTC+3",
  "UTC+5:30", "UTC+7", "UTC+8", "UTC+9",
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

/** FNV-1a: turns the platform's slug into a seed. */
function seedOf(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function makeExperts(platform: ExpertPlatform, count: number): DemoExpert[] {
  const random = seeded(seedOf(platform.slug));
  const pick = <T,>(items: readonly T[]) => items[Math.floor(random() * items.length)];
  // Different first names within a platform; past the list's length, names repeat with other initials.
  const names = shuffled(firstNames, random);
  return Array.from({ length: count }, (_, i) => {
    const first = names[i % names.length];
    const initial = pick(initialsPool.split(""));
    const languages = ["English", ...shuffled(otherLanguages, random).slice(0, Math.floor(random() * 3))];
    return {
      slug: `${platform.slug}-${String(i + 1).padStart(2, "0")}`,
      name: `${first} ${initial}.`,
      initials: `${first[0]}${initial}`,
      platform,
      specialty: pick(specialties),
      helpsWith: shuffled(problemTags, random).slice(0, 3),
      languages,
      timeZone: pick(timeZones),
      tone: Math.floor(random() * 6),
    };
  });
}

let all: DemoExpert[] | undefined;

/** Every demo expert, platform by platform in the home page's order. */
export function demoExperts(): DemoExpert[] {
  all ??= expertPlatforms.flatMap((p) => makeExperts(p, expertsConfig.perPlatform));
  return all;
}

export function expertsOn(platform: string): DemoExpert[] {
  return demoExperts().filter((e) => e.platform.slug === platform);
}

export function findExpert(slug: string): DemoExpert | null {
  return demoExperts().find((e) => e.slug === slug) ?? null;
}
