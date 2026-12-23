import Link from "next/link";
import type { ReactNode } from "react";
import { pollTiming } from "@/chat/poll-timing";
import { chatConfig } from "@/config";
import type { ComposerSettings } from "./chat-composer";
import type { ChatSettings } from "./chat-thread";
import { pageWidth } from "./page-width";
import { SoundToggle } from "./sound-toggle";

/** The message box's settings (CHT-10), shared by the members' and experts' chat and the admin page. */
export const composerSettings: ComposerSettings = {
  messageMaxChars: chatConfig.messageMaxChars,
  attachmentMaxBytes: chatConfig.attachment.maxBytes,
  shrinkOverBytes: chatConfig.attachment.shrinkOverBytes,
  imageMaxSide: chatConfig.attachment.imageMaxSide,
  imageQuality: chatConfig.attachment.imageQuality,
};

export const chatSettings: ChatSettings = {
  ...composerSettings,
  polling: pollTiming(chatConfig.pollMs),
};

/** The page around a conversation: a back link, then a card with the other person and the chat. */
export function ChatPageShell({ children }: { children: ReactNode }) {
  return (
    <main className="flex-1 bg-tint">
      <div className={`${pageWidth} max-w-4xl py-6 sm:py-10`}>{children}</div>
    </main>
  );
}

export function ChatFrame({
  back,
  avatar,
  title,
  subtitle,
  tag,
  children,
}: {
  back: { href: string; label: string };
  avatar: ReactNode;
  title: string;
  subtitle: ReactNode;
  tag?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <Link href={back.href} className="inline-flex items-center gap-1 text-base font-medium">
        ← {back.label}
      </Link>
      <section aria-labelledby="chat-title" className="mt-4 overflow-hidden rounded-2xl border border-line bg-surface">
        <header className="flex items-center gap-4 border-b border-line px-4 py-4 sm:px-6">
          {avatar}
          <div className="min-w-0 flex-1">
            <h1 id="chat-title" className="flex flex-wrap items-center gap-2 text-xl font-semibold tracking-tight text-ink">
              {title}
              {tag}
            </h1>
            <div className="mt-0.5 text-sm leading-6 text-ink-2">{subtitle}</div>
          </div>
          {/* The chime for new messages (CHT-12). */}
          <SoundToggle className="self-start sm:self-center" />
        </header>
        {children}
      </section>
    </>
  );
}

export function ChatLoading() {
  return <p className="py-16 text-center text-base text-ink-2">Opening the chat…</p>;
}
