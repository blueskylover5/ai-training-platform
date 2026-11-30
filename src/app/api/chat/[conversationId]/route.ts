import { currentUser } from "@/accounts/current";
import { handleMessagesRequest } from "@/chat/http";
import { getDb } from "@/db/server";

/** New messages in one conversation, asked for every few seconds while it is open (CHT-02). */
export async function GET(request: Request, context: RouteContext<"/api/chat/[conversationId]">): Promise<Response> {
  const { conversationId } = await context.params;
  return handleMessagesRequest(request, conversationId, await currentUser(), getDb());
}
