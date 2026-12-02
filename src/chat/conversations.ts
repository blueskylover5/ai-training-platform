import { and, count, desc, eq, gt, inArray, isNull, lt, max, ne, or, sql } from "drizzle-orm";
import type { SessionUser } from "../accounts/sessions";
import { chatConfig } from "../config";
import type { Db } from "../db/client";
import { chatAttachments, chatMessages, conversations, users } from "../db/schema";
import { findExpert } from "../experts/demo";
import { checkUpload, storeAttachment, type IncomingFile, type StoredFile } from "./attachments";
import type { ChatAttachment } from "./files";

/*
 * One-to-one chat between members and experts (CHT-01 to CHT-08, ADR 0010). There are no group
 * chats or channels: every conversation has exactly one member and one expert profile. Members
 * start conversations; an expert account (linked by the admin, CHT-04) answers the conversations
 * of its expert profile and can't start new ones. Everyone sees only their own conversations.
 */

export type Side = "member" | "expert";

/** A message as the browser receives it. */
export interface ChatMessage {
  id: number;
  sender: Side;
  /** Empty when the message is only a file. */
  body: string;
  /** ISO 8601, UTC. */
  createdAt: string;
  /** The file sent with the message (CHT-10); absent when there is none. */
  attachment?: ChatAttachment;
}

export interface ConversationAccess {
  id: number;
  side: Side;
  memberId: number;
  memberName: string;
  expertSlug: string;
}

/** Which side of a conversation an account is on: expert accounts answer for their profile. */
export function sideOf(user: SessionUser): Side {
  return user.role === "expert" && user.expertSlug ? "expert" : "member";
}

interface MessageRow {
  id: number;
  sender: Side;
  body: string;
  createdAt: Date;
  attachmentId: number | null;
  attachmentName: string | null;
  attachmentSize: number | null;
  attachmentKind: "image" | "file" | null;
}

export const toMessage = (row: MessageRow): ChatMessage => ({
  id: row.id,
  sender: row.sender,
  body: row.body,
  createdAt: row.createdAt.toISOString(),
  ...(row.attachmentId !== null
    ? { attachment: { id: row.attachmentId, name: row.attachmentName ?? "file", size: row.attachmentSize ?? 0, image: row.attachmentKind === "image" } }
    : {}),
});

/** A message's columns with its file's details (never the file itself); use with `withAttachments`. */
export const messageColumns = {
  id: chatMessages.id,
  sender: chatMessages.sender,
  body: chatMessages.body,
  createdAt: chatMessages.createdAt,
  attachmentId: chatAttachments.id,
  attachmentName: chatAttachments.name,
  attachmentSize: chatAttachments.size,
  attachmentKind: chatAttachments.kind,
};

/** Joins each message's file, if it has one. */
export const withAttachments = eq(chatAttachments.messageId, chatMessages.id);

/** The conversation with this id, if `user` is one of its two sides (CHT-05); otherwise null. */
export async function conversationFor(db: Db, user: SessionUser, id: number): Promise<ConversationAccess | null> {
  if (!Number.isSafeInteger(id) || id <= 0) return null;
  const side = sideOf(user);
  const [row] = await db
    .select({ id: conversations.id, memberId: conversations.memberId, memberName: users.name, expertSlug: conversations.expertSlug })
    .from(conversations)
    .innerJoin(users, eq(users.id, conversations.memberId))
    .where(
      and(
        eq(conversations.id, id),
        side === "expert" ? eq(conversations.expertSlug, user.expertSlug ?? "") : eq(conversations.memberId, user.id),
      ),
    )
    .limit(1);
  return row ? { ...row, side } : null;
}

/** A member's conversation with an expert profile, or null before their first message. */
export async function memberConversation(db: Db, user: SessionUser, expertSlug: string): Promise<ConversationAccess | null> {
  if (sideOf(user) !== "member") return null;
  const [row] = await db
    .select({ id: conversations.id })
    .from(conversations)
    .where(and(eq(conversations.memberId, user.id), eq(conversations.expertSlug, expertSlug)))
    .limit(1);
  return row ? { id: row.id, side: "member", memberId: user.id, memberName: user.name, expertSlug } : null;
}

/** The newest `limit` messages, oldest first. */
export async function latestMessages(db: Db, conversationId: number, limit: number = chatConfig.historyShown): Promise<ChatMessage[]> {
  const rows = await db
    .select(messageColumns)
    .from(chatMessages)
    .leftJoin(chatAttachments, withAttachments)
    .where(eq(chatMessages.conversationId, conversationId))
    .orderBy(desc(chatMessages.id))
    .limit(limit);
  return rows.reverse().map(toMessage);
}

/** Messages newer than `afterId`, oldest first: what the browser asks for every few seconds. */
export async function messagesAfter(db: Db, conversationId: number, afterId: number): Promise<ChatMessage[]> {
  const rows = await db
    .select(messageColumns)
    .from(chatMessages)
    .leftJoin(chatAttachments, withAttachments)
    .where(and(eq(chatMessages.conversationId, conversationId), gt(chatMessages.id, Math.max(0, afterId))))
    .orderBy(chatMessages.id)
    .limit(chatConfig.historyShown);
  return rows.map(toMessage);
}

/** Records that this side has seen the conversation up to now (CHT-07). */
export async function markRead(db: Db, access: ConversationAccess, now: Date = new Date()): Promise<void> {
  await db
    .update(conversations)
    .set(access.side === "member" ? { memberReadAt: now } : { expertReadAt: now })
    .where(eq(conversations.id, access.id));
}

export type SendTarget = { expertSlug: string } | { conversationId: number };

export type SendResult =
  | { status: "sent"; conversationId: number; message: ChatMessage }
  | { status: "invalid"; error: string }
  /** CHT-03: expert accounts reply; they can't start conversations. */
  | { status: "not-allowed" }
  | { status: "not-found" }
  | { status: "limited"; error: string };

/** Line breaks as "\n", no space at either end. */
export const cleanBody = (body: string) => body.replace(/\r\n?/g, "\n").trim();

/** Sends a message, with an optional file (CHT-10). A message may be only a file, but not empty. */
export async function sendMessage(
  db: Db,
  user: SessionUser,
  target: SendTarget,
  rawBody: string,
  now: Date = new Date(),
  file: IncomingFile | null = null,
): Promise<SendResult> {
  const body = cleanBody(rawBody);
  if (body === "" && !file) return { status: "invalid", error: "Please write a message first." };
  if (body.length > chatConfig.messageMaxChars) {
    return { status: "invalid", error: `Please keep each message under ${chatConfig.messageMaxChars} characters.` };
  }

  // CHT-06: a limit on messages per minute per account.
  const [{ n: lastMinute }] = await db
    .select({ n: count() })
    .from(chatMessages)
    .where(and(eq(chatMessages.senderUserId, user.id), gt(chatMessages.createdAt, new Date(now.getTime() - 60_000))));
  if (lastMinute >= chatConfig.messagesPerMinute) {
    return { status: "limited", error: "You're sending messages very quickly. Please wait a minute and try again." };
  }

  // The file is checked before anything is created, so a refused file leaves no empty conversation.
  const upload = file ? await checkUpload(db, user.id, file, now) : null;
  if (upload && !upload.ok) return { status: upload.status, error: upload.error };

  const side = sideOf(user);
  let access: ConversationAccess | null;
  if ("conversationId" in target) {
    access = await conversationFor(db, user, target.conversationId);
    if (!access) return { status: "not-found" };
  } else {
    if (side !== "member") return { status: "not-allowed" };
    if (!findExpert(target.expertSlug)) return { status: "not-found" };
    access = await memberConversation(db, user, target.expertSlug);
    if (!access) {
      // CHT-06: a limit on new conversations per day, against messaging every expert at once.
      const [{ n: today }] = await db
        .select({ n: count() })
        .from(conversations)
        .where(and(eq(conversations.memberId, user.id), gt(conversations.createdAt, new Date(now.getTime() - 24 * 60 * 60 * 1000))));
      if (today >= chatConfig.newChatsPerDay) {
        return { status: "limited", error: "You've started a lot of new chats today. Please try again tomorrow." };
      }
      await db
        .insert(conversations)
        .values({ memberId: user.id, expertSlug: target.expertSlug, createdAt: now, lastMessageAt: now, lastSender: "member" })
        .onConflictDoNothing();
      access = await memberConversation(db, user, target.expertSlug);
      if (!access) return { status: "not-found" };
    }
  }

  const conversation = access;
  const message = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(chatMessages)
      .values({ conversationId: conversation.id, sender: conversation.side, senderUserId: user.id, body, createdAt: now })
      .returning({ id: chatMessages.id, sender: chatMessages.sender, body: chatMessages.body, createdAt: chatMessages.createdAt });
    const attachment = upload?.ok ? await storeAttachment(tx, row.id, user.id, upload.file, now) : undefined;
    await tx
      .update(conversations)
      .set({
        lastMessageAt: now,
        lastSender: conversation.side,
        // Writing a message means you've read everything before it.
        ...(conversation.side === "member" ? { memberReadAt: now } : { expertReadAt: now }),
      })
      .where(eq(conversations.id, conversation.id));
    const sent: ChatMessage = { id: row.id, sender: row.sender, body: row.body, createdAt: row.createdAt.toISOString(), ...(attachment ? { attachment } : {}) };
    return sent;
  });
  return { status: "sent", conversationId: conversation.id, message };
}

export interface InboxEntry {
  conversationId: number;
  expertSlug: string;
  memberName: string;
  lastMessage: ChatMessage | null;
  unread: boolean;
}

/** Unread: the other side wrote last, after this side last looked. */
function unreadFor(side: Side) {
  const readAt = side === "member" ? conversations.memberReadAt : conversations.expertReadAt;
  return and(eq(conversations.lastSender, side === "member" ? "expert" : "member"), or(isNull(readAt), lt(readAt, conversations.lastMessageAt)));
}

function ownedBy(user: SessionUser) {
  return sideOf(user) === "expert" ? eq(conversations.expertSlug, user.expertSlug ?? "") : eq(conversations.memberId, user.id);
}

/** The Messages page: this account's conversations, newest first (CHT-07). */
export async function inbox(db: Db, user: SessionUser, limit: number = chatConfig.inboxSize): Promise<InboxEntry[]> {
  const side = sideOf(user);
  const rows = await db
    .select({
      conversationId: conversations.id,
      expertSlug: conversations.expertSlug,
      memberName: users.name,
      unread: sql<boolean>`coalesce(${unreadFor(side)!}, false)`,
    })
    .from(conversations)
    .innerJoin(users, eq(users.id, conversations.memberId))
    .where(ownedBy(user))
    .orderBy(desc(conversations.lastMessageAt), desc(conversations.id))
    .limit(limit);
  if (rows.length === 0) return [];

  const last = await db
    .selectDistinctOn([chatMessages.conversationId], { conversationId: chatMessages.conversationId, ...messageColumns })
    .from(chatMessages)
    .leftJoin(chatAttachments, withAttachments)
    .where(inArray(chatMessages.conversationId, rows.map((r) => r.conversationId)))
    .orderBy(chatMessages.conversationId, desc(chatMessages.id));
  const byConversation = new Map(last.map((m) => [m.conversationId, toMessage(m)]));
  return rows.map((r) => ({ ...r, unread: Boolean(r.unread), lastMessage: byConversation.get(r.conversationId) ?? null }));
}

/**
 * The newest message the other side has sent this account, by number (0 for none). The header
 * watches it to chime when a message arrives (CHT-12); message numbers only ever go up.
 */
export async function latestIncomingId(db: Db, user: SessionUser): Promise<number> {
  const [row] = await db
    .select({ id: max(chatMessages.id) })
    .from(chatMessages)
    .innerJoin(conversations, eq(conversations.id, chatMessages.conversationId))
    .where(and(ownedBy(user), ne(chatMessages.sender, sideOf(user))));
  return Number(row?.id ?? 0);
}

/** A file sent in one of this account's conversations (CHT-10); null for anyone else's (CHT-05). */
export async function attachmentFor(db: Db, user: SessionUser, id: number): Promise<StoredFile | null> {
  if (!Number.isSafeInteger(id) || id <= 0) return null;
  const [row] = await db
    .select({ name: chatAttachments.name, kind: chatAttachments.kind, contentType: chatAttachments.contentType, data: chatAttachments.data })
    .from(chatAttachments)
    .innerJoin(chatMessages, eq(chatMessages.id, chatAttachments.messageId))
    .innerJoin(conversations, eq(conversations.id, chatMessages.conversationId))
    .where(and(eq(chatAttachments.id, id), ownedBy(user)))
    .limit(1);
  return row ?? null;
}

/** How many conversations have messages this account hasn't seen: the badge in the header. */
export async function unreadCount(db: Db, user: SessionUser): Promise<number> {
  const [row] = await db
    .select({ n: count() })
    .from(conversations)
    .where(and(ownedBy(user), unreadFor(sideOf(user))));
  return row?.n ?? 0;
}
