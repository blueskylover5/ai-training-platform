import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { adminChatList } from "@/chat/admin";
import { pollTiming } from "@/chat/poll-timing";
import { chatConfig, siteConfig, visitConfig } from "@/config";
import { getDb } from "@/db/server";
import { demoExperts, findExpert } from "@/experts/demo";
import { adminAccess, adminSettings } from "@/visits/admin-auth";
import { pageWidth } from "../../_components/page-width";
import { SoundToggle } from "../../_components/sound-toggle";
import { AdminNav } from "../admin-nav";
import { LiveChatList } from "./live-chat-list";

export const metadata: Metadata = {
  title: `Chats · ${siteConfig.shortName}`,
  robots: { index: false, follow: false },
};

/**
 * Every conversation with every expert in one place (CHT-09, owner's request of 1 December 2026),
 * for the owner only: proxy.ts asks for the admin password.
 */
export default function ChatsPage({ searchParams }: PageProps<"/admin/chats">) {
  return (
    <main className="flex-1">
      <div className={`${pageWidth} py-12 sm:py-16`}>
        <AdminNav current="/admin/chats" />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">Chats</h1>
          {/* A chime when a member writes (CHT-12). */}
          <SoundToggle />
        </div>
        <p className="mt-3 max-w-3xl text-base leading-7 text-ink-2 sm:text-lg sm:leading-8">
          Every member&apos;s conversation with every expert. Open one to read it, reply as that expert, or delete
          messages. Reading here doesn&apos;t mark anything read for the member or the expert.
        </p>
        <Suspense fallback={<p className="mt-10 text-ink-2">Loading conversations…</p>}>
          <ChatList searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function ChatList({ searchParams }: { searchParams: PageProps<"/admin/chats">["searchParams"] }) {
  // proxy.ts asks for the password first; checked again here in case it ever stops matching.
  if (adminAccess((await headers()).get("authorization"), adminSettings()) !== "allowed") notFound();
  const params = await searchParams;
  const expertParam = typeof params.expert === "string" ? params.expert : "";
  const expert = findExpert(expertParam) ? expertParam : null;
  const waitingOnly = params.waiting === "1";
  await connection();
  const list = await adminChatList(getDb(), { expertSlug: expert, waitingOnly });
  const { timeZone } = visitConfig.admin;

  return (
    <LiveChatList
      // A new key when the filters change starts the live list afresh with the new results.
      key={`${expert ?? ""}|${waitingOnly}`}
      initial={list}
      expert={expert}
      waitingOnly={waitingOnly}
      experts={demoExperts().map((e) => ({ slug: e.slug, title: e.title }))}
      settings={{ polling: pollTiming(chatConfig.unreadPollMs), timeZone: timeZone.id, timeZoneLabel: `${timeZone.name} (${timeZone.label})` }}
    />
  );
}
