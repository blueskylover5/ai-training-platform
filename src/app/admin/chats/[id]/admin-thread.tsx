"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import type { AdminConversation } from "@/chat/admin";
import type { ChatMessage } from "@/chat/conversations";
import { usePolling } from "../../../_components/live-updates";
import { deleteConversationAction, deleteMessageAction, replyAsExpertAction } from "../actions";

export interface AdminThreadSettings {
  pollMs: number;
  hiddenPollMs: number;
  messageMaxChars: number;
  timeZone: string;
  timeZoneLabel: string;
}

/**
 * One conversation on the admin Chats page (CHT-09): every message, updating by itself; a box to
 * reply as the conversation's expert; and delete buttons for a message or the whole conversation.
 */
export function AdminThread({
  conversation,
  initial,
  settings,
}: {
  conversation: AdminConversation;
  initial: ChatMessage[];
  settings: AdminThreadSettings;
}) {
  const router = useRouter();
  const [messages, setMessages] = useState(initial);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [gone, setGone] = useState(false);
  const lastId = useRef(initial.at(-1)?.id ?? 0);
  const listRef = useRef<HTMLDivElement>(null);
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

  usePolling(
    async () => {
      const response = await fetch(`/admin/api/chats/${conversation.id}?after=${lastId.current}`, { cache: "no-store" });
      if (response.status === 404) {
        setGone(true);
        return false;
      }
      if (response.status === 401) return false;
      if (response.ok) merge(((await response.json()) as { messages: ChatMessage[] }).messages);
    },
    settings.pollMs,
    settings.hiddenPollMs,
  );

  useLayoutEffect(() => {
    const list = listRef.current;
    if (list && stickToBottom.current) list.scrollTop = list.scrollHeight;
  }, [messages]);

  const time = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: settings.timeZone,
  });

  async function reply() {
    const body = draft.trim();
    if (body === "" || busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await replyAsExpertAction(conversation.id, body);
      if (result.ok) {
        stickToBottom.current = true;
        merge([result.message]);
        setDraft("");
      } else {
        setError(result.error);
      }
    } catch {
      setError("The reply wasn't sent. Please check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function removeMessage(message: ChatMessage) {
    if (!window.confirm("Delete this message? The member and the expert won't see it any more. This can't be undone.")) return;
    setError(null);
    const result = await deleteMessageAction(message.id);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setMessages((previous) => previous.filter((m) => m.id !== message.id));
    if (result.conversationDeleted) router.push("/admin/chats");
  }

  async function removeConversation() {
    if (!window.confirm(`Delete this whole conversation between ${conversation.memberName} and the ${conversation.expertTitle}? This can't be undone.`)) return;
    setError(null);
    const result = await deleteConversationAction(conversation.id);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.push("/admin/chats");
  }

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void reply();
    }
  };

  return (
    <>
      <Link href="/admin/chats" className="mt-6 inline-flex items-center gap-1 text-base font-medium">
        ← All chats
      </Link>
      <section aria-labelledby="admin-chat-title" className="mt-4 overflow-hidden rounded-3xl border border-line bg-surface shadow-sm">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h1 id="admin-chat-title" className="text-xl font-bold tracking-tight text-ink">
              {conversation.expertTitle} <span className="font-normal text-ink-3">·</span> {conversation.memberName}
            </h1>
            <p className="mt-0.5 text-sm break-all text-ink-2">
              Member: {conversation.memberEmail} · {messages.length} {messages.length === 1 ? "message" : "messages"} · times in{" "}
              {settings.timeZoneLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void removeConversation()}
            className="inline-flex h-10 items-center rounded-full border border-error/50 px-4 text-sm font-semibold text-error hover:bg-error-wash"
          >
            Delete conversation
          </button>
        </header>

        <div
          ref={listRef}
          onScroll={() => {
            const list = listRef.current;
            if (list) stickToBottom.current = list.scrollHeight - list.scrollTop - list.clientHeight < 80;
          }}
          role="log"
          aria-live="polite"
          aria-label="Messages in this conversation"
          tabIndex={0}
          className="h-[56vh] min-h-80 overflow-y-auto bg-tint px-4 py-5 focus:outline-none focus-visible:ring-4 focus-visible:ring-series/15 sm:px-6"
        >
          {gone ? (
            <p className="py-16 text-center text-lg text-ink-2">This conversation has been deleted.</p>
          ) : messages.length === 0 ? (
            <p className="py-16 text-center text-lg text-ink-2">No messages.</p>
          ) : (
            <ol className="flex flex-col gap-3">
              {messages.map((message) => {
                const expert = message.sender === "expert";
                return (
                  <li key={message.id} className={`flex max-w-[85%] flex-col sm:max-w-[70%] ${expert ? "items-end self-end" : "items-start self-start"}`}>
                    <p className="mb-1 px-1 text-xs font-semibold text-ink-2">{expert ? conversation.expertTitle : conversation.memberName}</p>
                    <p
                      className={`rounded-2xl px-4 py-2.5 text-base leading-7 break-words whitespace-pre-wrap ${
                        expert ? "rounded-br-md bg-brand text-white" : "rounded-bl-md bg-surface text-ink ring-1 ring-line"
                      }`}
                    >
                      {message.body}
                    </p>
                    <p className="mt-1 flex items-center gap-3 px-1 text-xs text-ink-3">
                      <time dateTime={message.createdAt}>{time.format(new Date(message.createdAt))}</time>
                      <button type="button" onClick={() => void removeMessage(message)} className="font-medium text-error hover:underline">
                        Delete<span className="sr-only"> this message</span>
                      </button>
                    </p>
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        {!gone && (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void reply();
            }}
            className="border-t border-line bg-surface p-4 sm:p-5"
          >
            {error && (
              <p role="alert" className="mb-3 rounded-xl border border-error/40 bg-error-wash px-4 py-3 text-base leading-6 text-ink">
                {error}
              </p>
            )}
            <label htmlFor="admin-reply" className="mb-2 block text-sm font-medium text-ink">
              Reply as the {conversation.expertTitle}
            </label>
            <div className="flex items-end gap-3">
              <textarea
                id="admin-reply"
                rows={2}
                value={draft}
                maxLength={settings.messageMaxChars}
                onChange={(event) => setDraft(event.currentTarget.value)}
                onKeyDown={onKeyDown}
                placeholder={`Write to ${conversation.memberName}…`}
                className="block max-h-48 min-h-14 w-full resize-y rounded-2xl border border-line-strong bg-surface px-4 py-3 text-base leading-6 text-ink placeholder:text-ink-3 focus:border-series focus:ring-4 focus:ring-series/15 focus:outline-none"
              />
              <button
                type="submit"
                disabled={busy || draft.trim() === ""}
                className="inline-flex h-12 shrink-0 items-center justify-center rounded-full bg-brand px-6 text-base font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {busy ? "Sending…" : "Send"}
              </button>
            </div>
            <p className="mt-2 text-sm text-ink-3">The member sees this as the expert&apos;s reply. Enter to send · Shift+Enter for a new line.</p>
          </form>
        )}
      </section>
    </>
  );
}
