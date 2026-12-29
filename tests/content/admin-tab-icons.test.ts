import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/** The first fill of an SVG: its background colour. */
const background = (path: string) => readFileSync(new URL(`../../src/app/${path}`, import.meta.url), "utf8").match(/fill="(#[0-9a-f]{6})"/i)?.[1];

describe("admin tab icons (owner's request, 3 December 2026)", () => {
  it("gives the Visitor log, Chats, Accounts and Figures each their own colour, unlike the site's icon", () => {
    const colours = ["icon.svg", "admin/visits/icon.svg", "admin/chats/icon.svg", "admin/accounts/icon.svg", "admin/figures/icon.svg"].map(
      background,
    );
    expect(colours).toEqual(["#fba91e", "#1d4ed8", "#c2410c", "#6d28d9", "#047857"]);
    expect(new Set(colours).size).toBe(5);
  });
});
