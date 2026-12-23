import { describe, expect, it } from "vitest";
import { contactChannels, type ChannelSettings } from "../../src/contact/channels";
import { contactConfig } from "../../src/config";

const none: ChannelSettings = { telegramUrl: null, discordInviteUrl: null };
const withTelegram = (telegramUrl: string | null): ChannelSettings => ({ ...none, telegramUrl });
const withDiscord = (discordInviteUrl: string | null): ChannelSettings => ({ ...none, discordInviteUrl });

describe("contactChannels (CON-05)", () => {
  it("hides every channel that is not set", () => {
    expect(contactChannels(none)).toEqual({ telegram: null, discord: null });
    expect(contactChannels({ telegramUrl: "  ", discordInviteUrl: "" })).toEqual({ telegram: null, discord: null });
  });

  it("shows Telegram for a public username or an invite link", () => {
    for (const href of [
      "https://t.me/yetotensei",
      "https://t.me/+AbCdEf123_-x",
      "https://t.me/joinchat/AbCdEf123",
    ]) {
      expect(contactChannels(withTelegram(href)).telegram).toEqual({ href });
    }
  });

  it("hides Telegram links that are not t.me over https", () => {
    for (const href of [
      "http://t.me/yetotensei",
      "https://t.me.example.com/yetotensei",
      "https://example.com/?u=https://t.me/x",
      "javascript:alert(1)",
      "https://t.me/abc",
      "@yetotensei",
    ]) {
      expect(contactChannels(withTelegram(href)).telegram).toBeNull();
    }
  });

  it("shows Discord for a server invite link", () => {
    for (const href of ["https://discord.gg/ggNPMe9kF", "https://discord.com/invite/ggNPMe9kF", "https://discord.gg/ai-solvers"]) {
      expect(contactChannels(withDiscord(href)).discord).toEqual({ href });
    }
    expect(contactChannels(withDiscord("  https://discord.gg/ggNPMe9kF ")).discord).toEqual({ href: "https://discord.gg/ggNPMe9kF" });
  });

  it("hides Discord links that are not server invites over https", () => {
    for (const href of [
      "http://discord.gg/ggNPMe9kF",
      "https://discord.gg.example.com/ggNPMe9kF",
      "https://example.com/?u=https://discord.gg/x",
      "https://discord.com/users/123456789012345678",
      "https://discord.gg/",
      "https://discord.gg/abc?x=<b>",
      "javascript:alert(1)",
      "sina2949",
    ]) {
      expect(contactChannels(withDiscord(href)).discord).toBeNull();
    }
  });

  it("shows both configured channels: the Telegram account (exception to SEC-03, #3) and the team's Discord server", () => {
    const channels = contactChannels(contactConfig);
    expect(channels.telegram).toEqual({ href: "https://t.me/yetotensei" });
    expect(channels.discord).toEqual({ href: "https://discord.gg/ggNPMe9kF" });
  });
});
