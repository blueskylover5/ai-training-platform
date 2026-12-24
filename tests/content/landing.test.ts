import { existsSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { heroVideoConfig } from "../../src/config";
import { challenges, heroPlatformNames, heroVideos, platformLogo, platforms, whatWeDoPhotos, whoForPhotos } from "../../src/content/landing";

/** An image path must be under /images (or /videos, for a video's still) and the file must be in /public, so a typo never ships a broken picture. */
function expectImage(src: string | null) {
  if (src === null) return;
  expect(src).toMatch(/^\/(images|videos)\/[a-z0-9/_-]+\.(jpe?g|png|webp|avif|svg)$/);
  expect(existsSync(new URL(`../../public${src}`, import.meta.url)), `missing file public${src}`).toBe(true);
}

describe("home page content (19 November 2026)", () => {
  it("gives every challenge a title, a line, and a photo with a description (back on 1 December 2026)", () => {
    for (const challenge of challenges) {
      expect(challenge.title.trim()).not.toBe("");
      expect(challenge.text.trim()).not.toBe("");
      expect(challenge.alt.trim().length).toBeGreaterThan(10);
      expectImage(challenge.src);
    }
    expect(new Set(challenges.map((c) => c.src)).size).toBe(challenges.length);
    expect(new Set(challenges.map((c) => c.key)).size).toBe(challenges.length);
  });

  it("gives each \"Who is this for?\" situation its own photo (24 December 2026)", () => {
    expect(whoForPhotos).toHaveLength(3);
    for (const photo of whoForPhotos) {
      expect(photo.alt.trim().length).toBeGreaterThan(10);
      expectImage(photo.src);
    }
    expect(new Set([...whoForPhotos, ...challenges].map((p) => p.src)).size).toBe(whoForPhotos.length + challenges.length);
  });

  it("fills the \"What we do\" collage with five different photos, all in /public (24 December 2026)", () => {
    expect(whatWeDoPhotos).toHaveLength(5);
    for (const photo of whatWeDoPhotos) expectImage(photo.src);
    expect(new Set(whatWeDoPhotos.map((p) => p.src)).size).toBe(5);
  });

  it("has a background video for each hero, with a phone copy and a still, all in /public", () => {
    expect(Object.keys(heroVideos).sort()).toEqual(["experts", "home", "platforms"]);
    for (const video of Object.values(heroVideos)) {
      for (const path of [video.src, video.srcSmall]) {
        expect(path).toMatch(/^\/videos\/[a-z0-9-]+\.mp4$/);
        expect(existsSync(new URL(`../../public${path}`, import.meta.url)), `missing file public${path}`).toBe(true);
      }
      expect(video.srcSmall).not.toBe(video.src);
      expectImage(video.poster);
    }
  });

  it("keeps each hero video small enough for a fast first view", () => {
    for (const video of Object.values(heroVideos)) {
      expect(statSync(new URL(`../../public${video.src}`, import.meta.url)).size).toBeLessThan(heroVideoConfig.maxBytes);
      expect(statSync(new URL(`../../public${video.srcSmall}`, import.meta.url)).size).toBeLessThan(heroVideoConfig.maxBytesSmall);
    }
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
