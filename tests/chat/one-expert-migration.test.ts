import { readFileSync } from "node:fs";
import { asc, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { DbHandle } from "../../src/db/client";
import { chatMessages, conversations, users } from "../../src/db/schema";
import { createTestDb } from "../helpers";

/** Runs the migration's statements again on rows written in the old format. */
async function runMigration(handle: DbHandle) {
  const file = readFileSync(new URL("../../drizzle/0007_one_expert_per_platform.sql", import.meta.url), "utf8");
  for (const statement of file.split("--> statement-breakpoint")) {
    if (statement.replace(/--.*$/gm, "").trim() !== "") await handle.db.execute(sql.raw(statement));
  }
}

let handle: DbHandle;

beforeAll(async () => {
  handle = await createTestDb();
}, 60_000);

afterAll(async () => {
  await handle.close();
});

describe("migration 0007: one expert per platform (EXP-13)", () => {
  it("moves old expert addresses to the platform's, merging a member's chats with one platform", async () => {
    const at = (minute: number) => new Date(Date.UTC(2026, 10, 30, 12, minute));
    await handle.db.insert(users).values([
      { email: "maya@example.com", name: "Maya", passwordHash: "x" },
      { email: "first@example.com", name: "First", passwordHash: "x", role: "expert", expertSlug: "outlier-07" },
      { email: "second@example.com", name: "Second", passwordHash: "x", role: "expert", expertSlug: "outlier-11" },
      { email: "third@example.com", name: "Third", passwordHash: "x", role: "expert", expertSlug: "mercor-02" },
    ]);
    await handle.db.insert(conversations).values([
      { memberId: 1, expertSlug: "outlier-07", createdAt: at(0), lastMessageAt: at(0), lastSender: "member" },
      { memberId: 1, expertSlug: "outlier-11", createdAt: at(1), lastMessageAt: at(2), lastSender: "expert" },
      { memberId: 1, expertSlug: "mercor-02", createdAt: at(3), lastMessageAt: at(3), lastSender: "member" },
    ]);
    await handle.db.insert(chatMessages).values([
      { conversationId: 1, sender: "member", senderUserId: 1, body: "To Outlier 07", createdAt: at(0) },
      { conversationId: 2, sender: "member", senderUserId: 1, body: "To Outlier 11", createdAt: at(1) },
      { conversationId: 2, sender: "expert", senderUserId: 3, body: "Reply from Outlier 11", createdAt: at(2) },
      { conversationId: 3, sender: "member", senderUserId: 1, body: "To Mercor", createdAt: at(3) },
    ]);

    await runMigration(handle);

    const accounts = await handle.db.select({ email: users.email, role: users.role, expertSlug: users.expertSlug }).from(users).orderBy(asc(users.id));
    expect(accounts).toEqual([
      { email: "maya@example.com", role: "member", expertSlug: null },
      { email: "first@example.com", role: "expert", expertSlug: "outlier" },
      { email: "second@example.com", role: "member", expertSlug: null },
      { email: "third@example.com", role: "expert", expertSlug: "mercor" },
    ]);

    const chats = await handle.db.select().from(conversations).orderBy(asc(conversations.id));
    expect(chats.map((c) => [c.id, c.expertSlug, c.lastSender, c.lastMessageAt])).toEqual([
      [1, "outlier", "expert", at(2)],
      [3, "mercor", "member", at(3)],
    ]);
    const messages = await handle.db.select().from(chatMessages).orderBy(asc(chatMessages.id));
    expect(messages.map((m) => [m.conversationId, m.body])).toEqual([
      [1, "To Outlier 07"],
      [1, "To Outlier 11"],
      [1, "Reply from Outlier 11"],
      [3, "To Mercor"],
    ]);
  });
});
