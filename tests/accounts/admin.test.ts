import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  accountCounts,
  createExpertLoginAsAdmin,
  expertsWithLogin,
  linkExpertAsAdmin,
  listAccounts,
  resetPasswordAsAdmin,
  unlinkExpertAsAdmin,
} from "../../src/accounts/admin";
import { logIn } from "../../src/accounts/credentials";
import { hashPassword } from "../../src/accounts/password";
import { accountConfig } from "../../src/config";
import { createSession, sessionUser } from "../../src/accounts/sessions";
import type { DbHandle } from "../../src/db/client";
import { users } from "../../src/db/schema";
import type { AdminSettings } from "../../src/visits/admin-auth";
import { createTestDb, resetAccountTables } from "../helpers";

// Password hashing at full strength is slow by design; give it room on a busy machine.
vi.setConfig({ testTimeout: 30_000 });

const SETTINGS: AdminSettings = { user: "admin", password: "correct horse battery", passwordMinChars: 12 };
const SIGNED_IN = `Basic ${Buffer.from("admin:correct horse battery").toString("base64")}`;

let handle: DbHandle;
const asAdmin = () => ({ authorization: SIGNED_IN, settings: SETTINGS, db: handle.db });
const asStranger = () => ({ authorization: null, settings: SETTINGS, db: handle.db });

beforeAll(async () => {
  handle = await createTestDb();
}, 60_000);

afterAll(async () => {
  await handle.close();
});

beforeEach(async () => {
  await resetAccountTables(handle);
  const passwordHash = await hashPassword("old password 123", { cost: 2 ** 10, blockSize: 8, parallelization: 1, keyLength: 64, saltBytes: 16 });
  await handle.db.insert(users).values([
    { email: "maya@example.com", name: "Maya", passwordHash, createdAt: new Date("2026-11-30T01:00:00Z") },
    { email: "team@example.com", name: "Team member", passwordHash, createdAt: new Date("2026-11-30T02:00:00Z") },
  ]);
  vi.spyOn(console, "info").mockImplementation(() => {});
});

describe("admin: accounts (ACC-06)", () => {
  it("lists accounts newest first, a page at a time", async () => {
    const first = await listAccounts(handle.db, "member", 1, 1);
    expect(first.accounts.map((a) => a.email)).toEqual(["team@example.com"]);
    expect(first.hasMore).toBe(true);
    expect((await listAccounts(handle.db, "member", 2, 1)).hasMore).toBe(false);
  });

  it("keeps expert accounts and user accounts apart, with a count of each, for the tabs", async () => {
    expect(await accountCounts(handle.db)).toEqual({ expert: 0, member: 2 });
    expect((await listAccounts(handle.db, "expert", 1, 10)).accounts).toEqual([]);

    await createExpertLoginAsAdmin(asAdmin(), { expertSlug: "afterquery", email: "aq@example.com", password: "" });

    expect(await accountCounts(handle.db)).toEqual({ expert: 1, member: 2 });
    expect((await listAccounts(handle.db, "expert", 1, 10)).accounts.map((a) => a.email)).toEqual(["aq@example.com"]);
    expect((await listAccounts(handle.db, "member", 1, 10)).accounts.map((a) => a.email)).toEqual([
      "team@example.com",
      "maya@example.com",
    ]);
  });

  it("does nothing without the admin password", async () => {
    const denied = { ok: false, error: "Please sign in to the admin pages again." };
    expect(await resetPasswordAsAdmin(asStranger(), 1)).toEqual(denied);
    expect(await linkExpertAsAdmin(asStranger(), 1, "outlier")).toEqual(denied);
    expect(await unlinkExpertAsAdmin(asStranger(), 1)).toEqual(denied);
  });

  it("sets a temporary password that works, and signs the person out everywhere", async () => {
    const session = await createSession(handle.db, 1);
    const result = await resetPasswordAsAdmin(asAdmin(), "1");

    expect(result.ok).toBe(true);
    if (!result.ok || !result.password) throw new Error("expected a password");
    expect(await sessionUser(handle.db, session.token)).toBeNull();

    const form = new FormData();
    form.set("email", "maya@example.com");
    form.set("password", result.password);
    expect((await logIn(handle.db, form, { address: "203.0.113.7", hashSecret: "s" })).status).toBe("signed-in");
    form.set("password", "old password 123");
    expect((await logIn(handle.db, form, { address: "203.0.113.7", hashSecret: "s" })).status).toBe("wrong");
  }, 30_000);
});

describe("admin: linking expert profiles (CHT-04)", () => {
  it("links an account to one demo expert profile, and unlinks it", async () => {
    expect(await linkExpertAsAdmin(asAdmin(), 2, " Outlier ")).toMatchObject({ ok: true });
    // A linked account moves from the user tab to the expert tab.
    const { accounts: linked } = await listAccounts(handle.db, "expert", 1, 10);
    expect(linked).toEqual([expect.objectContaining({ email: "team@example.com", role: "expert", expertSlug: "outlier" })]);
    expect((await listAccounts(handle.db, "member", 1, 10)).accounts.map((a) => a.email)).toEqual(["maya@example.com"]);

    expect(await unlinkExpertAsAdmin(asAdmin(), 2)).toMatchObject({ ok: true });
    expect((await listAccounts(handle.db, "expert", 1, 10)).accounts).toEqual([]);
    const [unlinked] = (await listAccounts(handle.db, "member", 1, 10)).accounts;
    expect(unlinked).toMatchObject({ email: "team@example.com", role: "member", expertSlug: null });
  });

  it("refuses unknown profiles and profiles already linked to someone else", async () => {
    expect(await linkExpertAsAdmin(asAdmin(), 2, "nobody-99")).toEqual({ ok: false, error: "Please pick an expert profile from the list." });
    await linkExpertAsAdmin(asAdmin(), 2, "outlier");

    const taken = await linkExpertAsAdmin(asAdmin(), 1, "outlier");
    expect(taken.ok).toBe(false);
    if (!taken.ok) expect(taken.error).toContain("already has a login: team@example.com");
    expect(await resetPasswordAsAdmin(asAdmin(), 99)).toEqual({ ok: false, error: "That account no longer exists." });
  });
});

describe("admin: creating expert logins (ACC-08)", () => {
  const logInWith = (email: string, password: string) => {
    const form = new FormData();
    form.set("email", email);
    form.set("password", password);
    return logIn(handle.db, form, { address: "203.0.113.7", hashSecret: "s" });
  };

  it("does nothing without the admin password", async () => {
    expect(await createExpertLoginAsAdmin(asStranger(), { expertSlug: "afterquery", email: "aq@example.com", password: "" })).toEqual({
      ok: false,
      error: "Please sign in to the admin pages again.",
    });
  });

  it("creates a login the expert can use straight away, answering that expert's chats", async () => {
    const result = await createExpertLoginAsAdmin(asAdmin(), { expertSlug: "afterquery", email: " AQ@Example.com ", password: "typed password 123" });

    expect(result).toEqual({ ok: true, message: "Login created for the AfterQuery expert: aq@example.com, with the password you typed." });
    const outcome = await logInWith("aq@example.com", "typed password 123");
    expect(outcome.status).toBe("signed-in");
    if (outcome.status === "signed-in") {
      expect(outcome.user).toMatchObject({ name: "AfterQuery expert", role: "expert", expertSlug: "afterquery" });
    }
    expect(await expertsWithLogin(handle.db)).toEqual(new Set(["afterquery"]));
  });

  it("makes up a password when none is typed, and shows it once", async () => {
    const result = await createExpertLoginAsAdmin(asAdmin(), { expertSlug: "outlier", email: "outlier@example.com", password: "" });

    expect(result.ok).toBe(true);
    if (!result.ok || !result.password) throw new Error("expected a made-up password");
    expect(result.message).toContain("isn't shown again");
    expect((await logInWith("outlier@example.com", result.password)).status).toBe("signed-in");
  });

  it("refuses a second login for one expert, an email already in use, and bad details", async () => {
    await createExpertLoginAsAdmin(asAdmin(), { expertSlug: "afterquery", email: "aq@example.com", password: "" });

    const second = await createExpertLoginAsAdmin(asAdmin(), { expertSlug: "afterquery", email: "other@example.com", password: "" });
    expect(second.ok).toBe(false);
    if (!second.ok) expect(second.error).toContain("already has a login: aq@example.com");

    const usedEmail = await createExpertLoginAsAdmin(asAdmin(), { expertSlug: "mercor", email: "MAYA@example.com", password: "" });
    expect(usedEmail.ok).toBe(false);
    if (!usedEmail.ok) expect(usedEmail.error).toContain("already an account with this email");

    expect(await createExpertLoginAsAdmin(asAdmin(), { expertSlug: "nobody", email: "x@example.com", password: "" })).toEqual({
      ok: false,
      error: "Please pick an expert.",
    });
    expect((await createExpertLoginAsAdmin(asAdmin(), { expertSlug: "mercor", email: "not-an-email", password: "" })).ok).toBe(false);
    expect((await createExpertLoginAsAdmin(asAdmin(), { expertSlug: "mercor", email: "m@example.com", password: "abc" })).ok).toBe(false);
    expect(await expertsWithLogin(handle.db)).toEqual(new Set(["afterquery"]));
  });
});

describe("admin: short expert passwords, by the owner's choice (ACC-08)", () => {
  it("accepts a 4-character password for an expert login, and it works on the log-in page", async () => {
    expect(accountConfig.expertPasswordMinChars).toBe(4);
    const result = await createExpertLoginAsAdmin(asAdmin(), { expertSlug: "afterquery", email: "afterqueryexperts@example.com", password: "1234" });
    expect(result.ok).toBe(true);

    const form = new FormData();
    form.set("email", "afterqueryexperts@example.com");
    form.set("password", "1234");
    const outcome = await logIn(handle.db, form, { address: "203.0.113.7", hashSecret: "s" });
    expect(outcome.status).toBe("signed-in");
    if (outcome.status === "signed-in") expect(outcome.user).toMatchObject({ role: "expert", expertSlug: "afterquery" });
  });

  it("still needs 10 characters for members signing up themselves", () => {
    expect(accountConfig.passwordMinChars).toBe(10);
  });
});
