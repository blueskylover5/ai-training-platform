import { platforms } from "../content/landing";

/*
 * The Experts page's demo profiles (EXP-13, ADR 0010). At the owner's request (30 November 2026)
 * there is one expert for each of 50 AI training platforms, all on one page. For now they are a
 * fixed set of invented people, made by a seeded generator so they never change between builds,
 * labelled "Demo" wherever they appear, and with no ratings or results, which would be made-up
 * records. Real experts replace them later.
 */

export interface ExpertPlatform {
  slug: string;
  name: string;
}

export interface DemoExpert {
  /** Stable address of the profile: the platform's, such as "outlier". Conversations refer to it. */
  slug: string;
  /** First name and last initial. */
  name: string;
  platform: ExpertPlatform;
  specialty: string;
  /** Topics from the controlled list of problem tags (design §6). */
  helpsWith: string[];
  languages: string[];
  timeZone: string;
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
  // A different first name for every expert.
  const names = shuffled(firstNames, random);
  return platformNames.map((platformName, i) => {
    const platform = { slug: platformSlug(platformName), name: platformName };
    return {
      slug: platform.slug,
      name: `${names[i]} ${pick(initialsPool.split(""))}.`,
      platform,
      specialty: pick(specialties),
      helpsWith: shuffled(problemTags, random).slice(0, 3),
      languages: ["English", ...shuffled(otherLanguages, random).slice(0, Math.floor(random() * 3))],
      timeZone: pick(timeZones),
      tone: Math.floor(random() * 6),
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
