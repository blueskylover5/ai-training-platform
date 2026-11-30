import Link from "next/link";
import type { ReactNode } from "react";
import { chatConfig } from "@/config";
import type { ChatSettings } from "./chat-thread";
import { pageWidth } from "./page-width";

export const chatSettings: ChatSettings = {
  pollMs: chatConfig.pollMs,
  hiddenPollMs: chatConfig.hiddenPollMs,
  messageMaxChars: chatConfig.messageMaxChars,
};

/** The page around a conversation: a back link, then a card with the other person and the chat. */
export function ChatPageShell({ children }: { children: ReactNode }) {
  return (
    <main className="flex-1 bg-linear-to-b from-brand-wash to-page">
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
      <section aria-labelledby="chat-title" className="mt-4 overflow-hidden rounded-3xl border border-line bg-surface shadow-sm">
        <header className="flex items-center gap-4 border-b border-line px-4 py-4 sm:px-6">
          {avatar}
          <div className="min-w-0 flex-1">
            <h1 id="chat-title" className="flex flex-wrap items-center gap-2 text-xl font-bold tracking-tight text-ink">
              {title}
              {tag}
            </h1>
            <div className="mt-0.5 text-sm leading-6 text-ink-2">{subtitle}</div>
          </div>
        </header>
        {children}
      </section>
    </>
  );
}

/** Initials for a member's name, for the avatar experts see. */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? [words[0], words.at(-1)!] : words;
  return letters.map((w) => Array.from(w)[0]?.toUpperCase() ?? "").join("") || "?";
}

export function ChatLoading() {
  return <p className="py-16 text-center text-base text-ink-2">Opening the chat…</p>;
}
