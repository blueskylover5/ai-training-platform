import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/accounts/current";
import { inbox, sideOf, type InboxEntry } from "@/chat/conversations";
import { siteConfig } from "@/config";
import { getDb } from "@/db/server";
import { findExpert } from "@/experts/demo";
import { initialsOf } from "../_components/chat-frame";
import { DemoTag, MemberAvatar, PlatformIcon } from "../_components/expert-avatar";
import { pageWidth } from "../_components/page-width";
import { RelativeTime } from "../_components/relative-time";

export const metadata: Metadata = {
  title: `Messages · ${siteConfig.shortName}`,
  robots: { index: false, follow: false },
};

/** Your conversations, newest first (CHT-07). Members see their experts; expert accounts see their members. */
export default function MessagesPage() {
  return (
    <main className="flex-1">
      <div className={`${pageWidth} max-w-4xl py-10 sm:py-14`}>
        <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">Messages</h1>
        <Suspense fallback={<p className="mt-8 text-base text-ink-2">Loading your conversations…</p>}>
          <Inbox />
        </Suspense>
      </div>
    </main>
  );
}

async function Inbox() {
  const user = await requireUser("/messages");
  const side = sideOf(user);
  const entries = await inbox(getDb(), user);
  const expert = side === "expert" && user.expertSlug ? findExpert(user.expertSlug) : null;

  return (
    <>
      <p className="mt-3 text-base leading-7 text-ink-2 sm:text-lg sm:leading-8">
        {side === "expert"
          ? `You're answering as ${expert?.name ?? "an expert"}${expert ? ` (${expert.platform.name})` : ""}. Members write first; reply to them here.`
          : "Your one-to-one chats with experts."}
      </p>
      {entries.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-line bg-surface p-8 text-center">
          <p className="text-lg font-semibold text-ink">No conversations yet</p>
          {side === "member" ? (
            <>
              <p className="mt-2 text-base leading-7 text-ink-2">Find an expert who knows your platform and say hello.</p>
              <Link
                href="/experts"
                className="mt-5 inline-flex items-center rounded-full bg-brand px-6 py-3 font-semibold text-white hover:no-underline hover:opacity-90"
              >
                Find an expert →
              </Link>
            </>
          ) : (
            <p className="mt-2 text-base leading-7 text-ink-2">When a member writes to you, the conversation appears here.</p>
          )}
        </div>
      ) : (
        <ul role="list" className="mt-8 divide-y divide-line overflow-hidden rounded-3xl border border-line bg-surface">
          {entries.map((entry) => (
            <InboxRow key={entry.conversationId} entry={entry} side={side} />
          ))}
        </ul>
      )}
    </>
  );
}

function InboxRow({ entry, side }: { entry: InboxEntry; side: "member" | "expert" }) {
  const expert = findExpert(entry.expertSlug);
  const href = side === "member" ? `/chat/${entry.expertSlug}` : `/messages/${entry.conversationId}`;
  const name = side === "member" ? (expert?.name ?? "Expert") : entry.memberName;
  const preview = entry.lastMessage ? `${entry.lastMessage.sender === side ? "You: " : ""}${entry.lastMessage.body}` : "";
  return (
    <li>
      <Link href={href} className="flex items-center gap-4 px-4 py-4 hover:bg-tint hover:no-underline sm:px-6">
        {side === "member" && expert ? (
          <PlatformIcon platform={expert.platform} tone={expert.tone} size="sm" />
        ) : (
          <MemberAvatar initials={initialsOf(entry.memberName)} tone={entry.conversationId} />
        )}
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2">
            <span className={`text-lg text-ink ${entry.unread ? "font-bold" : "font-semibold"}`}>{name}</span>
            {side === "member" && expert && (
              <>
                <span className="text-sm text-ink-2">{expert.platform.name}</span>
                <DemoTag />
              </>
            )}
          </p>
          <p className={`mt-0.5 truncate text-base ${entry.unread ? "font-medium text-ink" : "text-ink-2"}`}>{preview}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          {entry.lastMessage && <RelativeTime iso={entry.lastMessage.createdAt} className="text-sm text-ink-3" />}
          {entry.unread && (
            <span className="rounded-full bg-brand px-2 py-0.5 text-xs font-semibold text-white">
              New<span className="sr-only"> messages</span>
            </span>
          )}
        </div>
      </Link>
    </li>
  );
}
