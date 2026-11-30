import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { logIn, safeNext, signUp } from "../../src/accounts/credentials";
import { sessionUser } from "../../src/accounts/sessions";
import { accountConfig } from "../../src/config";
import type { DbHandle } from "../../src/db/client";
import { authAttempts, userSessions, users } from "../../src/db/schema";
import { createTestDb, resetAccountTables } from "../helpers";

// Password hashing at full strength is slow by design; give it room on a busy machine.
vi.setConfig({ testTimeout: 30_000 });

const NOW = new Date("2026-11-30T09:00:00Z");
const CONTEXT = { address: "203.0.113.7", now: NOW, hashSecret: "test-secret" };

let handle: DbHandle;

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

const MAYA = { name: "Maya Tanaka", email: "Maya@Example.com", password: "a long enough password" };

beforeAll(async () => {
  handle = await createTestDb();
}, 60_000);

afterAll(async () => {
  await handle.close();
});

beforeEach(async () => {
  await resetAccountTables(handle);
});

describe("signing up (ACC-01, ACC-02)", () => {
  it("creates the account with a lowercased email and a hashed password, and signs the person in", async () => {
    const outcome = await signUp(handle.db, form(MAYA), CONTEXT);

    expect(outcome.status).toBe("signed-in");
    if (outcome.status !== "signed-in") return;
    expect(outcome.user).toEqual({ id: 1, name: "Maya Tanaka", email: "maya@example.com", role: "member", expertSlug: null });
    const [stored] = await handle.db.select().from(users);
    expect(stored.passwordHash.startsWith("scrypt$")).toBe(true);
    expect(stored.passwordHash).not.toContain(MAYA.password);
    // The new session works straight away.
    expect(await sessionUser(handle.db, outcome.session.token, NOW)).toEqual(outcome.user);
  });

  it("explains what is wrong with each field and keeps what was typed, but never the password", async () => {
    const outcome = await signUp(handle.db, form({ name: " ", email: "not-an-email", password: "short" }), CONTEXT);

    expect(outcome).toEqual({
      status: "invalid",
      errors: {
        name: "Please tell us your name. Experts see it when you message them.",
        email: "Please check your email address. It should look like name@example.com.",
        password: `Please use at least ${accountConfig.passwordMinChars} characters.`,
      },
      values: { name: "", email: "not-an-email" },
    });
    expect(await handle.db.select().from(users)).toHaveLength(0);
  });

  it("refuses names with hidden direction or control characters", async () => {
    const outcome = await signUp(handle.db, form({ ...MAYA, name: "Maya‮evil" }), CONTEXT);
    expect(outcome.status).toBe("invalid");
  });

  it("says when the email already has an account, whatever its capitals", async () => {
    await signUp(handle.db, form(MAYA), CONTEXT);
    const again = await signUp(handle.db, form({ ...MAYA, email: "maya@EXAMPLE.com" }), CONTEXT);

    expect(again).toEqual({ status: "taken", values: { name: "Maya Tanaka", email: "maya@EXAMPLE.com" } });
    expect(await handle.db.select().from(users)).toHaveLength(1);
  });

  it("creates nothing when the hidden anti-bot field is filled", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const outcome = await signUp(handle.db, form({ ...MAYA, [accountConfig.honeypotField]: "bot" }), CONTEXT);

    expect(outcome.status).toBe("error");
    expect(await handle.db.select().from(users)).toHaveLength(0);
    warn.mockRestore();
  });

  it("allows only a few new accounts per network address per hour (ACC-04)", async () => {
    const { signUpsPerAddressPerHour } = accountConfig.limits;
    for (let i = 0; i < signUpsPerAddressPerHour; i++) {
      expect((await signUp(handle.db, form({ ...MAYA, email: `person${i}@example.com` }), CONTEXT)).status).toBe("signed-in");
    }
    const blocked = await signUp(handle.db, form({ ...MAYA, email: "one-more@example.com" }), CONTEXT);
    expect(blocked.status).toBe("limited");

    // Another address, or the same one an hour later, may sign up again.
    expect((await signUp(handle.db, form({ ...MAYA, email: "other@example.com" }), { ...CONTEXT, address: "198.51.100.2" })).status).toBe(
      "signed-in",
    );
    const later = { ...CONTEXT, now: new Date(NOW.getTime() + 61 * 60 * 1000) };
    expect((await signUp(handle.db, form({ ...MAYA, email: "later@example.com" }), later)).status).toBe("signed-in");
  }, 30_000);
});

describe("logging in (ACC-02, ACC-04)", () => {
  beforeEach(async () => {
    await signUp(handle.db, form(MAYA), { ...CONTEXT, address: "192.0.2.1" });
  });

  it("signs in with the right email and password, ignoring capitals and spaces in the email", async () => {
    const outcome = await logIn(handle.db, form({ email: "  MAYA@example.com ", password: MAYA.password }), CONTEXT);

    expect(outcome.status).toBe("signed-in");
    if (outcome.status !== "signed-in") return;
    expect(outcome.user.email).toBe("maya@example.com");
    expect(await handle.db.select().from(userSessions)).toHaveLength(2);
    const [stored] = await handle.db.select().from(users);
    expect(stored.lastLoginAt).toEqual(NOW);
  });

  it("gives the same answer for a wrong password and an unknown email", async () => {
    const wrongPassword = await logIn(handle.db, form({ email: MAYA.email, password: "not the password" }), CONTEXT);
    const unknownEmail = await logIn(handle.db, form({ email: "nobody@example.com", password: MAYA.password }), CONTEXT);

    expect(wrongPassword).toEqual({ status: "wrong", values: { name: "", email: MAYA.email } });
    expect(unknownEmail).toEqual({ status: "wrong", values: { name: "", email: "nobody@example.com" } });
  });

  it("asks for both fields", async () => {
    expect(await logIn(handle.db, form({ email: "", password: "" }), CONTEXT)).toEqual({
      status: "invalid",
      errors: { email: "Please enter your email address.", password: "Please enter your password." },
      values: { name: "", email: "" },
    });
  });

  it("makes people wait after several wrong passwords for one account, even with the right one", async () => {
    const { failedLoginsPerEmail, windowMinutes } = accountConfig.limits;
    for (let i = 0; i < failedLoginsPerEmail; i++) {
      // Each try from a different address, so only the per-account limit applies.
      await logIn(handle.db, form({ email: MAYA.email, password: `wrong ${i}` }), { ...CONTEXT, address: `198.51.100.${i + 10}` });
    }
    const blocked = await logIn(handle.db, form({ email: MAYA.email, password: MAYA.password }), CONTEXT);
    expect(blocked.status).toBe("limited");

    const later = { ...CONTEXT, now: new Date(NOW.getTime() + (windowMinutes + 1) * 60 * 1000) };
    expect((await logIn(handle.db, form({ email: MAYA.email, password: MAYA.password }), later)).status).toBe("signed-in");
  }, 30_000);

  it("makes one address wait after many wrong passwords, whichever accounts it tries", async () => {
    const { failedLoginsPerAddress } = accountConfig.limits;
    for (let i = 0; i < failedLoginsPerAddress; i++) {
      await logIn(handle.db, form({ email: `guess${i}@example.com`, password: "guess" }), CONTEXT);
    }
    expect((await logIn(handle.db, form({ email: MAYA.email, password: MAYA.password }), CONTEXT)).status).toBe("limited");
    expect((await logIn(handle.db, form({ email: MAYA.email, password: MAYA.password }), { ...CONTEXT, address: "198.51.100.99" })).status).toBe(
      "signed-in",
    );
  }, 30_000);

  it("stores attempts with hashed addresses and emails only", async () => {
    await logIn(handle.db, form({ email: MAYA.email, password: "wrong" }), CONTEXT);
    const rows = await handle.db.select().from(authAttempts).where(eq(authAttempts.kind, "login"));

    expect(rows).toHaveLength(1);
    expect(rows[0].succeeded).toBe(false);
    expect(JSON.stringify(rows)).not.toContain("203.0.113.7");
    expect(JSON.stringify(rows)).not.toContain("maya@example.com");
  });
});

describe("where to go after logging in", () => {
  it("only goes to pages on this site, and never back to the account forms", () => {
    expect(safeNext("/chat/outlier-07")).toBe("/chat/outlier-07");
    expect(safeNext("/messages?x=1")).toBe("/messages?x=1");
    for (const unsafe of [null, "", "https://evil.example", "//evil.example", "/\\evil.example", "javascript:alert(1)", "/login", "/signup?next=/x"]) {
      expect(safeNext(unsafe)).toBe("/experts");
    }
  });
});
