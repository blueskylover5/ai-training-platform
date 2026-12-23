import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser } from "@/accounts/current";
import { inbox, sideOf } from "@/chat/conversations";
import { inboxRows } from "@/chat/inbox-view";
import { pollTiming } from "@/chat/poll-timing";
import { chatConfig, siteConfig } from "@/config";
import { getDb } from "@/db/server";
import { findExpert } from "@/experts/demo";
import { Ambient } from "../_components/ambient";
import { pageWidth } from "../_components/page-width";
import { SoundToggle } from "../_components/sound-toggle";
import { LiveInbox } from "./live-inbox";

export const metadata: Metadata = {
  title: `Messages · ${siteConfig.shortName}`,
  robots: { index: false, follow: false },
};

/** Your conversations, newest first (CHT-07). Members see their experts; expert accounts see their members. */
export default function MessagesPage() {
  return (
    <main className="relative isolate flex-1 overflow-hidden bg-tint">
      <Ambient />
      <div className={`${pageWidth} max-w-4xl py-10 sm:py-14`}>
        <div className="enter flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">Messages</h1>
          {/* The chime for new messages (CHT-12). */}
          <SoundToggle />
        </div>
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
  const rows = inboxRows(await inbox(getDb(), user), side);
  const expert = side === "expert" && user.expertSlug ? findExpert(user.expertSlug) : null;

  return (
    <>
      <p className="enter mt-3 text-base leading-7 text-ink-2 sm:text-lg sm:leading-8">
        {side === "expert"
          ? `You're answering as the ${expert?.title ?? "expert"}. Members write first; reply to them here.`
          : "Your one-to-one chats with experts."}
      </p>
      <LiveInbox initial={rows} side={side} polling={pollTiming(chatConfig.unreadPollMs)} />
    </>
  );
}
