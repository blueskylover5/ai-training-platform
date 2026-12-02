import { handleAdminFileRequest } from "@/chat/admin-http";
import { getDb } from "@/db/server";
import { adminSettings } from "@/visits/admin-auth";

/** Any file sent in chat, for the admin conversation page (CHT-09, CHT-10). */
export async function GET(request: Request, context: RouteContext<"/admin/api/chats/files/[id]">): Promise<Response> {
  const { id } = await context.params;
  return handleAdminFileRequest(request, id, adminSettings(), getDb());
}
