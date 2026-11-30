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
