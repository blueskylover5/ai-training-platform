import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { challenges, heroPlatformNames, platformLogo, platforms } from "../../src/content/landing";

/** An image path must be under /images and the file must be in /public, so a typo never ships a broken picture. */
function expectImage(src: string | null) {
  if (src === null) return;
  expect(src).toMatch(/^\/images\/[a-z0-9/_-]+\.(jpe?g|png|webp|avif|svg)$/);
  expect(existsSync(new URL(`../../public${src}`, import.meta.url)), `missing file public${src}`).toBe(true);
}

describe("home page content (19 November 2026)", () => {
  it("gives every challenge a title and a line; no photos since the fresh design (1 December 2026)", () => {
    for (const challenge of challenges) {
      expect(challenge.title.trim()).not.toBe("");
      expect(challenge.text.trim()).not.toBe("");
      expect(Object.keys(challenge).sort()).toEqual(["key", "text", "title"]);
    }
    expect(new Set(challenges.map((c) => c.key)).size).toBe(challenges.length);
  });

  it("lists each platform once, with its logo file when there is one", () => {
    expect(new Set(platforms.map((p) => p.name.toLowerCase())).size).toBe(platforms.length);
    for (const platform of platforms) expectImage(platform.logo);
  });

  it("names hero platforms from the platform list, so each has its logo", () => {
    expect(heroPlatformNames).toEqual(["AfterQuery", "Outlier", "Handshake", "DataAnnotation"]);
    for (const name of heroPlatformNames) {
      const platform = platforms.find((p) => p.name === name);
      expect(platform, `${name} is not in the platform list`).toBeDefined();
      expect(platform?.logo).not.toBeNull();
    }
  });
});

describe("platform icons for the Best platforms page", () => {
  it("finds our icon for the names AITraining.jobs uses, and nothing for platforms we have no icon for", () => {
    expect(platformLogo("Invisible")).toBe("/images/platforms/invisible.png");
    expect(platformLogo("Handshake AI")).toBe("/images/platforms/handshake.png");
    expect(platformLogo("Outlier (Scale AI)")).toBe("/images/platforms/outlier.png");
    expect(platformLogo("afterquery")).toBe("/images/platforms/afterquery.png");
    expect(platformLogo("RemoExperts")).toBeNull();
    // A longer word that merely starts with a name we know is a different platform.
    expect(platformLogo("Invisibleco")).toBeNull();
    expect(platformLogo("Aligned Labs")).toBeNull();
  });
});
