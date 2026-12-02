import type { Db } from "../db/client";
import { findExpert } from "../experts/demo";
import { adminGate, type AdminSettings } from "../visits/admin-auth";
import { adminChatList, adminConversation, adminMessages, replyAsExpert } from "./admin";
import { attachmentById, fileResponse } from "./attachments";
import { fromThisSite, readMessageForm } from "./http";

/*
 * The admin Chats page's addresses (CHT-09): the list and an open conversation ask for updates every
 * few seconds, replies go out here, and files open here (CHT-10). proxy.ts asks for the admin
 * password before they run; they check it again here.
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

/**
 * POST /admin/api/chats/<id>: the owner replies as the conversation's expert, with an optional file.
 * Browsers send the admin password to any site's requests, so only this site's own pages may post.
 */
export async function handleAdminReplyRequest(request: Request, id: string, settings: AdminSettings, db: Db): Promise<Response> {
  if (!fromThisSite(request)) return json({ error: "Not allowed." }, 403);
  const refused = adminGate(request.headers.get("authorization"), settings);
  if (refused) return refused;
  const form = await readMessageForm(request);
  if (form instanceof Response) return form;
  const result = await replyAsExpert(db, Number(id), form.body, new Date(), form.file);
  return result.ok ? json({ message: result.message }, 201) : json({ error: result.error }, 400);
}

/** GET /admin/api/chats/files/<number>: any file sent in chat. `?download=1` saves a picture instead of showing it. */
export async function handleAdminFileRequest(request: Request, id: string, settings: AdminSettings, db: Db): Promise<Response> {
  const refused = adminGate(request.headers.get("authorization"), settings);
  if (refused) return refused;
  const file = await attachmentById(db, Number(id));
  if (!file) return json({ error: "Not found." }, 404);
  return fileResponse(file, new URL(request.url).searchParams.get("download") === "1");
}
