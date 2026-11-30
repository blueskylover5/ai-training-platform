import { currentUser } from "@/accounts/current";
import { handleUnreadRequest } from "@/chat/http";
import { getDb } from "@/db/server";

/** The header's unread count, asked for every few seconds while a logged-in page is open (CHT-07). */
export async function GET(): Promise<Response> {
  return handleUnreadRequest(await currentUser(), getDb());
}
