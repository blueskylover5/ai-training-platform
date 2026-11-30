import { currentUser } from "@/accounts/current";
import { handleSendRequest } from "@/chat/http";
import { getDb } from "@/db/server";

/** Sends one chat message (CHT-02, CHT-03). POST only, so it is never prerendered. */
export async function POST(request: Request): Promise<Response> {
  return handleSendRequest(request, await currentUser(), getDb());
}
