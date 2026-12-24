import { contactConfig } from "@/config";
import { contactChannels } from "@/contact/channels";
import { DiscordIcon, TelegramIcon } from "./brand-icons";

/** True when at least one chat channel is set up (CON-05). */
export function hasChatChannels(): boolean {
  const { telegram, discord } = contactChannels(contactConfig);
  return Boolean(telegram || discord);
}

/**
 * The Telegram and Discord buttons (CON-05), on the Contact us page and the home page. Each appears
 * only once it is set in the configuration.
 */
export function ChatChannels({ className = "" }: { className?: string }) {
  const { telegram, discord } = contactChannels(contactConfig);
  if (!telegram && !discord) return null;
  return (
    <ul role="list" className={`flex flex-col gap-3 sm:flex-row sm:flex-wrap ${className}`}>
      {telegram && (
        <li>
          <a
            href={telegram.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-12 w-full items-center justify-center gap-3 rounded-full border border-line-strong bg-surface px-6 text-base font-bold text-ink transition-colors hover:border-ink hover:no-underline sm:w-auto"
          >
            <TelegramIcon className="size-6" />
            Message us on Telegram
          </a>
        </li>
      )}
      {discord && (
        <li>
          <a
            href={discord.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-12 w-full items-center justify-center gap-3 rounded-full border border-line-strong bg-surface px-6 text-base font-bold text-ink transition-colors hover:border-ink hover:no-underline sm:w-auto"
          >
            <DiscordIcon className="size-6" />
            Join our Discord server
          </a>
        </li>
      )}
    </ul>
  );
}
