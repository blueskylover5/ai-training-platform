import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createSession, deleteSession, deleteSessionsOf, hashToken, sessionUser } from "../../src/accounts/sessions";
import { accountConfig } from "../../src/config";
import type { DbHandle } from "../../src/db/client";
import { userSessions, users } from "../../src/db/schema";
import { createTestDb, resetAccountTables } from "../helpers";

const NOW = new Date("2026-11-30T09:00:00Z");
const DAY = 24 * 60 * 60 * 1000;

let handle: DbHandle;

beforeAll(async () => {
  handle = await createTestDb();
}, 60_000);

afterAll(async () => {
  await handle.close();
});

beforeEach(async () => {
  await resetAccountTables(handle);
  await handle.db.insert(users).values({ email: "maya@example.com", name: "Maya", passwordHash: "x" });
});

describe("sessions (ACC-03)", () => {
  it("gives the browser a random token and stores only its hash", async () => {
    const session = await createSession(handle.db, 1, NOW);
    const [stored] = await handle.db.select().from(userSessions);

    expect(session.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(stored.tokenHash).toBe(hashToken(session.token));
    expect(stored.tokenHash).not.toBe(session.token);
    expect(session.expiresAt).toEqual(new Date(NOW.getTime() + accountConfig.session.days * DAY));
  });

  it("finds the person for a valid token, and nobody for an unknown, empty or expired one", async () => {
    const session = await createSession(handle.db, 1, NOW);
    const maya = { id: 1, name: "Maya", email: "maya@example.com", role: "member", expertSlug: null };

    expect(await sessionUser(handle.db, session.token, NOW)).toEqual(maya);
    expect(await sessionUser(handle.db, "made-up-token", NOW)).toBeNull();
    expect(await sessionUser(handle.db, "", NOW)).toBeNull();
    expect(await sessionUser(handle.db, session.token, new Date(session.expiresAt.getTime() + 1))).toBeNull();
  });

  it("ends one session on logging out, or all of them when the admin resets a password", async () => {
    const phone = await createSession(handle.db, 1, NOW);
    const laptop = await createSession(handle.db, 1, NOW);

    await deleteSession(handle.db, phone.token);
    expect(await sessionUser(handle.db, phone.token, NOW)).toBeNull();
    expect(await sessionUser(handle.db, laptop.token, NOW)).not.toBeNull();

    await deleteSessionsOf(handle.db, 1);
    expect(await sessionUser(handle.db, laptop.token, NOW)).toBeNull();
  });

  it("tidies away a person's expired sessions when they log in again", async () => {
    await createSession(handle.db, 1, NOW);
    const muchLater = new Date(NOW.getTime() + (accountConfig.session.days + 1) * DAY);
    await createSession(handle.db, 1, muchLater);

    expect(await handle.db.select().from(userSessions)).toHaveLength(1);
  });
});
