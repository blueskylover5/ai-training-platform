import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { adminConversation, adminMessages } from "@/chat/admin";
import { pollTiming } from "@/chat/poll-timing";
import { chatConfig, siteConfig, visitConfig } from "@/config";
import { getDb } from "@/db/server";
import { adminAccess, adminSettings } from "@/visits/admin-auth";
import { composerSettings } from "../../../_components/chat-frame";
import { pageWidth } from "../../../_components/page-width";
import { AdminNav } from "../../admin-nav";
import { AdminThread } from "./admin-thread";

export const metadata: Metadata = {
  title: `Conversation · Chats · ${siteConfig.shortName}`,
  robots: { index: false, follow: false },
};

/** One conversation on the admin Chats page (CHT-09), for the owner only: proxy.ts asks for the admin password. */
export default function AdminConversationPage({ params }: PageProps<"/admin/chats/[id]">) {
  return (
    <main className="flex-1">
      <div className={`${pageWidth} max-w-4xl py-10 sm:py-14`}>
        <AdminNav current="/admin/chats" />
        <Suspense fallback={<p className="mt-10 text-ink-2">Opening the conversation…</p>}>
          <Conversation params={params} />
        </Suspense>
      </div>
    </main>
  );
}

async function Conversation({ params }: { params: PageProps<"/admin/chats/[id]">["params"] }) {
  // proxy.ts asks for the password first; checked again here in case it ever stops matching.
  if (adminAccess((await headers()).get("authorization"), adminSettings()) !== "allowed") notFound();
  const { id } = await params;
  await connection();
  const db = getDb();
  const conversation = await adminConversation(db, Number(id));
  if (!conversation) notFound();
  const messages = await adminMessages(db, conversation.id);
  const { timeZone } = visitConfig.admin;
  return (
    <AdminThread
      conversation={conversation}
      initial={messages}
      settings={{
        ...composerSettings,
        polling: pollTiming(chatConfig.pollMs),
        timeZone: timeZone.id,
        timeZoneLabel: `${timeZone.name} (${timeZone.label})`,
      }}
    />
  );
}
