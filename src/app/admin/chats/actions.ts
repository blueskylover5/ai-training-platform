"use server";

import { headers } from "next/headers";
import { deleteChatMessage, deleteConversation, type AdminChatResult } from "@/chat/admin";
import { getDb } from "@/db/server";
import { adminAccess, adminSettings } from "@/visits/admin-auth";

/*
 * The admin Chats page's Server Actions (CHT-09). proxy.ts asks for the admin password before the
 * page loads; each action checks it again, because Server Actions can be called directly. Replies go
 * to POST /admin/api/chats/<id> instead, because they can carry a file (CHT-10).
 */

const denied = { ok: false as const, error: "Please sign in to the admin pages again." };

async function allowed(): Promise<boolean> {
  return adminAccess((await headers()).get("authorization"), adminSettings()) === "allowed";
}

const asId = (value: unknown) => (typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? value : 0);

export async function deleteMessageAction(messageId: unknown): Promise<AdminChatResult<{ conversationDeleted: boolean }>> {
  if (!(await allowed())) return denied;
  return deleteChatMessage(getDb(), asId(messageId));
}

export async function deleteConversationAction(conversationId: unknown): Promise<AdminChatResult> {
  if (!(await allowed())) return denied;
  return deleteConversation(getDb(), asId(conversationId));
}
