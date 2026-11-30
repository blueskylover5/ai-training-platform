import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUser } from "../../src/accounts/sessions";
import { adminChatList, adminConversation, adminMessages, deleteChatMessage, deleteConversation, replyAsExpert } from "../../src/chat/admin";
import { handleAdminChatListRequest, handleAdminMessagesRequest } from "../../src/chat/admin-http";
import { sendMessage, unreadCount } from "../../src/chat/conversations";
import type { DbHandle } from "../../src/db/client";
import { chatMessages, conversations, users } from "../../src/db/schema";
import type { AdminSettings } from "../../src/visits/admin-auth";
import { createTestDb, resetAccountTables } from "../helpers";

const SETTINGS: AdminSettings = { user: "admin", password: "correct horse battery", passwordMinChars: 12 };
const SIGNED_IN = `Basic ${Buffer.from("admin:correct horse battery").toString("base64")}`;
const NOW = new Date("2026-12-01T09:00:00Z");
const later = (seconds: number) => new Date(NOW.getTime() + seconds * 1000);

const maya: SessionUser = { id: 1, name: "Maya", email: "maya@example.com", role: "member", expertSlug: null };
const leo: SessionUser = { id: 2, name: "Leo", email: "leo@example.com", role: "member", expertSlug: null };
const outlierExpert: SessionUser = { id: 3, name: "Outlier expert", email: "outlier@example.com", role: "expert", expertSlug: "outlier" };

let handle: DbHandle;

beforeAll(async () => {
  handle = await createTestDb();
}, 60_000);

afterAll(async () => {
  await handle.close();
});

beforeEach(async () => {
  await resetAccountTables(handle);
  await handle.db.insert(users).values(
    [maya, leo, outlierExpert].map((u) => ({ email: u.email, name: u.name, passwordHash: "x", role: u.role, expertSlug: u.expertSlug })),
  );
  vi.spyOn(console, "info").mockImplementation(() => {});
  // Maya → Outlier (answered), Leo → Mercor (waiting), Maya → Mercor (waiting, newest).
  await sendMessage(handle.db, maya, { expertSlug: "outlier" }, "Maya to Outlier", NOW);
  await sendMessage(handle.db, outlierExpert, { conversationId: 1 }, "Outlier answers Maya", later(10));
  await sendMessage(handle.db, leo, { expertSlug: "mercor" }, "Leo to Mercor", later(20));
  await sendMessage(handle.db, maya, { expertSlug: "mercor" }, "Maya to Mercor", later(30));
});

describe("admin Chats page: every conversation in one place (CHT-09)", () => {
  it("lists every conversation across experts, newest first, with who wrote last", async () => {
    const list = await adminChatList(handle.db);

    expect(list.total).toBe(3);
    expect(list.waiting).toBe(2);
    expect(list.rows.map((r) => [r.expertTitle, r.memberName, r.preview, r.lastSender, r.messages, r.waiting])).toEqual([
      ["Mercor expert", "Maya", "Maya to Mercor", "member", 1, true],
      ["Mercor expert", "Leo", "Leo to Mercor", "member", 1, true],
      ["Outlier expert", "Maya", "Outlier answers Maya", "expert", 2, false],
    ]);
    expect(list.rows[0].memberEmail).toBe("maya@example.com");
  });

  it("filters by expert and by 'waiting for a reply', keeping the overall totals", async () => {
    const outlier = await adminChatList(handle.db, { expertSlug: "outlier" });
    expect(outlier.rows.map((r) => r.id)).toEqual([1]);
    expect(outlier.total).toBe(3);

    const waiting = await adminChatList(handle.db, { waitingOnly: true });
    expect(waiting.rows.map((r) => r.memberName)).toEqual(["Maya", "Leo"]);
    expect(await adminChatList(handle.db, { expertSlug: "outlier", waitingOnly: true })).toMatchObject({ rows: [] });
  });

  it("opens any conversation with all its messages, without marking anything read", async () => {
    expect(await adminConversation(handle.db, 1)).toEqual({
      id: 1,
      expertSlug: "outlier",
      expertTitle: "Outlier expert",
      memberName: "Maya",
      memberEmail: "maya@example.com",
    });
    expect((await adminMessages(handle.db, 1)).map((m) => m.body)).toEqual(["Maya to Outlier", "Outlier answers Maya"]);
    expect((await adminMessages(handle.db, 1, 1)).map((m) => m.body)).toEqual(["Outlier answers Maya"]);
    expect(await adminConversation(handle.db, 999)).toBeNull();
    // Maya hasn't read the Outlier expert's answer, and the admin reading it changes nothing.
    expect(await unreadCount(handle.db, maya)).toBe(1);
  });
});

describe("admin Chats page: replying as the expert (CHT-09)", () => {
  it("adds the reply as the expert's, which the member sees as new", async () => {
    const result = await replyAsExpert(handle.db, 2, "  Hi Leo, the admin here for Mercor.  ", later(60));

    expect(result).toMatchObject({ ok: true, message: { sender: "expert", body: "Hi Leo, the admin here for Mercor." } });
    expect(await unreadCount(handle.db, leo)).toBe(1);
    const [row] = (await adminChatList(handle.db, { expertSlug: "mercor" })).rows.filter((r) => r.id === 2);
    expect(row).toMatchObject({ lastSender: "expert", waiting: false, messages: 2 });
  });

  it("refuses empty replies and conversations that are gone", async () => {
    expect(await replyAsExpert(handle.db, 2, "   ")).toEqual({ ok: false, error: "Please write a message first." });
    expect(await replyAsExpert(handle.db, 999, "Hello")).toEqual({ ok: false, error: "That conversation no longer exists." });
  });
});

describe("admin Chats page: deleting (CHT-09)", () => {
  it("deletes one message and updates who wrote last", async () => {
    // Delete the Outlier expert's answer: Maya wrote last again, so it waits for a reply.
    expect(await deleteChatMessage(handle.db, 2)).toEqual({ ok: true, conversationDeleted: false });
    const [row] = (await adminChatList(handle.db, { expertSlug: "outlier" })).rows;
    expect(row).toMatchObject({ lastSender: "member", waiting: true, messages: 1, preview: "Maya to Outlier" });
    expect(await deleteChatMessage(handle.db, 2)).toEqual({ ok: false, error: "That message no longer exists." });
  });

  it("removes a conversation whose last message is deleted", async () => {
    expect(await deleteChatMessage(handle.db, 3)).toEqual({ ok: true, conversationDeleted: true });
    expect(await adminConversation(handle.db, 2)).toBeNull();
  });

  it("deletes a whole conversation with its messages", async () => {
    expect(await deleteConversation(handle.db, 1)).toEqual({ ok: true });
    expect((await handle.db.select().from(conversations)).map((c) => c.id)).toEqual([2, 3]);
    expect((await handle.db.select().from(chatMessages)).map((m) => m.conversationId)).toEqual([2, 3]);
    expect(await deleteConversation(handle.db, 1)).toEqual({ ok: false, error: "That conversation no longer exists." });
  });
});

describe("admin Chats page: live updates need the admin password (CHT-09)", () => {
  const request = (path: string, authorization?: string) =>
    new Request(`https://www.ai-solver.support${path}`, { headers: authorization ? { authorization } : {} });

  it("asks for the password, and answers 'not found' while no admin password is set", async () => {
    expect((await handleAdminChatListRequest(request("/admin/api/chats"), SETTINGS, handle.db)).status).toBe(401);
    expect((await handleAdminChatListRequest(request("/admin/api/chats", SIGNED_IN), { ...SETTINGS, password: undefined }, handle.db)).status).toBe(404);
    expect((await handleAdminMessagesRequest(request("/admin/api/chats/1"), "1", SETTINGS, handle.db)).status).toBe(401);
  });

  it("lists with the filters from the address, and hands over new messages", async () => {
    const list = await (await handleAdminChatListRequest(request("/admin/api/chats?expert=mercor&waiting=1", SIGNED_IN), SETTINGS, handle.db)).json();
    expect(list.rows.map((r: { memberName: string }) => r.memberName)).toEqual(["Maya", "Leo"]);

    const fresh = await (await handleAdminMessagesRequest(request("/admin/api/chats/1?after=1", SIGNED_IN), "1", SETTINGS, handle.db)).json();
    expect(fresh.messages.map((m: { body: string }) => m.body)).toEqual(["Outlier answers Maya"]);
    expect((await handleAdminMessagesRequest(request("/admin/api/chats/999", SIGNED_IN), "999", SETTINGS, handle.db)).status).toBe(404);
  });
});
