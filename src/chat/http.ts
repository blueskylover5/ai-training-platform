import { z } from "zod";
import type { SessionUser } from "../accounts/sessions";
import { chatConfig } from "../config";
import type { Db } from "../db/client";
import { fileResponse, type IncomingFile } from "./attachments";
import { attachmentFor, conversationFor, inbox, latestIncomingId, markRead, messagesAfter, sendMessage, sideOf, unreadCount } from "./conversations";
import { inboxRows } from "./inbox-view";

/*
 * The chat's addresses (CHT-02, CHT-05, CHT-07, CHT-10, ADR 0010), kept apart from the route files so
 * tests can call them with a plain Request and a signed-in person. Answers are never cached.
 */

export const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "cache-control": "no-store", "x-robots-tag": "noindex" } });

/**
 * State-changing requests must come from this site's own pages. Browsers say where a request comes
 * from (Sec-Fetch-Site, or Origin in older ones); the session cookie is also SameSite=Lax.
 */
export function fromThisSite(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site !== null) return site === "same-origin";
  const origin = request.headers.get("origin");
  if (origin === null) return true;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

/** GET: messages after `?after=<id>` in one conversation. Opening them marks them read. */
export async function handleMessagesRequest(
  request: Request,
  conversationId: string,
  user: SessionUser | null,
  db: Db,
): Promise<Response> {
  if (!user) return json({ error: "Please log in again." }, 401);
  const access = await conversationFor(db, user, Number(conversationId));
  if (!access) return json({ error: "Not found." }, 404);
  const after = Number.parseInt(new URL(request.url).searchParams.get("after") ?? "0", 10) || 0;
  const messages = await messagesAfter(db, access.id, after);
  // Only new messages from the other side change what this side has read.
  if (messages.some((m) => m.sender !== access.side)) await markRead(db, access);
  return json({ messages });
}

const sendSchema = z.union([
  z.object({ expertSlug: z.string().min(1).max(80), body: z.string() }),
  z.object({ conversationId: z.number().int().positive(), body: z.string() }),
]);

/** What a message form carried: its text, its file (CHT-10), and its other fields. */
export interface MessageForm {
  body: string;
  file: IncomingFile | null;
  fields: Record<string, unknown>;
}

const tooBig = () => json({ error: `Files can be up to ${Math.round(chatConfig.attachment.maxBytes / 1_000_000)} MB.` }, 413);

/**
 * Reads a message the page sent: a form with an optional "file" (pages send these), or JSON (pages
 * opened before files existed). Anything much bigger than a message and a file isn't from our page.
 */
export async function readMessageForm(request: Request): Promise<MessageForm | Response> {
  const textLimit = chatConfig.messageMaxChars * 4 + 200;
  const type = request.headers.get("content-type") ?? "";
  if (type.startsWith("multipart/form-data")) {
    if (Number(request.headers.get("content-length") ?? 0) > chatConfig.attachment.maxBytes + textLimit + 16_000) return tooBig();
    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return json({ error: "Bad request." }, 400);
    }
    const body = form.get("body");
    const upload = form.get("file");
    if (typeof body === "string" && body.length > textLimit) return json({ error: "That message is too long." }, 413);
    let file: IncomingFile | null = null;
    if (upload instanceof Blob && upload.size > 0) {
      if (upload.size > chatConfig.attachment.maxBytes) return tooBig();
      file = { name: "name" in upload && typeof upload.name === "string" ? upload.name : "file", type: upload.type, data: new Uint8Array(await upload.arrayBuffer()) };
    }
    const fields: Record<string, unknown> = {};
    for (const key of ["expertSlug", "conversationId"]) {
      const value = form.get(key);
      if (typeof value === "string" && value !== "") fields[key] = key === "conversationId" ? Number(value) : value;
    }
    return { body: typeof body === "string" ? body : "", file, fields };
  }

  const text = await request.text();
  if (text.length > textLimit) return json({ error: "That message is too long." }, 413);
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return json({ error: "Bad request." }, 400);
  }
  if (typeof parsed !== "object" || parsed === null) return json({ error: "Bad request." }, 400);
  const { body, ...fields } = parsed as Record<string, unknown>;
  return { body: typeof body === "string" ? body : "", file: null, fields };
}

/** POST: send one message, to an expert profile (starting the chat) or in an existing conversation. */
export async function handleSendRequest(request: Request, user: SessionUser | null, db: Db): Promise<Response> {
  if (!fromThisSite(request)) return json({ error: "Not allowed." }, 403);
  if (!user) return json({ error: "Please log in again." }, 401);

  const form = await readMessageForm(request);
  if (form instanceof Response) return form;
  const parsed = sendSchema.safeParse({ ...form.fields, body: form.body });
  if (!parsed.success) return json({ error: "Bad request." }, 400);

  const target = "expertSlug" in parsed.data ? { expertSlug: parsed.data.expertSlug } : { conversationId: parsed.data.conversationId };
  const result = await sendMessage(db, user, target, parsed.data.body, new Date(), form.file);
  switch (result.status) {
    case "sent":
      return json({ conversationId: result.conversationId, message: result.message }, 201);
    case "invalid":
      return json({ error: result.error }, 400);
    case "limited":
      return json({ error: result.error }, 429);
    case "not-allowed":
      return json({ error: "Expert accounts reply to members; they can't start new chats." }, 403);
    case "not-found":
      return json({ error: "Not found." }, 404);
  }
}

/**
 * GET: how many conversations have something new, for the header badge (CHT-07), and the newest
 * message the other side sent, so the page can chime when it changes (CHT-12).
 */
export async function handleUnreadRequest(user: SessionUser | null, db: Db): Promise<Response> {
  if (!user) return json({ error: "Please log in again." }, 401);
  const [unread, latestIncoming] = await Promise.all([unreadCount(db, user), latestIncomingId(db, user)]);
  return json({ unread, latestIncoming });
}

/**
 * GET /api/chat/files/<number>: a file sent in one of this account's conversations (CHT-10). Anyone
 * else gets "not found" (CHT-05). `?download=1` saves a picture instead of showing it.
 */
export async function handleFileRequest(request: Request, id: string, user: SessionUser | null, db: Db): Promise<Response> {
  if (!user) return json({ error: "Please log in again." }, 401);
  const file = await attachmentFor(db, user, Number(id));
  if (!file) return json({ error: "Not found." }, 404);
  return fileResponse(file, new URL(request.url).searchParams.get("download") === "1");
}

/** GET: the Messages page's rows, newest first, so the page stays current without reloading (CHT-07). */
export async function handleInboxRequest(user: SessionUser | null, db: Db): Promise<Response> {
  if (!user) return json({ error: "Please log in again." }, 401);
  const side = sideOf(user);
  return json({ rows: inboxRows(await inbox(db, user), side) });
}
