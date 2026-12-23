import Link from "next/link";
import type { ReactNode } from "react";
import { pollTiming } from "@/chat/poll-timing";
import { chatConfig } from "@/config";
import { Ambient } from "./ambient";
import type { ComposerSettings } from "./chat-composer";
import { ChatScreen } from "./chat-screen";
import type { ChatSettings } from "./chat-thread";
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
  groupWithinMs: chatConfig.groupWithinMs,
};

/**
 * The page around a conversation. On a phone the chat covers it completely; on wider screens the
 * chat is a card over the slowly moving background (owner's request, 24 December 2026).
 */
export function ChatPageShell({ children }: { children: ReactNode }) {
  return (
    // Only wider screens get their own layer: on a phone the chat must sit above the site header.
    <main className="relative flex-1 overflow-hidden bg-tint sm:isolate">
      <Ambient className="hidden sm:block" />
      <div className="mx-auto w-full max-w-3xl sm:px-6 sm:py-8">{children}</div>
    </main>
  );
}

/**
 * A conversation's screen, like a messenger app's: a slim bar with a back arrow, the other side's
 * picture and name, and the sound switch (CHT-12); then the messages and the message box.
 */
export function ChatFrame({
  back,
  avatar,
  title,
  subtitle,
  children,
}: {
  back: { href: string; label: string };
  avatar: ReactNode;
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
}) {
  return (
    <ChatScreen>
      <header className="relative z-10 flex shrink-0 items-center gap-2 border-b border-line bg-surface/95 px-1.5 pt-[max(0.375rem,env(safe-area-inset-top))] pb-1.5 backdrop-blur sm:gap-3 sm:px-4 sm:py-3">
        <Link
          href={back.href}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-ink transition-colors hover:bg-tint hover:no-underline focus-visible:outline-2 focus-visible:outline-brand sm:size-10"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 5l-7 7 7 7" />
          </svg>
          <span className="sr-only">Back to {back.label}</span>
        </Link>
        {avatar}
        <div className="min-w-0 flex-1 pl-0.5">
          <h1 id="chat-title" className="truncate text-[1.0625rem] leading-6 font-semibold tracking-tight text-ink">
            {title}
          </h1>
          {subtitle && <p className="truncate text-xs leading-4 text-ink-3">{subtitle}</p>}
        </div>
        {/* The chime for new messages (CHT-12). */}
        <SoundToggle compact />
      </header>
      {children}
    </ChatScreen>
  );
}

export function ChatLoading() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface sm:static sm:h-[min(calc(100dvh-8.5rem),54rem)] sm:rounded-[1.75rem] sm:border sm:border-line">
      <p className="flex items-center gap-3 text-base text-ink-2">
        <span aria-hidden="true" className="size-5 animate-spin rounded-full border-2 border-brand/25 border-t-brand" />
        Opening the chat…
      </p>
    </div>
  );
}
