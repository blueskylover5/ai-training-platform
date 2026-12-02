import { handleAdminMessagesRequest, handleAdminReplyRequest } from "@/chat/admin-http";
import { getDb } from "@/db/server";
import { adminSettings } from "@/visits/admin-auth";

/** New messages in one conversation, for the admin conversation page (CHT-09). */
export async function GET(request: Request, context: RouteContext<"/admin/api/chats/[id]">): Promise<Response> {
  const { id } = await context.params;
  return handleAdminMessagesRequest(request, id, adminSettings(), getDb());
}

/** The owner replies as the conversation's expert, with an optional file (CHT-09, CHT-10). */
export async function POST(request: Request, context: RouteContext<"/admin/api/chats/[id]">): Promise<Response> {
  const { id } = await context.params;
  return handleAdminReplyRequest(request, id, adminSettings(), getDb());
}
