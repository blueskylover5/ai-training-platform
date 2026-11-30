import { describe, expect, it } from "vitest";
import { expertsConfig } from "../../src/config";
import { platforms } from "../../src/content/landing";
import { demoExperts, expertPlatforms, expertsOn, findExpert, problemTags } from "../../src/experts/demo";

describe("demo experts (EXP-13)", () => {
  it("has 50 experts for each platform the home page lists, in the same order", () => {
    expect(expertsConfig.perPlatform).toBe(50);
    expect(expertPlatforms.map((p) => p.name)).toEqual(platforms.map((p) => p.name));
    for (const platform of expertPlatforms) {
      expect(expertsOn(platform.slug)).toHaveLength(50);
    }
    expect(demoExperts()).toHaveLength(platforms.length * 50);
  });

  it("gives every expert a unique, readable address", () => {
    const slugs = demoExperts().map((e) => e.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(expertPlatforms.map((p) => p.slug)).toContain("welo-data");
    expect(slugs).toContain("outlier-07");
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9-]+-\d{2}$/);
  });

  it("makes the same people every time, so links and conversations keep pointing at them", () => {
    const expert = findExpert("outlier-07");
    expect(expert).not.toBeNull();
    // Built again from scratch would give the same profile; the generator is seeded by the platform.
    expect(findExpert("outlier-07")).toBe(expert);
    expect(expert?.platform.name).toBe("Outlier");
    expect(expert?.name).toMatch(/^\S+ [A-Z]\.$/);
    expect(findExpert("no-such-expert")).toBeNull();
  });

  it("uses different first names within a platform and only listed help topics", () => {
    for (const platform of expertPlatforms) {
      const firstNames = expertsOn(platform.slug).map((e) => e.name.split(" ")[0]);
      expect(new Set(firstNames).size).toBe(firstNames.length);
    }
    for (const expert of demoExperts()) {
      expect(expert.helpsWith).toHaveLength(3);
      for (const tag of expert.helpsWith) expect(problemTags).toContain(tag);
      expect(expert.languages[0]).toBe("English");
      expect(expert.initials).toMatch(/^[A-Z]{2}$/);
    }
  });
});
