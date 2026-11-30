import type { Db } from "../db/client";
import { findExpert } from "../experts/demo";
import { adminGate, type AdminSettings } from "../visits/admin-auth";
import { adminChatList, adminConversation, adminMessages } from "./admin";

/*
 * The admin Chats page's live updates (CHT-09): the list and an open conversation ask these every
 * few seconds. proxy.ts asks for the admin password before they run; they check it again here.
 */

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "cache-control": "no-store", "x-robots-tag": "noindex" } });

/** GET /admin/api/chats?expert=<address>&waiting=1 */
export async function handleAdminChatListRequest(request: Request, settings: AdminSettings, db: Db): Promise<Response> {
  const refused = adminGate(request.headers.get("authorization"), settings);
  if (refused) return refused;
  const params = new URL(request.url).searchParams;
  const expert = params.get("expert");
  return json(await adminChatList(db, { expertSlug: expert && findExpert(expert) ? expert : null, waitingOnly: params.get("waiting") === "1" }));
}

/** GET /admin/api/chats/<id>?after=<message id> */
export async function handleAdminMessagesRequest(request: Request, id: string, settings: AdminSettings, db: Db): Promise<Response> {
  const refused = adminGate(request.headers.get("authorization"), settings);
  if (refused) return refused;
  const conversation = await adminConversation(db, Number(id));
  // A conversation deleted meanwhile (here or in another tab): the page says so.
  if (!conversation) return json({ error: "Not found." }, 404);
  const after = Number.parseInt(new URL(request.url).searchParams.get("after") ?? "0", 10) || 0;
  return json({ messages: await adminMessages(db, conversation.id, after) });
}
