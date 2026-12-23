import { describe, expect, it } from "vitest";
import { bigEmojiCount, emojiGroups, stickers } from "../../src/app/_components/emoji";

describe("stickers (CHT-11)", () => {
  it("offers 24 different stickers, each a single emoji with a name for screen readers", () => {
    expect(stickers).toHaveLength(24);
    expect(new Set(stickers.map(([sticker]) => sticker)).size).toBe(24);
    for (const [sticker, name] of stickers) {
      expect(bigEmojiCount(sticker)).toBe(1);
      expect(name).toMatch(/^[a-z][a-z -]+$/);
    }
  });

  it("shows a sticker, or a message of only 1 to 3 emoji, large", () => {
    expect(bigEmojiCount("😂")).toBe(1);
    expect(bigEmojiCount("  ❤️ ")).toBe(1);
    expect(bigEmojiCount("👍🏽")).toBe(1); // with a skin tone
    expect(bigEmojiCount("👨‍👩‍👧")).toBe(1); // a family, joined into one
    expect(bigEmojiCount("🇯🇵")).toBe(1); // a flag
    expect(bigEmojiCount("1️⃣")).toBe(1); // a keycap
    expect(bigEmojiCount("😂😂")).toBe(2);
    expect(bigEmojiCount("🎉 🙏 🔥")).toBe(3);
  });

  it("keeps everything else in a normal bubble", () => {
    expect(bigEmojiCount("")).toBe(0);
    expect(bigEmojiCount("   ")).toBe(0);
    expect(bigEmojiCount("😂😂😂😂")).toBe(0); // more than 3
    expect(bigEmojiCount("Thanks 👍")).toBe(0);
    expect(bigEmojiCount("👍!")).toBe(0);
    expect(bigEmojiCount("1")).toBe(0);
    expect(bigEmojiCount("#")).toBe(0);
    expect(bigEmojiCount(":)")).toBe(0);
  });

  it("every emoji in the Emoji panel would show large on its own too", () => {
    for (const [emoji] of emojiGroups.flatMap((g) => g.emoji)) expect(bigEmojiCount(emoji)).toBe(1);
  });
});
