import { currentUser } from "@/accounts/current";
import { handleFileRequest } from "@/chat/http";
import { getDb } from "@/db/server";

/** A file sent in one of the signed-in account's conversations (CHT-10); nobody else's. */
export async function GET(request: Request, context: RouteContext<"/api/chat/files/[id]">): Promise<Response> {
  const { id } = await context.params;
  return handleFileRequest(request, id, await currentUser(), getDb());
}
