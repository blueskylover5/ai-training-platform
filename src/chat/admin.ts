import { and, count, desc, eq, inArray, max, sql } from "drizzle-orm";
import { chatConfig } from "../config";
import type { Db } from "../db/client";
import { chatAttachments, chatMessages, conversations, users } from "../db/schema";
import { findExpert } from "../experts/demo";
import { checkUpload, storeAttachment, type IncomingFile } from "./attachments";
import { cleanBody, latestMessages, messagesAfter, type ChatMessage, type Side } from "./conversations";
import { messagePreview } from "./files";

/*
 * The admin Chats page (CHT-09, owner's request of 1 December 2026): every conversation with every
 * expert in one place. The owner can read them, reply as the conversation's expert, and delete a
 * message or a whole conversation. Reading here marks nothing read for the member or the expert.
 * Callers check the admin password first (see src/app/admin/chats and src/app/admin/api/chats).
 */

export interface AdminChatRow {
  id: number;
  expertSlug: string;
  expertTitle: string;
  memberName: string;
  memberEmail: string;
  /** ISO 8601, UTC. */
  lastAt: string;
  lastSender: Side;
  /** A line of the newest message. */
  preview: string;
  messages: number;
  /** The member wrote last: the expert hasn't answered yet. */
  waiting: boolean;
}

export interface AdminChatFilter {
  expertSlug?: string | null;
  waitingOnly?: boolean;
}

export interface AdminChatList {
  rows: AdminChatRow[];
  /** Across all experts, whatever the filter. */
  total: number;
  waiting: number;
  /** The newest message any member sent, by number (0 for none): the page chimes when it goes up (CHT-12). */
  latestMemberMessageId: number;
}

const titleOf = (slug: string) => findExpert(slug)?.title ?? slug;

export async function adminChatList(db: Db, filter: AdminChatFilter = {}, limit: number = chatConfig.adminListSize): Promise<AdminChatList> {
  const conditions = [
    filter.expertSlug ? eq(conversations.expertSlug, filter.expertSlug) : undefined,
    filter.waitingOnly ? eq(conversations.lastSender, "member") : undefined,
  ];
  const rows = await db
    .select({
      id: conversations.id,
      expertSlug: conversations.expertSlug,
      memberName: users.name,
      memberEmail: users.email,
      lastMessageAt: conversations.lastMessageAt,
      lastSender: conversations.lastSender,
      messages: sql<number>`(select count(*)::int from ${chatMessages} where ${chatMessages.conversationId} = ${conversations.id})`,
    })
    .from(conversations)
    .innerJoin(users, eq(users.id, conversations.memberId))
    .where(and(...conditions))
    .orderBy(desc(conversations.lastMessageAt), desc(conversations.id))
    .limit(limit);

  const last = rows.length
    ? await db
        .selectDistinctOn([chatMessages.conversationId], {
          conversationId: chatMessages.conversationId,
          body: chatMessages.body,
          fileName: chatAttachments.name,
          fileKind: chatAttachments.kind,
        })
        .from(chatMessages)
        .leftJoin(chatAttachments, eq(chatAttachments.messageId, chatMessages.id))
        .where(inArray(chatMessages.conversationId, rows.map((r) => r.id)))
        .orderBy(chatMessages.conversationId, desc(chatMessages.id))
    : [];
  const previews = new Map(
    last.map((m) => [m.conversationId, messagePreview(m.body, m.fileName ? { name: m.fileName, image: m.fileKind === "image" } : null).slice(0, 200)]),
  );

  const [totals] = await db
    .select({ total: count(), waiting: sql<number>`count(*) filter (where ${conversations.lastSender} = 'member')::int` })
    .from(conversations);
  const [latest] = await db.select({ id: max(chatMessages.id) }).from(chatMessages).where(eq(chatMessages.sender, "member"));

  return {
    rows: rows.map((r) => ({
      id: r.id,
      expertSlug: r.expertSlug,
      expertTitle: titleOf(r.expertSlug),
      memberName: r.memberName,
      memberEmail: r.memberEmail,
      lastAt: r.lastMessageAt.toISOString(),
      lastSender: r.lastSender,
      preview: previews.get(r.id) ?? "",
      messages: Number(r.messages),
      waiting: r.lastSender === "member",
    })),
    total: totals?.total ?? 0,
    waiting: Number(totals?.waiting ?? 0),
    latestMemberMessageId: Number(latest?.id ?? 0),
  };
}

export interface AdminConversation {
  id: number;
  expertSlug: string;
  expertTitle: string;
  memberName: string;
  memberEmail: string;
}

export async function adminConversation(db: Db, id: number): Promise<AdminConversation | null> {
  if (!Number.isSafeInteger(id) || id <= 0) return null;
  const [row] = await db
    .select({ id: conversations.id, expertSlug: conversations.expertSlug, memberName: users.name, memberEmail: users.email })
    .from(conversations)
    .innerJoin(users, eq(users.id, conversations.memberId))
    .where(eq(conversations.id, id))
    .limit(1);
  return row ? { ...row, expertTitle: titleOf(row.expertSlug) } : null;
}

/** The conversation's messages for the admin page: the newest ones, or only those after `afterId`. */
export async function adminMessages(db: Db, id: number, afterId?: number): Promise<ChatMessage[]> {
  return afterId && afterId > 0 ? messagesAfter(db, id, afterId) : latestMessages(db, id);
}

export type AdminChatResult<T = object> = ({ ok: true } & T) | { ok: false; error: string };

/**
 * The owner answers a member as the conversation's expert, with an optional file (CHT-10). The
 * member sees it as the expert's reply; the expert's side counts as having read the conversation.
 */
export async function replyAsExpert(
  db: Db,
  conversationId: number,
  rawBody: string,
  now: Date = new Date(),
  file: IncomingFile | null = null,
): Promise<AdminChatResult<{ message: ChatMessage }>> {
  const conversation = await adminConversation(db, conversationId);
  if (!conversation) return { ok: false, error: "That conversation no longer exists." };
  const body = cleanBody(rawBody);
  if (body === "" && !file) return { ok: false, error: "Please write a message first." };
  if (body.length > chatConfig.messageMaxChars) return { ok: false, error: `Please keep each message under ${chatConfig.messageMaxChars} characters.` };
  // The admin has no daily allowance, but the room left for files still counts.
  const upload = file ? await checkUpload(db, null, file, now) : null;
  if (upload && !upload.ok) return { ok: false, error: upload.error };

  const message = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(chatMessages)
      .values({ conversationId, sender: "expert", senderUserId: null, body, createdAt: now })
      .returning({ id: chatMessages.id, sender: chatMessages.sender, body: chatMessages.body, createdAt: chatMessages.createdAt });
    const attachment = upload?.ok ? await storeAttachment(tx, row.id, null, upload.file, now) : undefined;
    await tx.update(conversations).set({ lastMessageAt: now, lastSender: "expert", expertReadAt: now }).where(eq(conversations.id, conversationId));
    const sent: ChatMessage = { id: row.id, sender: row.sender, body: row.body, createdAt: row.createdAt.toISOString(), ...(attachment ? { attachment } : {}) };
    return sent;
  });
  console.info(`[chat] Admin replied as ${conversation.expertSlug} in conversation ${conversationId}${file ? " with a file" : ""}.`);
  return { ok: true, message };
}

/** Deletes one message. A conversation left with no messages goes too. */
export async function deleteChatMessage(db: Db, messageId: number): Promise<AdminChatResult<{ conversationDeleted: boolean }>> {
  if (!Number.isSafeInteger(messageId) || messageId <= 0) return { ok: false, error: "That message no longer exists." };
  return db.transaction(async (tx) => {
    const [gone] = await tx.delete(chatMessages).where(eq(chatMessages.id, messageId)).returning({ conversationId: chatMessages.conversationId });
    if (!gone) return { ok: false as const, error: "That message no longer exists." };
    const [latest] = await tx
      .select({ createdAt: chatMessages.createdAt, sender: chatMessages.sender })
      .from(chatMessages)
      .where(eq(chatMessages.conversationId, gone.conversationId))
      .orderBy(desc(chatMessages.id))
      .limit(1);
    if (!latest) {
      await tx.delete(conversations).where(eq(conversations.id, gone.conversationId));
    } else {
      await tx.update(conversations).set({ lastMessageAt: latest.createdAt, lastSender: latest.sender }).where(eq(conversations.id, gone.conversationId));
    }
    console.info(`[chat] Admin deleted message ${messageId} in conversation ${gone.conversationId}.`);
    return { ok: true as const, conversationDeleted: !latest };
  });
}

/** Deletes a whole conversation and its messages. */
export async function deleteConversation(db: Db, id: number): Promise<AdminChatResult> {
  if (!Number.isSafeInteger(id) || id <= 0) return { ok: false, error: "That conversation no longer exists." };
  const [gone] = await db.delete(conversations).where(eq(conversations.id, id)).returning({ id: conversations.id });
  if (!gone) return { ok: false, error: "That conversation no longer exists." };
  console.info(`[chat] Admin deleted conversation ${id}.`);
  return { ok: true };
}
