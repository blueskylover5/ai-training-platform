import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { SessionUser } from "../../src/accounts/sessions";
import {
  conversationFor,
  inbox,
  latestMessages,
  markRead,
  memberConversation,
  messagesAfter,
  sendMessage,
  unreadCount,
} from "../../src/chat/conversations";
import { chatConfig } from "../../src/config";
import { demoExperts } from "../../src/experts/demo";
import type { DbHandle } from "../../src/db/client";
import { chatMessages, conversations, users } from "../../src/db/schema";
import { createTestDb, resetAccountTables } from "../helpers";

const NOW = new Date("2026-11-30T09:00:00Z");
const later = (seconds: number) => new Date(NOW.getTime() + seconds * 1000);

let handle: DbHandle;

const maya: SessionUser = { id: 1, name: "Maya", email: "maya@example.com", role: "member", expertSlug: null };
const leo: SessionUser = { id: 2, name: "Leo", email: "leo@example.com", role: "member", expertSlug: null };
/** The account the admin linked to the demo expert "outlier" (CHT-04). */
const expert: SessionUser = { id: 3, name: "Team member", email: "team@example.com", role: "expert", expertSlug: "outlier" };
const otherExpert: SessionUser = { id: 4, name: "Other team member", email: "other@example.com", role: "expert", expertSlug: "mercor" };

beforeAll(async () => {
  handle = await createTestDb();
}, 60_000);

afterAll(async () => {
  await handle.close();
});

beforeEach(async () => {
  await resetAccountTables(handle);
  await handle.db.insert(users).values(
    [maya, leo, expert, otherExpert].map((u) => ({ email: u.email, name: u.name, passwordHash: "x", role: u.role, expertSlug: u.expertSlug })),
  );
});

describe("one-to-one chat (CHT-01 to CHT-03)", () => {
  it("starts a conversation with the member's first message, one per member and expert", async () => {
    expect(await memberConversation(handle.db, maya, "outlier")).toBeNull();

    const first = await sendMessage(handle.db, maya, { expertSlug: "outlier" }, "  Hello!\r\nI'm stuck on onboarding.  ", NOW);
    const second = await sendMessage(handle.db, maya, { expertSlug: "outlier" }, "Are you there?", later(5));

    expect(first).toMatchObject({ status: "sent", conversationId: 1, message: { id: 1, sender: "member", body: "Hello!\nI'm stuck on onboarding." } });
    expect(second).toMatchObject({ status: "sent", conversationId: 1 });
    expect(await handle.db.select().from(conversations)).toHaveLength(1);
    expect((await latestMessages(handle.db, 1)).map((m) => m.body)).toEqual(["Hello!\nI'm stuck on onboarding.", "Are you there?"]);
  });

  it("lets the linked expert account reply, but not start chats (CHT-03)", async () => {
    await sendMessage(handle.db, maya, { expertSlug: "outlier" }, "Hello", NOW);

    expect(await sendMessage(handle.db, expert, { conversationId: 1 }, "Hi Maya, how can I help?", later(10))).toMatchObject({
      status: "sent",
      message: { sender: "expert" },
    });
    expect(await sendMessage(handle.db, expert, { expertSlug: "mercor" }, "Hi", NOW)).toEqual({ status: "not-allowed" });
  });

  it("refuses empty and over-long messages, and experts that don't exist", async () => {
    expect(await sendMessage(handle.db, maya, { expertSlug: "outlier" }, "   \n ", NOW)).toEqual({
      status: "invalid",
      error: "Please write a message first.",
    });
    expect((await sendMessage(handle.db, maya, { expertSlug: "outlier" }, "x".repeat(chatConfig.messageMaxChars + 1), NOW)).status).toBe("invalid");
    expect(await sendMessage(handle.db, maya, { expertSlug: "nobody-99" }, "Hello", NOW)).toEqual({ status: "not-found" });
    expect(await handle.db.select().from(conversations)).toHaveLength(0);
  });
});

describe("privacy: only the two sides see a conversation (CHT-05)", () => {
  it("shows a conversation to its member and its expert account only", async () => {
    await sendMessage(handle.db, maya, { expertSlug: "outlier" }, "Private question", NOW);

    expect(await conversationFor(handle.db, maya, 1)).toMatchObject({ id: 1, side: "member", memberName: "Maya", expertSlug: "outlier" });
    expect(await conversationFor(handle.db, expert, 1)).toMatchObject({ id: 1, side: "expert" });
    expect(await conversationFor(handle.db, leo, 1)).toBeNull();
    expect(await conversationFor(handle.db, otherExpert, 1)).toBeNull();
    expect(await conversationFor(handle.db, maya, 999)).toBeNull();
    expect(await conversationFor(handle.db, maya, Number.NaN)).toBeNull();
  });

  it("won't let anyone else write into it", async () => {
    await sendMessage(handle.db, maya, { expertSlug: "outlier" }, "Private question", NOW);

    expect(await sendMessage(handle.db, leo, { conversationId: 1 }, "Hi", NOW)).toEqual({ status: "not-found" });
    expect(await sendMessage(handle.db, otherExpert, { conversationId: 1 }, "Hi", NOW)).toEqual({ status: "not-found" });
    expect(await handle.db.select().from(chatMessages)).toHaveLength(1);
  });

  it("an expert account with no profile linked is just a member", async () => {
    const unlinked: SessionUser = { ...expert, role: "member", expertSlug: null };
    await sendMessage(handle.db, maya, { expertSlug: "outlier" }, "Hello", NOW);
    expect(await conversationFor(handle.db, unlinked, 1)).toBeNull();
  });
});

describe("new messages, unread marks and the Messages page (CHT-02, CHT-07)", () => {
  it("hands out only messages newer than the last one the browser has", async () => {
    await sendMessage(handle.db, maya, { expertSlug: "outlier" }, "One", NOW);
    await sendMessage(handle.db, expert, { conversationId: 1 }, "Two", later(1));
    await sendMessage(handle.db, maya, { conversationId: 1 }, "Three", later(2));

    expect((await messagesAfter(handle.db, 1, 1)).map((m) => m.body)).toEqual(["Two", "Three"]);
    expect(await messagesAfter(handle.db, 1, 3)).toEqual([]);
    expect((await latestMessages(handle.db, 1, 2)).map((m) => m.body)).toEqual(["Two", "Three"]);
  });

  it("marks a conversation unread for the side that hasn't seen the other's newest message", async () => {
    await sendMessage(handle.db, maya, { expertSlug: "outlier" }, "Hello", NOW);
    expect(await unreadCount(handle.db, expert)).toBe(1);
    expect(await unreadCount(handle.db, maya)).toBe(0);

    const asExpert = (await conversationFor(handle.db, expert, 1))!;
    await markRead(handle.db, asExpert, later(1));
    expect(await unreadCount(handle.db, expert)).toBe(0);

    await sendMessage(handle.db, expert, { conversationId: 1 }, "Hi!", later(2));
    expect(await unreadCount(handle.db, maya)).toBe(1);
    expect(await unreadCount(handle.db, expert)).toBe(0);
    expect(await unreadCount(handle.db, otherExpert)).toBe(0);
  });

  it("lists each side's conversations, newest first, with the last message", async () => {
    await sendMessage(handle.db, maya, { expertSlug: "outlier" }, "To Outlier", NOW);
    await sendMessage(handle.db, maya, { expertSlug: "mercor" }, "To Mercor", later(1));
    await sendMessage(handle.db, leo, { expertSlug: "outlier" }, "Leo here", later(2));
    await sendMessage(handle.db, expert, { conversationId: 1 }, "Reply to Maya", later(3));

    const mine = await inbox(handle.db, maya);
    expect(mine.map((e) => [e.expertSlug, e.lastMessage?.body, e.unread])).toEqual([
      ["outlier", "Reply to Maya", true],
      ["mercor", "To Mercor", false],
    ]);

    const experts = await inbox(handle.db, expert);
    expect(experts.map((e) => [e.memberName, e.lastMessage?.body, e.unread])).toEqual([
      ["Maya", "Reply to Maya", false],
      ["Leo", "Leo here", true],
    ]);
    expect(await inbox(handle.db, otherExpert)).toHaveLength(1);
  });
});

describe("limits (CHT-06)", () => {
  it("slows down anyone sending very many messages in a minute", async () => {
    for (let i = 0; i < chatConfig.messagesPerMinute; i++) {
      expect((await sendMessage(handle.db, maya, { expertSlug: "outlier" }, `Message ${i}`, later(i))).status).toBe("sent");
    }
    expect((await sendMessage(handle.db, maya, { conversationId: 1 }, "One too many", later(30))).status).toBe("limited");
    expect((await sendMessage(handle.db, maya, { conversationId: 1 }, "A minute later", later(90))).status).toBe("sent");
  });

  it("limits how many new chats a member starts in a day", async () => {
    const slugs = demoExperts().map((e) => e.slug);
    for (let i = 0; i < chatConfig.newChatsPerDay; i++) {
      expect((await sendMessage(handle.db, maya, { expertSlug: slugs[i] }, "Hello", later((i + 1) * 60))).status).toBe("sent");
    }
    const blocked = await sendMessage(handle.db, maya, { expertSlug: slugs[chatConfig.newChatsPerDay] }, "Hello", later(3600));
    expect(blocked.status).toBe("limited");
    // Existing chats carry on.
    expect((await sendMessage(handle.db, maya, { expertSlug: slugs[0] }, "Still here", later(3700))).status).toBe("sent");
  });
});
