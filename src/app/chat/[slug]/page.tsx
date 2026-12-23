import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/accounts/current";
import { latestMessages, markRead, memberConversation, sideOf } from "@/chat/conversations";
import { siteConfig } from "@/config";
import { getDb } from "@/db/server";
import { findExpert } from "@/experts/demo";
import { ChatFrame, ChatLoading, ChatPageShell, chatSettings } from "../../_components/chat-frame";
import { ChatThread } from "../../_components/chat-thread";
import { PlatformIcon } from "../../_components/expert-avatar";

export const metadata: Metadata = {
  title: `Chat · ${siteConfig.shortName}`,
  robots: { index: false, follow: false },
};

/** First messages a member can pick with one tap in an empty chat (owner's request, 24 December 2026). */
const firstMessages = ["Hi! I'm new here. Where should I start?", "How do I get accepted?", "Is this job offer a scam?"];

/** A member's one-to-one chat with an expert (CHT-01, CHT-02). Logging in is required (ACC-05). */
export default function ChatPage({ params }: PageProps<"/chat/[slug]">) {
  return (
    <ChatPageShell>
      <Suspense fallback={<ChatLoading />}>
        <MemberChat params={params} />
      </Suspense>
    </ChatPageShell>
  );
}

async function MemberChat({ params }: { params: PageProps<"/chat/[slug]">["params"] }) {
  const { slug } = await params;
  const expert = findExpert(slug);
  if (!expert) notFound();
  const user = await requireUser(`/chat/${slug}`);

  const back = { href: `/experts#${expert.slug}`, label: "All experts" };
  if (sideOf(user) === "expert") {
    // CHT-03: expert accounts answer members; they don't start chats with other experts.
    return (
      <div className="animate-fade-up px-4 py-8 sm:px-0 sm:py-0">
        <Link href={back.href} className="inline-flex items-center gap-1 text-base font-medium">
          ← {back.label}
        </Link>
        <div className="mt-4 rounded-3xl border border-line bg-surface p-6 shadow-[0_20px_50px_-30px_rgba(17,22,20,0.3)] sm:p-8">
          <h1 className="font-display text-3xl font-medium tracking-tight text-ink">You&apos;re logged in as an expert</h1>
          <p className="mt-3 text-base leading-7 text-ink-2">
            Expert accounts reply to the members who write to them; they can&apos;t start chats. Your conversations are on
            the <Link href="/messages">Messages</Link> page.
          </p>
        </div>
      </div>
    );
  }

  const db = getDb();
  const conversation = await memberConversation(db, user, expert.slug);
  const initial = conversation ? await latestMessages(db, conversation.id) : [];
  if (conversation) await markRead(db, conversation);

  return (
    <ChatFrame
      back={back}
      avatar={<PlatformIcon platform={expert.platform} tone={expert.tone} size="sm" />}
      title={expert.title}
    >
      <ChatThread
        conversationId={conversation?.id ?? null}
        expertSlug={expert.slug}
        side="member"
        initial={initial}
        otherName={`the ${expert.title}`}
        otherAvatar={<PlatformIcon platform={expert.platform} tone={expert.tone} size="xs" />}
        suggestions={firstMessages}
        settings={chatSettings}
      />
    </ChatFrame>
  );
}
