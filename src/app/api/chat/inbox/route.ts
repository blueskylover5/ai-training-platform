import { currentUser } from "@/accounts/current";
import { handleInboxRequest } from "@/chat/http";
import { getDb } from "@/db/server";

/** The Messages page's rows, asked for every few seconds while it is open (CHT-07). */
export async function GET(): Promise<Response> {
  return handleInboxRequest(await currentUser(), getDb());
}
