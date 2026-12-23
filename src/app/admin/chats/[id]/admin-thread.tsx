"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import type { AdminConversation } from "@/chat/admin";
import type { ChatMessage } from "@/chat/conversations";
import type { PollTiming } from "@/chat/polling";
import { ChatComposer, type ComposerSettings } from "../../../_components/chat-composer";
import { MessageContent } from "../../../_components/chat-message";
import { usePolling } from "../../../_components/live-updates";
import { useArrivalChime } from "../../../_components/message-sound";
import { SoundToggle } from "../../../_components/sound-toggle";
import { deleteConversationAction, deleteMessageAction } from "../actions";

export interface AdminThreadSettings extends ComposerSettings {
  polling: PollTiming;
  timeZone: string;
  timeZoneLabel: string;
}

/** The newest message the member sent, by number (0 for none). */
const newestFromMember = (messages: ChatMessage[]) => Math.max(0, ...messages.filter((m) => m.sender === "member").map((m) => m.id));

/**
 * One conversation on the admin Chats page (CHT-09): every message with its files (CHT-10), updating
 * by itself and chiming when the member writes (CHT-12); a box to reply as the conversation's expert,
 * with a file or emoji (CHT-11); and delete buttons for a message or the whole conversation.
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
  const [error, setError] = useState<string | null>(null);
  const [gone, setGone] = useState(false);
  const lastId = useRef(initial.at(-1)?.id ?? 0);
  const listRef = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);
  const chime = useArrivalChime(newestFromMember(initial));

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
      if (response.ok) {
        const incoming = ((await response.json()) as { messages: ChatMessage[] }).messages;
        merge(incoming);
        chime(newestFromMember(incoming));
      }
    },
    settings.polling,
  );

  const keepNewestInView = useCallback(() => {
    const list = listRef.current;
    if (list && stickToBottom.current) list.scrollTop = list.scrollHeight;
  }, []);
  useLayoutEffect(keepNewestInView, [messages, keepNewestInView]);

  const time = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: settings.timeZone,
  });

  async function reply(body: string, file: File | null): Promise<string | null> {
    setError(null);
    const form = new FormData();
    form.set("body", body);
    if (file) form.set("file", file, file.name);
    try {
      const response = await fetch(`/admin/api/chats/${conversation.id}`, { method: "POST", body: form });
      const data = (await response.json().catch(() => ({}))) as { message?: ChatMessage; error?: string };
      if (response.status === 201 && data.message) {
        stickToBottom.current = true;
        merge([data.message]);
        return null;
      }
      if (response.status === 401) return "Please sign in to the admin pages again.";
      return data.error ?? "The reply wasn't sent. Please try again.";
    } catch {
      return "The reply wasn't sent. Please check your connection and try again.";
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

  return (
    <>
      <Link href="/admin/chats" className="mt-6 inline-flex items-center gap-1 text-base font-medium">
        ← All chats
      </Link>
      <section aria-labelledby="admin-chat-title" className="mt-4 overflow-hidden rounded-2xl border border-line bg-surface">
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
          <div className="flex flex-wrap items-center gap-2">
            <SoundToggle />
            <button
              type="button"
              onClick={() => void removeConversation()}
              className="inline-flex h-9 items-center rounded-lg border border-error/50 px-4 text-sm font-semibold text-error hover:bg-error-wash"
            >
              Delete conversation
            </button>
          </div>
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
                    <MessageContent message={message} mine={expert} filesBase="/admin/api/chats/files" onMediaLoad={keepNewestInView} />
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
          <ChatComposer
            inputId="admin-reply"
            label={`Reply as the ${conversation.expertTitle}`}
            labelVisible
            placeholder={`Write to ${conversation.memberName}…`}
            settings={settings}
            onSend={reply}
            error={error}
            help="The member sees this as the expert's reply."
          />
        )}
      </section>
    </>
  );
}
