import { and, count, desc, eq, ne } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "../db/client";
import { users } from "../db/schema";
import { findExpert } from "../experts/demo";
import { adminAccess, type AdminSettings } from "../visits/admin-auth";
import { hashPassword, temporaryPassword } from "./password";
import { deleteSessionsOf } from "./sessions";

/*
 * The admin page for accounts (ACC-06, CHT-04): the owner sees who has signed up, hands out a
 * temporary password when someone forgets theirs (there are no reset emails yet), and links an
 * account to a demo expert profile so that person answers its chats. Every action checks the admin
 * password itself, because Server Actions can be called directly.
 */

export interface AccountRow {
  id: number;
  email: string;
  name: string;
  role: "member" | "expert";
  expertSlug: string | null;
  createdAt: Date;
  lastLoginAt: Date | null;
}

export async function listAccounts(db: Db, page: number, pageSize: number): Promise<{ accounts: AccountRow[]; total: number; hasMore: boolean }> {
  const rows = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      role: users.role,
      expertSlug: users.expertSlug,
      createdAt: users.createdAt,
      lastLoginAt: users.lastLoginAt,
    })
    .from(users)
    .orderBy(desc(users.createdAt), desc(users.id))
    .limit(pageSize + 1)
    .offset((page - 1) * pageSize);
  const [{ n }] = await db.select({ n: count() }).from(users);
  return { accounts: rows.slice(0, pageSize), total: n, hasMore: rows.length > pageSize };
}

export type AdminAccountResult =
  | { ok: true; message: string; password?: string }
  | { ok: false; error: string };

export interface AdminAccountDeps {
  authorization: string | null;
  settings: AdminSettings;
  db: Db;
}

const idSchema = z.coerce.number().int().positive();

async function findAccount(db: Db, rawId: unknown) {
  const id = idSchema.safeParse(rawId);
  if (!id.success) return null;
  const [user] = await db.select({ id: users.id, name: users.name, email: users.email }).from(users).where(eq(users.id, id.data)).limit(1);
  return user ?? null;
}

const denied: AdminAccountResult = { ok: false, error: "Please sign in to the admin pages again." };

/** Sets a new random password, shown once, and signs the person out everywhere. */
export async function resetPasswordAsAdmin(deps: AdminAccountDeps, userId: unknown): Promise<AdminAccountResult> {
  if (adminAccess(deps.authorization, deps.settings) !== "allowed") return denied;
  const user = await findAccount(deps.db, userId);
  if (!user) return { ok: false, error: "That account no longer exists." };
  const password = temporaryPassword();
  await deps.db.update(users).set({ passwordHash: await hashPassword(password) }).where(eq(users.id, user.id));
  await deleteSessionsOf(deps.db, user.id);
  console.info(`[accounts] Admin set a temporary password for account ${user.id}.`);
  return { ok: true, message: `New password for ${user.email}. Send it to them privately; it isn't shown again.`, password };
}

/** Makes an account the one that answers a demo expert profile's chats (CHT-04). */
export async function linkExpertAsAdmin(deps: AdminAccountDeps, userId: unknown, rawSlug: unknown): Promise<AdminAccountResult> {
  if (adminAccess(deps.authorization, deps.settings) !== "allowed") return denied;
  const user = await findAccount(deps.db, userId);
  if (!user) return { ok: false, error: "That account no longer exists." };
  const slug = typeof rawSlug === "string" ? rawSlug.trim().toLowerCase() : "";
  const expert = findExpert(slug);
  if (!expert) return { ok: false, error: "Please pick an expert profile from the list." };

  const [taken] = await deps.db
    .select({ email: users.email })
    .from(users)
    .where(and(eq(users.expertSlug, expert.slug), ne(users.id, user.id)))
    .limit(1);
  if (taken) return { ok: false, error: `${expert.name} (${expert.platform.name}) is already linked to ${taken.email}. Unlink it there first.` };

  await deps.db.update(users).set({ role: "expert", expertSlug: expert.slug }).where(eq(users.id, user.id));
  console.info(`[accounts] Admin linked account ${user.id} to expert profile ${expert.slug}.`);
  return { ok: true, message: `${user.email} now answers as ${expert.name} (${expert.platform.name}).` };
}

/** Turns an expert account back into an ordinary member account. Its conversations stay with the profile. */
export async function unlinkExpertAsAdmin(deps: AdminAccountDeps, userId: unknown): Promise<AdminAccountResult> {
  if (adminAccess(deps.authorization, deps.settings) !== "allowed") return denied;
  const user = await findAccount(deps.db, userId);
  if (!user) return { ok: false, error: "That account no longer exists." };
  await deps.db.update(users).set({ role: "member", expertSlug: null }).where(eq(users.id, user.id));
  console.info(`[accounts] Admin unlinked account ${user.id} from its expert profile.`);
  return { ok: true, message: `${user.email} is an ordinary member account again.` };
}
