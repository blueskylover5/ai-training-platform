import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { platforms } from "../../src/content/landing";
import { demoExperts, findExpert, problemTags } from "../../src/experts/demo";

describe("demo experts: one per platform (EXP-13)", () => {
  it("has one expert for each of 50 platforms, the home page's 12 included", () => {
    const experts = demoExperts();
    expect(experts).toHaveLength(50);
    const names = experts.map((e) => e.platform.name);
    expect(new Set(names).size).toBe(50);
    for (const p of platforms) expect(names).toContain(p.name);
  });

  it("lists them A to Z by platform name", () => {
    const names = demoExperts().map((e) => e.platform.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" })));
    expect(names[0]).toBe("AfterQuery");
  });

  it("gives each expert the platform's own address, as the home page's platforms already had", () => {
    expect(findExpert("outlier")?.platform.name).toBe("Outlier");
    expect(findExpert("welo-data")?.platform.name).toBe("Welo Data");
    expect(findExpert("superannotate-sme")?.platform.name).toBe("SuperAnnotate (SME)");
    expect(findExpert("outlier-07")).toBeNull();
    const slugs = demoExperts().map((e) => e.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("names no one: each expert is called after their platform, with listed topics only", () => {
    expect(findExpert("outlier")).toBe(findExpert("outlier"));
    expect(findExpert("afterquery")?.title).toBe("AfterQuery expert");
    for (const expert of demoExperts()) {
      expect(expert.title).toBe(`${expert.platform.name} expert`);
      expect(expert).not.toHaveProperty("name");
      expect(expert.helpsWith).toHaveLength(3);
      for (const tag of expert.helpsWith) expect(problemTags).toContain(tag);
      expect(expert.languages[0]).toBe("English");
    }
  });
});

describe("demo experts: platform logos, no time zone (owner's request, 1 December 2026)", () => {
  it("shows the platform's own logo for 46 of the 50, each a file in /public", () => {
    const withLogo = demoExperts().filter((e) => e.platform.logo);
    expect(withLogo).toHaveLength(46);
    for (const { platform } of withLogo) {
      expect(platform.logo).toMatch(/^\/images\/platforms\/[a-z0-9-]+\.png$/);
      expect(existsSync(new URL(`../../public${platform.logo}`, import.meta.url)), `missing ${platform.logo}`).toBe(true);
    }
    // The home page's platforms keep the logo the home page shows.
    for (const p of platforms) expect(demoExperts().find((e) => e.platform.name === p.name)?.platform.logo).toBe(p.logo);
  });

  it("keeps the placeholder icon where we have no logo we could confirm", () => {
    const without = demoExperts().filter((e) => !e.platform.logo).map((e) => e.platform.name);
    expect(without).toEqual(["Fleet AI", "Lifted (Upwork)", "Pasiflora AI", "Sigma AI"]);
  });

  it("no longer has a time zone, and keeps every other detail as it was", () => {
    for (const expert of demoExperts()) expect(expert).not.toHaveProperty("timeZone");
    // Fixed by the seeded generator: dropping the time zone mustn't reshuffle anyone's details.
    expect(findExpert("afterquery")).toMatchObject({ specialty: "Physics, chemistry and biology", languages: ["English"] });
    expect(findExpert("alignerr")).toMatchObject({ specialty: "Prompt writing and red-teaming", languages: ["English", "Japanese", "Mandarin"] });
  });
});
