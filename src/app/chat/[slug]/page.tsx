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
import { DemoTag, ExpertAvatar, PlatformBadge } from "../../_components/expert-avatar";

export const metadata: Metadata = {
  title: `Chat · ${siteConfig.shortName}`,
  robots: { index: false, follow: false },
};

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

  const back = { href: `/experts/${expert.platform.slug}`, label: `${expert.platform.name} experts` };
  if (sideOf(user) === "expert") {
    // CHT-03: expert accounts answer members; they don't start chats with other experts.
    return (
      <>
        <Link href={back.href} className="inline-flex items-center gap-1 text-base font-medium">
          ← {back.label}
        </Link>
        <div className="mt-4 rounded-3xl border border-line bg-surface p-6 sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight text-ink">You&apos;re logged in as an expert</h1>
          <p className="mt-3 text-base leading-7 text-ink-2">
            Expert accounts reply to the members who write to them; they can&apos;t start chats. Your conversations are on
            the <Link href="/messages">Messages</Link> page.
          </p>
        </div>
      </>
    );
  }

  const db = getDb();
  const conversation = await memberConversation(db, user, expert.slug);
  const initial = conversation ? await latestMessages(db, conversation.id) : [];
  if (conversation) await markRead(db, conversation);
  const first = expert.name.split(" ")[0];

  return (
    <ChatFrame
      back={back}
      avatar={<ExpertAvatar expert={expert} />}
      title={expert.name}
      tag={<DemoTag />}
      subtitle={
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <PlatformBadge platform={expert.platform} eager />
          {expert.platform.name} · {expert.specialty}
        </span>
      }
    >
      <ChatThread
        conversationId={conversation?.id ?? null}
        expertSlug={expert.slug}
        side="member"
        initial={initial}
        otherName={first}
        settings={chatSettings}
      />
    </ChatFrame>
  );
}
