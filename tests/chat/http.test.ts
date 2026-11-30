import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { SessionUser } from "../../src/accounts/sessions";
import { fromThisSite, handleMessagesRequest, handleSendRequest } from "../../src/chat/http";
import type { DbHandle } from "../../src/db/client";
import { users } from "../../src/db/schema";
import { createTestDb, resetAccountTables } from "../helpers";

const SITE = "https://www.ai-solver.support";

let handle: DbHandle;

const maya: SessionUser = { id: 1, name: "Maya", email: "maya@example.com", role: "member", expertSlug: null };
const leo: SessionUser = { id: 2, name: "Leo", email: "leo@example.com", role: "member", expertSlug: null };
const expert: SessionUser = { id: 3, name: "Team member", email: "team@example.com", role: "expert", expertSlug: "outlier-07" };

function send(body: unknown, headers: Record<string, string> = { "sec-fetch-site": "same-origin" }) {
  return new Request(`${SITE}/api/chat/send`, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

const poll = (id: number, after = 0) => new Request(`${SITE}/api/chat/${id}?after=${after}`);

beforeAll(async () => {
  handle = await createTestDb();
}, 60_000);

afterAll(async () => {
  await handle.close();
});

beforeEach(async () => {
  await resetAccountTables(handle);
  await handle.db.insert(users).values(
    [maya, leo, expert].map((u) => ({ email: u.email, name: u.name, passwordHash: "x", role: u.role, expertSlug: u.expertSlug })),
  );
});

describe("chat addresses (CHT-02, CHT-05)", () => {
  it("accepts sends only from this site's own pages", () => {
    expect(fromThisSite(send({}, { "sec-fetch-site": "same-origin" }))).toBe(true);
    expect(fromThisSite(send({}, { "sec-fetch-site": "cross-site" }))).toBe(false);
    expect(fromThisSite(send({}, { "sec-fetch-site": "same-site" }))).toBe(false);
    expect(fromThisSite(send({}, { origin: SITE }))).toBe(true);
    expect(fromThisSite(send({}, { origin: "https://evil.example" }))).toBe(false);
  });

  it("sends a member's first message and returns the new conversation", async () => {
    const response = await handleSendRequest(send({ expertSlug: "outlier-07", body: "Hello" }), maya, handle.db);

    expect(response.status).toBe(201);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toMatchObject({ conversationId: 1, message: { id: 1, sender: "member", body: "Hello" } });
  });

  it("refuses visitors who aren't logged in, other sites and malformed requests", async () => {
    expect((await handleSendRequest(send({ expertSlug: "outlier-07", body: "Hi" }), null, handle.db)).status).toBe(401);
    expect((await handleSendRequest(send({ expertSlug: "outlier-07", body: "Hi" }, { "sec-fetch-site": "cross-site" }), maya, handle.db)).status).toBe(403);
    expect((await handleSendRequest(send("not json"), maya, handle.db)).status).toBe(400);
    expect((await handleSendRequest(send({ body: "No target" }), maya, handle.db)).status).toBe(400);
    expect((await handleSendRequest(send({ expertSlug: "outlier-07", body: " " }), maya, handle.db)).status).toBe(400);
    expect((await handleSendRequest(send({ expertSlug: "outlier-07", body: "Hi" }), expert, handle.db)).status).toBe(403);
  });

  it("hands new messages only to the conversation's two sides, and marks them read", async () => {
    await handleSendRequest(send({ expertSlug: "outlier-07", body: "Hello" }), maya, handle.db);

    const forExpert = await handleMessagesRequest(poll(1), "1", expert, handle.db);
    expect(forExpert.status).toBe(200);
    expect((await forExpert.json()).messages.map((m: { body: string }) => m.body)).toEqual(["Hello"]);

    expect((await handleMessagesRequest(poll(1), "1", leo, handle.db)).status).toBe(404);
    expect((await handleMessagesRequest(poll(1), "1", null, handle.db)).status).toBe(401);
    expect((await handleMessagesRequest(poll(1), "abc", maya, handle.db)).status).toBe(404);

    const nothingNew = await handleMessagesRequest(poll(1, 1), "1", maya, handle.db);
    expect((await nothingNew.json()).messages).toEqual([]);
  });
});
