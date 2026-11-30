"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import type { ChatMessage, Side } from "@/chat/conversations";
import { announceUnreadChange } from "./live-updates";

/** The settings the chat needs, passed in so server-only configuration never reaches the browser. */
export interface ChatSettings {
  pollMs: number;
  hiddenPollMs: number;
  messageMaxChars: number;
}

export interface ChatThreadProps {
  /** Null until a member's first message creates the conversation. */
  conversationId: number | null;
  /** Where a member's first message goes. */
  expertSlug: string | null;
  side: Side;
  initial: ChatMessage[];
  otherName: string;
  settings: ChatSettings;
}

/** True only in the browser, so times show in the reader's own time zone without a hydration mismatch. */
const noSubscribe = () => () => {};
const useInBrowser = () => useSyncExternalStore(noSubscribe, () => true, () => false);

const timeFormat = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
const dayFormat = new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long" });

/**
 * One conversation (CHT-02): the messages, newest at the bottom, and a box to write in. While it is
 * open the browser asks for new messages every few seconds, less often in a background tab.
 */
export function ChatThread({ conversationId: initialId, expertSlug, side, initial, otherName, settings }: ChatThreadProps) {
  const [messages, setMessages] = useState(initial);
  const [conversationId, setConversationId] = useState(initialId);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inBrowser = useInBrowser();

  const lastId = useRef(initial.at(-1)?.id ?? 0);
  const listRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const stickToBottom = useRef(true);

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

  // Ask for new messages every few seconds while the conversation exists and the page is open.
  useEffect(() => {
    if (conversationId === null) return;
    let stopped = false;
    let inFlight = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      if (!stopped) timer = setTimeout(poll, document.visibilityState === "visible" ? settings.pollMs : settings.hiddenPollMs);
    };
    async function poll() {
      if (inFlight) return;
      inFlight = true;
      try {
        const response = await fetch(`/api/chat/${conversationId}?after=${lastId.current}`, { cache: "no-store" });
        if (response.status === 401) {
          stopped = true;
          setError("You've been logged out. Please log in again to keep chatting.");
          return;
        }
        if (response.ok) {
          const incoming = ((await response.json()) as { messages: ChatMessage[] }).messages;
          merge(incoming);
          // The server marks the other side's new messages read as it hands them over.
          if (incoming.some((m) => m.sender !== side)) announceUnreadChange();
        }
      } catch {
        // Offline for a moment: the next check tries again.
      } finally {
        inFlight = false;
        schedule();
      }
    }
    const onVisibility = () => {
      if (document.visibilityState === "visible" && !inFlight) {
        clearTimeout(timer);
        void poll();
      }
    };
    schedule();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [conversationId, merge, side, settings.pollMs, settings.hiddenPollMs]);

  // Keep the newest message in view, unless the reader has scrolled up to read older ones.
  useLayoutEffect(() => {
    const list = listRef.current;
    if (list && stickToBottom.current) list.scrollTop = list.scrollHeight;
  }, [messages]);

  const onScroll = () => {
    const list = listRef.current;
    if (list) stickToBottom.current = list.scrollHeight - list.scrollTop - list.clientHeight < 80;
  };

  async function send() {
    const body = draft.trim();
    if (body === "" || sending) return;
    setSending(true);
    setError(null);
    try {
      const response = await fetch("/api/chat/send", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(conversationId === null ? { expertSlug, body } : { conversationId, body }),
      });
      const data = (await response.json().catch(() => ({}))) as { conversationId?: number; message?: ChatMessage; error?: string };
      if (response.status === 201 && data.message) {
        stickToBottom.current = true;
        merge([data.message]);
        setDraft("");
        if (conversationId === null && data.conversationId) setConversationId(data.conversationId);
      } else if (response.status === 401) {
        setError("You've been logged out. Please log in again to keep chatting.");
      } else {
        setError(data.error ?? "Your message wasn't sent. Please try again.");
      }
    } catch {
      setError("Your message wasn't sent. Please check your connection and try again.");
    } finally {
      setSending(false);
      boxRef.current?.focus();
    }
  }

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter sends; Shift+Enter starts a new line. Not while an input method is composing text.
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void send();
    }
  };

  const nearLimit = draft.length > settings.messageMaxChars * 0.8;

  return (
    <div className="flex flex-col">
      <div
        ref={listRef}
        onScroll={onScroll}
        role="log"
        aria-live="polite"
        aria-label={`Messages with ${otherName}`}
        tabIndex={0}
        className="h-[58vh] min-h-80 overflow-y-auto bg-tint px-4 py-5 focus:outline-none focus-visible:ring-4 focus-visible:ring-series/15 sm:px-6"
      >
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-4 text-center">
            <p className="text-lg font-semibold text-ink">Say hello to {otherName}</p>
            <p className="mt-2 max-w-md text-base leading-7 text-ink-2">
              Tell them which platform you&apos;re on and what you&apos;re stuck on. They&apos;ll reply here.
            </p>
          </div>
        ) : (
          <ol className="flex flex-col gap-2">
            {messages.map((message, i) => {
              const mine = message.sender === side;
              const day = inBrowser ? dayFormat.format(new Date(message.createdAt)) : "";
              const previousDay = i > 0 && inBrowser ? dayFormat.format(new Date(messages[i - 1].createdAt)) : null;
              return (
                <li key={message.id} className="flex flex-col">
                  {inBrowser && day !== previousDay && (
                    <p className="my-3 self-center rounded-full bg-surface px-3 py-1 text-xs font-medium text-ink-2 ring-1 ring-line">
                      {day}
                    </p>
                  )}
                  <div className={`flex max-w-[85%] flex-col sm:max-w-[70%] ${mine ? "items-end self-end" : "items-start self-start"}`}>
                    <span className="sr-only">{mine ? "You" : otherName}:</span>
                    <p
                      className={`rounded-2xl px-4 py-2.5 text-base leading-7 break-words whitespace-pre-wrap ${
                        mine ? "rounded-br-md bg-brand text-white" : "rounded-bl-md bg-surface text-ink ring-1 ring-line"
                      }`}
                    >
                      {message.body}
                    </p>
                    <time dateTime={message.createdAt} className="mt-1 min-h-4 px-1 text-xs text-ink-3">
                      {inBrowser ? timeFormat.format(new Date(message.createdAt)) : ""}
                    </time>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void send();
        }}
        className="border-t border-line bg-surface p-4 sm:p-5"
      >
        {error && (
          <p role="alert" className="mb-3 rounded-xl border border-error/40 bg-error-wash px-4 py-3 text-base leading-6 text-ink">
            {error}
          </p>
        )}
        <label htmlFor="chat-message" className="sr-only">
          Message to {otherName}
        </label>
        <div className="flex items-end gap-3">
          <textarea
            id="chat-message"
            ref={boxRef}
            rows={2}
            value={draft}
            maxLength={settings.messageMaxChars}
            onChange={(event) => setDraft(event.currentTarget.value)}
            onKeyDown={onKeyDown}
            placeholder={`Write to ${otherName}…`}
            aria-describedby="chat-message-help"
            className="block max-h-48 min-h-14 w-full resize-y rounded-2xl border border-line-strong bg-surface px-4 py-3 text-base leading-6 text-ink placeholder:text-ink-3 focus:border-series focus:ring-4 focus:ring-series/15 focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || draft.trim() === ""}
            className="inline-flex h-12 shrink-0 items-center justify-center rounded-full bg-brand px-6 text-base font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {sending ? "Sending…" : "Send"}
          </button>
        </div>
        <div id="chat-message-help" className="mt-2 flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm leading-6 text-ink-3">
          <p>Never share your platform login, task content or assessment questions.</p>
          <p className={nearLimit ? "text-ink-2 tabular-nums" : "hidden sm:block"}>
            {nearLimit ? `${draft.length} / ${settings.messageMaxChars}` : "Enter to send · Shift+Enter for a new line"}
          </p>
        </div>
      </form>
    </div>
  );
}
