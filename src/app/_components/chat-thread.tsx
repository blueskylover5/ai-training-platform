"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import type { ChatMessage, Side } from "@/chat/conversations";
import type { PollTiming } from "@/chat/polling";
import { ChatComposer, type ComposerHandle, type ComposerSettings } from "./chat-composer";
import { MessageContent } from "./chat-message";
import { announceUnreadChange, usePolling } from "./live-updates";
import { delay } from "./motion";

/** The settings the chat needs, passed in so server-only configuration never reaches the browser. */
export interface ChatSettings extends ComposerSettings {
  polling: PollTiming;
  /** Messages from one side this close together sit in one group, with one picture and one time. */
  groupWithinMs: number;
}

export interface ChatThreadProps {
  /** Null until a member's first message creates the conversation. */
  conversationId: number | null;
  /** Where a member's first message goes. */
  expertSlug: string | null;
  side: Side;
  initial: ChatMessage[];
  otherName: string;
  /** A small picture of the other side, shown by the first message of each of their groups. */
  otherAvatar?: ReactNode;
  /** First messages to offer, one tap away, while the conversation is empty. */
  suggestions?: string[];
  settings: ChatSettings;
}

/** True only in the browser, so times show in the reader's own time zone without a hydration mismatch. */
const noSubscribe = () => () => {};
const useInBrowser = () => useSyncExternalStore(noSubscribe, () => true, () => false);

const timeFormat = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
const dayFormat = new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long" });

/** "Today", "Yesterday", or the date, for the label over each day's messages. */
function dayLabel(at: Date, now: Date): string {
  const days = Math.round(
    (new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() -
      new Date(at.getFullYear(), at.getMonth(), at.getDate()).getTime()) /
      86_400_000,
  );
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  return dayFormat.format(at);
}

interface Day {
  key: string;
  label: string | null;
  messages: ChatMessage[];
}

/** The messages split into days in the reader's own time zone (on the server, before that is known, one block). */
function byDay(messages: ChatMessage[], inBrowser: boolean): Day[] {
  if (!inBrowser) return [{ key: "all", label: null, messages }];
  const now = new Date();
  const days: Day[] = [];
  for (const message of messages) {
    const at = new Date(message.createdAt);
    const key = at.toDateString();
    const last = days.at(-1);
    if (last?.key === key) last.messages.push(message);
    else days.push({ key, label: dayLabel(at, now), messages: [message] });
  }
  return days;
}

/**
 * One conversation (CHT-02), laid out like a messenger app's (owner's request, 24 December 2026):
 * the messages newest at the bottom, grouped by sender and by day, and a box to write in, with files
 * (CHT-10) and emoji (CHT-11). While someone is using it the browser asks for new messages every few
 * seconds; in a background tab, or once nobody has touched the page for a while, it checks rarely
 * and catches up when they come back (ADR 0012). The header chimes when one arrives (CHT-12).
 */
export function ChatThread({
  conversationId: initialId,
  expertSlug,
  side,
  initial,
  otherName,
  otherAvatar,
  suggestions,
  settings,
}: ChatThreadProps) {
  const [messages, setMessages] = useState(initial);
  const [conversationId, setConversationId] = useState(initialId);
  const [error, setError] = useState<string | null>(null);
  const [scrolledUp, setScrolledUp] = useState(false);
  const [seenUpTo, setSeenUpTo] = useState(initial.at(-1)?.id ?? 0);
  const inBrowser = useInBrowser();

  const lastId = useRef(initial.at(-1)?.id ?? 0);
  const listRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<ComposerHandle>(null);
  const stickToBottom = useRef(true);
  // Messages already there when the page opened don't pop in; new ones do.
  const [openedWith] = useState(() => new Set(initial.map((m) => m.id)));

  const merge = useCallback((incoming: ChatMessage[]) => {
    if (incoming.length === 0) return;
    lastId.current = Math.max(lastId.current, ...incoming.map((m) => m.id));
    setMessages((previous) => {
      const known = new Set(previous.map((m) => m.id));
      const added = incoming.filter((m) => !known.has(m.id));
      return added.length === 0 ? previous : [...previous, ...added].sort((a, b) => a.id - b.id);
    });
  }, []);

  // Opening the chat marked it read on the server: let the header's count catch up now (CHT-07).
  useEffect(() => {
    announceUnreadChange();
  }, []);

  // Ask for new messages while the conversation exists. The chat announces what it read itself, so
  // it doesn't also check again when that announcement goes out.
  usePolling(
    async () => {
      const response = await fetch(`/api/chat/${conversationId}?after=${lastId.current}`, { cache: "no-store" });
      if (response.status === 401) {
        setError("You've been logged out. Please log in again to keep chatting.");
        return false;
      }
      if (response.ok) {
        const incoming = ((await response.json()) as { messages: ChatMessage[] }).messages;
        merge(incoming);
        // The server marks the other side's new messages read as it hands them over.
        if (incoming.some((m) => m.sender !== side)) announceUnreadChange();
      }
    },
    settings.polling,
    { enabled: conversationId !== null, onUnreadChange: false },
  );

  // Keep the newest message in view, unless the reader has scrolled up to read older ones.
  const keepNewestInView = useCallback(() => {
    const list = listRef.current;
    if (list && stickToBottom.current) list.scrollTop = list.scrollHeight;
  }, []);
  useLayoutEffect(keepNewestInView, [messages, inBrowser, keepNewestInView]);

  // The list gets shorter when a phone's keyboard opens: keep the newest message above it.
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const observer = new ResizeObserver(keepNewestInView);
    observer.observe(list);
    return () => observer.disconnect();
  }, [keepNewestInView]);

  const onScroll = () => {
    const list = listRef.current;
    if (!list) return;
    const fromBottom = list.scrollHeight - list.scrollTop - list.clientHeight;
    stickToBottom.current = fromBottom < 80;
    setScrolledUp(fromBottom > 240);
    if (fromBottom < 80) setSeenUpTo(lastId.current);
  };

  const jumpToNewest = () => {
    const list = listRef.current;
    if (!list) return;
    stickToBottom.current = true;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.scrollTo({ top: list.scrollHeight, behavior: smooth ? "smooth" : "auto" });
  };

  async function send(body: string, file: File | null): Promise<string | null> {
    const form = new FormData();
    form.set("body", body);
    if (conversationId === null) form.set("expertSlug", expertSlug ?? "");
    else form.set("conversationId", String(conversationId));
    if (file) form.set("file", file, file.name);
    try {
      const response = await fetch("/api/chat/send", { method: "POST", body: form });
      const data = (await response.json().catch(() => ({}))) as { conversationId?: number; message?: ChatMessage; error?: string };
      if (response.status === 201 && data.message) {
        stickToBottom.current = true;
        merge([data.message]);
        setSeenUpTo(data.message.id);
        if (conversationId === null && data.conversationId) setConversationId(data.conversationId);
        return null;
      }
      if (response.status === 401) return "You've been logged out. Please log in again to keep chatting.";
      return data.error ?? "Your message wasn't sent. Please try again.";
    } catch {
      return "Your message wasn't sent. Please check your connection and try again.";
    }
  }

  const newest = messages.at(-1);
  const missed = scrolledUp && newest !== undefined && newest.id > seenUpTo && newest.sender !== side;

  /** Whether `next` continues the group `previous` started: same sender, same day, soon after. */
  const continues = (previous: ChatMessage | undefined, next: ChatMessage | undefined) =>
    previous !== undefined &&
    next !== undefined &&
    previous.sender === next.sender &&
    Date.parse(next.createdAt) - Date.parse(previous.createdAt) <= settings.groupWithinMs;

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div className="relative min-h-0 flex-1">
        <div
          ref={listRef}
          onScroll={onScroll}
          role="log"
          aria-live="polite"
          aria-label={`Messages with ${otherName}`}
          tabIndex={0}
          className="chat-backdrop flex h-full flex-col overflow-y-auto overscroll-contain px-3 pt-3 pb-4 [scrollbar-width:thin] focus:outline-none focus-visible:ring-4 focus-visible:ring-series/15 focus-visible:ring-inset sm:px-5"
        >
          <p className="mx-auto mb-1 flex max-w-sm items-start gap-2 rounded-2xl bg-surface/75 px-3.5 py-2 text-xs leading-5 text-ink-2 ring-1 ring-line backdrop-blur-sm">
            <svg aria-hidden="true" viewBox="0 0 20 20" className="mt-0.5 size-4 shrink-0 text-brand" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
              <rect x="4.25" y="8.75" width="11.5" height="8.5" rx="2" />
              <path d="M6.75 8.75V6.5a3.25 3.25 0 0 1 6.5 0v2.25" />
            </svg>
            <span>Never share your platform login, task content or assessment questions.</span>
          </p>

          {messages.length === 0 ? (
            <div className="flex flex-1 animate-fade-up flex-col items-center justify-center px-4 py-8 text-center">
              <span aria-hidden="true" className="flex size-20 items-center justify-center rounded-full bg-surface text-[2.75rem] shadow-[0_10px_30px_-12px_rgba(17,22,20,0.3)] ring-1 ring-line">
                <span className="inline-block origin-[70%_80%] animate-wave">👋</span>
              </span>
              <p className="mt-5 text-lg font-semibold tracking-tight text-ink">Say hello to {otherName}</p>
              <p className="mt-1.5 max-w-xs text-sm leading-6 text-ink-2">
                Tell them which platform you&apos;re on and what you&apos;re stuck on. They&apos;ll reply here.
              </p>
              {suggestions && suggestions.length > 0 && (
                <div className="mt-6 flex max-w-md flex-wrap justify-center gap-2">
                  {suggestions.map((suggestion, i) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => composerRef.current?.fill(suggestion)}
                      style={delay(i + 2, 90)}
                      className="enter rounded-full bg-surface px-4 py-2 text-sm font-medium text-brand-ink shadow-sm ring-1 ring-line transition-[box-shadow,transform] hover:ring-brand/50 active:scale-95 focus-visible:outline-2 focus-visible:outline-brand motion-reduce:active:scale-100"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <ol className="flex flex-col">
              {byDay(messages, inBrowser).map((day) => (
                <li key={day.key}>
                  {day.label && (
                    <p className="sticky top-1 z-[1] mx-auto my-3 w-fit rounded-full bg-surface/85 px-3 py-1 text-xs font-medium text-ink-2 shadow-sm ring-1 ring-line backdrop-blur">
                      {day.label}
                    </p>
                  )}
                  <ol className="flex flex-col">
                    {day.messages.map((message, i) => {
                      const mine = message.sender === side;
                      const first = !continues(day.messages[i - 1], message);
                      const last = !continues(message, day.messages[i + 1]);
                      const popIn = inBrowser && !openedWith.has(message.id);
                      return (
                        <li
                          key={message.id}
                          className={`flex items-end gap-1.5 ${mine ? "flex-row-reverse" : ""} ${first ? "mt-3" : "mt-0.5"} ${
                            popIn ? `animate-bubble-in ${mine ? "origin-bottom-right" : "origin-bottom-left"}` : ""
                          }`}
                        >
                          {!mine && otherAvatar && (
                            <div aria-hidden="true" className="w-8 shrink-0 self-start">
                              {first && otherAvatar}
                            </div>
                          )}
                          <div className={`flex min-w-0 max-w-[78%] flex-col sm:max-w-[68%] ${mine ? "items-end" : "items-start"}`}>
                            <span className="sr-only">{mine ? "You" : otherName}:</span>
                            <MessageContent
                              message={message}
                              mine={mine}
                              filesBase="/api/chat/files"
                              onMediaLoad={keepNewestInView}
                              first={first}
                            />
                          </div>
                          <time
                            dateTime={message.createdAt}
                            className={last ? "shrink-0 pb-0.5 text-[0.6875rem] leading-4 text-ink-3 tabular-nums" : "sr-only"}
                          >
                            {inBrowser ? timeFormat.format(new Date(message.createdAt)) : ""}
                          </time>
                        </li>
                      );
                    })}
                  </ol>
                </li>
              ))}
            </ol>
          )}
        </div>

        {scrolledUp && (
          <button
            type="button"
            onClick={jumpToNewest}
            className={`absolute right-3 bottom-3 z-10 inline-flex h-10 animate-fade-up items-center justify-center gap-1.5 rounded-full bg-surface/95 text-sm font-medium text-ink shadow-[0_8px_24px_-8px_rgba(17,22,20,0.35)] ring-1 ring-line backdrop-blur transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-brand ${
              missed ? "px-3.5 text-brand" : "w-10"
            }`}
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10 4.5v11M5 10.5l5 5 5-5" />
            </svg>
            {missed ? "New message" : <span className="sr-only">Go to the newest message</span>}
          </button>
        )}
      </div>

      <ChatComposer
        inputId="chat-message"
        label={`Message to ${otherName}`}
        placeholder="Message"
        settings={settings}
        onSend={send}
        error={error}
        handle={composerRef}
      />
    </div>
  );
}
