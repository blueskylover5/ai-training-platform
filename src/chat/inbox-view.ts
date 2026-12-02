import type { ExpertPlatform } from "../experts/demo";
import { findExpert } from "../experts/demo";
import type { InboxEntry, Side } from "./conversations";
import { messagePreview } from "./files";

/*
 * One row of the Messages page (CHT-07), ready to show: the server renders the first list, and the
 * page then asks for fresh rows every few seconds, so the same shape serves both.
 */

export interface InboxRowView {
  conversationId: number;
  href: string;
  /** "AfterQuery expert" for members; the member's name for experts. */
  name: string;
  /** Members see the expert's placeholder platform icon. */
  platform: ExpertPlatform | null;
  /** Experts see the member's initials. */
  initials: string | null;
  tone: number;
  demo: boolean;
  preview: string;
  lastAt: string | null;
  unread: boolean;
}

/** Initials for a member's name, for the avatar experts see. */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? [words[0], words.at(-1)!] : words;
  return letters.map((w) => Array.from(w)[0]?.toUpperCase() ?? "").join("") || "?";
}

export function inboxRows(entries: InboxEntry[], side: Side): InboxRowView[] {
  return entries.map((entry) => {
    const expert = findExpert(entry.expertSlug);
    const forMember = side === "member";
    return {
      conversationId: entry.conversationId,
      href: forMember ? `/chat/${entry.expertSlug}` : `/messages/${entry.conversationId}`,
      name: forMember ? (expert?.title ?? "Expert") : entry.memberName,
      platform: forMember && expert ? expert.platform : null,
      initials: forMember ? null : initialsOf(entry.memberName),
      tone: forMember && expert ? expert.tone : entry.conversationId,
      demo: forMember && expert !== null,
      // A line of preview is all the row shows; no need to send whole messages every few seconds.
      preview: entry.lastMessage
        ? `${entry.lastMessage.sender === side ? "You: " : ""}${messagePreview(entry.lastMessage.body, entry.lastMessage.attachment).slice(0, 200)}`
        : "",
      lastAt: entry.lastMessage?.createdAt ?? null,
      unread: entry.unread,
    };
  });
}
