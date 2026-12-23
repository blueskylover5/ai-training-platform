/*
 * CON-05: which chat channels the contact section shows. A channel appears only once it is set in
 * `contactConfig` and the value has the right shape; otherwise it stays hidden.
 */

export interface ChannelSettings {
  telegramUrl: string | null;
  /** An invite link to the team's Discord server (since 24 December 2026). */
  discordInviteUrl: string | null;
}

export interface ContactChannels {
  telegram: { href: string } | null;
  discord: { href: string } | null;
}

/** A public username (5 to 32 characters) or an invite link (`+code` or `joinchat/code`). */
const telegramLink = /^https:\/\/t\.me\/(?:[A-Za-z0-9_]{5,32}|\+[A-Za-z0-9_-]+|joinchat\/[A-Za-z0-9_-]+)$/;
/** A Discord server invite: discord.gg/<code> or discord.com/invite/<code>. */
const discordInvite = /^https:\/\/(?:discord\.gg|discord\.com\/invite)\/[A-Za-z0-9-]{2,32}$/;

export function contactChannels(settings: ChannelSettings): ContactChannels {
  const telegramUrl = settings.telegramUrl?.trim() ?? "";
  const discordUrl = settings.discordInviteUrl?.trim() ?? "";
  return {
    telegram: telegramLink.test(telegramUrl) ? { href: telegramUrl } : null,
    discord: discordInvite.test(discordUrl) ? { href: discordUrl } : null,
  };
}
