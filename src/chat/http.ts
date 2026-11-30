import { z } from "zod";
import type { SessionUser } from "../accounts/sessions";
import { chatConfig } from "../config";
import type { Db } from "../db/client";
import { conversationFor, inbox, markRead, messagesAfter, sendMessage, sideOf, unreadCount } from "./conversations";
import { inboxRows } from "./inbox-view";

/*
 * The chat's addresses (CHT-02, CHT-05, CHT-07, ADR 0010), kept apart from the route files so tests
 * can call them with a plain Request and a signed-in person. Answers are never cached.
 */

const json = (body: unknown, status = 200) =>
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

/** POST: send one message, to an expert profile (starting the chat) or in an existing conversation. */
export async function handleSendRequest(request: Request, user: SessionUser | null, db: Db): Promise<Response> {
  if (!fromThisSite(request)) return json({ error: "Not allowed." }, 403);
  if (!user) return json({ error: "Please log in again." }, 401);

  const text = await request.text();
  // A message plus a little JSON around it; anything much bigger isn't from our page.
  if (text.length > chatConfig.messageMaxChars * 4 + 200) return json({ error: "That message is too long." }, 413);
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return json({ error: "Bad request." }, 400);
  }
  const parsed = sendSchema.safeParse(body);
  if (!parsed.success) return json({ error: "Bad request." }, 400);

  const target = "expertSlug" in parsed.data ? { expertSlug: parsed.data.expertSlug } : { conversationId: parsed.data.conversationId };
  const result = await sendMessage(db, user, target, parsed.data.body);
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

/** GET: how many conversations have something new, for the header badge (CHT-07). */
export async function handleUnreadRequest(user: SessionUser | null, db: Db): Promise<Response> {
  if (!user) return json({ error: "Please log in again." }, 401);
  return json({ unread: await unreadCount(db, user) });
}

/** GET: the Messages page's rows, newest first, so the page stays current without reloading (CHT-07). */
export async function handleInboxRequest(user: SessionUser | null, db: Db): Promise<Response> {
  if (!user) return json({ error: "Please log in again." }, 401);
  const side = sideOf(user);
  return json({ rows: inboxRows(await inbox(db, user), side) });
}
