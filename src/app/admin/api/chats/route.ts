import { handleAdminChatListRequest } from "@/chat/admin-http";
import { getDb } from "@/db/server";
import { adminSettings } from "@/visits/admin-auth";

/** The admin Chats list, asked for every few seconds while the page is open (CHT-09). */
export async function GET(request: Request): Promise<Response> {
  return handleAdminChatListRequest(request, adminSettings(), getDb());
}
