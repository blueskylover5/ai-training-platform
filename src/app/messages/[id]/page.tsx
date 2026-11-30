import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/accounts/current";
import { conversationFor, latestMessages, markRead } from "@/chat/conversations";
import { siteConfig } from "@/config";
import { getDb } from "@/db/server";
import { findExpert } from "@/experts/demo";
import { ChatFrame, ChatLoading, ChatPageShell, chatSettings, initialsOf } from "../../_components/chat-frame";
import { ChatThread } from "../../_components/chat-thread";
import { ExpertAvatar } from "../../_components/expert-avatar";

export const metadata: Metadata = {
  title: `Conversation · ${siteConfig.shortName}`,
  robots: { index: false, follow: false },
};

/** An expert account's view of one conversation with a member (CHT-03, CHT-04). */
export default function ConversationPage({ params }: PageProps<"/messages/[id]">) {
  return (
    <ChatPageShell>
      <Suspense fallback={<ChatLoading />}>
        <Conversation params={params} />
      </Suspense>
    </ChatPageShell>
  );
}

async function Conversation({ params }: { params: PageProps<"/messages/[id]">["params"] }) {
  const { id } = await params;
  const user = await requireUser(`/messages/${id}`);
  const db = getDb();
  // CHT-05: only the conversation's own member or expert gets past this.
  const conversation = await conversationFor(db, user, Number(id));
  if (!conversation) notFound();
  // Members chat on the expert's page.
  if (conversation.side === "member") redirect(`/chat/${conversation.expertSlug}`);

  const initial = await latestMessages(db, conversation.id);
  await markRead(db, conversation);
  const expert = findExpert(conversation.expertSlug);

  return (
    <ChatFrame
      back={{ href: "/messages", label: "Messages" }}
      avatar={<ExpertAvatar expert={{ initials: initialsOf(conversation.memberName), tone: conversation.id }} />}
      title={conversation.memberName}
      subtitle={`Member · writing to ${expert ? `${expert.name} (${expert.platform.name})` : "you"}`}
    >
      <ChatThread
        conversationId={conversation.id}
        expertSlug={null}
        side="expert"
        initial={initial}
        otherName={conversation.memberName}
        settings={chatSettings}
      />
    </ChatFrame>
  );
}
