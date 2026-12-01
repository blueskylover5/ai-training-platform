import { and, count, desc, eq, isNotNull, ne } from "drizzle-orm";
import { z } from "zod";
import { accountConfig } from "../config";
import type { Db } from "../db/client";
import { users } from "../db/schema";
import { findExpert } from "../experts/demo";
import { adminAccess, type AdminSettings } from "../visits/admin-auth";
import { normaliseEmail } from "./credentials";
import { hashPassword, temporaryPassword } from "./password";
import { deleteSessionsOf } from "./sessions";

/*
 * The admin page for accounts (ACC-06, ACC-08, CHT-04): the owner creates each expert's login
 * (email and password), sees who has signed up, hands out a temporary password when someone forgets
 * theirs (there are no reset emails yet), and can link an existing account to an expert instead.
 * Every action checks the admin password itself, because Server Actions can be called directly.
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

/** The two kinds of account, each on its own tab of the admin page (owner's request, 1 December 2026). */
export type AccountKind = AccountRow["role"];

/** One kind of account, newest first, a page at a time. */
export async function listAccounts(
  db: Db,
  kind: AccountKind,
  page: number,
  pageSize: number,
): Promise<{ accounts: AccountRow[]; hasMore: boolean }> {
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
    .where(eq(users.role, kind))
    .orderBy(desc(users.createdAt), desc(users.id))
    .limit(pageSize + 1)
    .offset((page - 1) * pageSize);
  return { accounts: rows.slice(0, pageSize), hasMore: rows.length > pageSize };
}

/** How many accounts of each kind there are, for the tabs. */
export async function accountCounts(db: Db): Promise<Record<AccountKind, number>> {
  const rows = await db.select({ role: users.role, n: count() }).from(users).groupBy(users.role);
  const counts: Record<AccountKind, number> = { expert: 0, member: 0 };
  for (const row of rows) counts[row.role] = row.n;
  return counts;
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
  if (taken) return { ok: false, error: `The ${expert.title} already has a login: ${taken.email}. Unlink it there first.` };

  await deps.db.update(users).set({ role: "expert", expertSlug: expert.slug }).where(eq(users.id, user.id));
  console.info(`[accounts] Admin linked account ${user.id} to expert profile ${expert.slug}.`);
  return { ok: true, message: `${user.email} now answers as the ${expert.title}.` };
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

/** The expert profiles that already have a login, so the form can show which are free. */
export async function expertsWithLogin(db: Db): Promise<Set<string>> {
  const rows = await db.select({ slug: users.expertSlug }).from(users).where(isNotNull(users.expertSlug));
  return new Set(rows.map((r) => r.slug).filter((s): s is string => s !== null));
}

const newLoginSchema = z.object({
  email: z
    .string()
    .min(1, "Please enter the email address the expert will log in with.")
    .max(accountConfig.emailMaxChars, "That email address is too long.")
    .pipe(z.email("Please check the email address. It should look like name@example.com.")),
  password: z.union([
    z.literal(""),
    z
      .string()
      .min(accountConfig.expertPasswordMinChars, `Please use at least ${accountConfig.expertPasswordMinChars} characters, or leave it empty to have one made up.`)
      .max(accountConfig.passwordMaxChars, `Please use at most ${accountConfig.passwordMaxChars} characters.`),
  ]),
});

/**
 * ACC-08: creates the login (email and password) an expert uses on the log-in page. The account
 * answers that expert's chats straight away (CHT-04). An empty password means "make one up"; a
 * made-up password is shown once.
 */
export async function createExpertLoginAsAdmin(
  deps: AdminAccountDeps,
  input: { expertSlug: unknown; email: unknown; password: unknown },
): Promise<AdminAccountResult> {
  if (adminAccess(deps.authorization, deps.settings) !== "allowed") return denied;
  const expert = findExpert(typeof input.expertSlug === "string" ? input.expertSlug.trim() : "");
  if (!expert) return { ok: false, error: "Please pick an expert." };
  const parsed = newLoginSchema.safeParse({
    email: typeof input.email === "string" ? input.email.trim() : "",
    password: typeof input.password === "string" ? input.password : "",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const email = normaliseEmail(parsed.data.email);
  const [holder] = await deps.db.select({ email: users.email }).from(users).where(eq(users.expertSlug, expert.slug)).limit(1);
  if (holder) {
    return { ok: false, error: `The ${expert.title} already has a login: ${holder.email}. Set a temporary password for it, or unlink it, in the list below.` };
  }
  const generated = parsed.data.password === "";
  const password = generated ? temporaryPassword() : parsed.data.password;

  const [created] = await deps.db
    .insert(users)
    .values({ email, name: expert.title, passwordHash: await hashPassword(password), role: "expert", expertSlug: expert.slug })
    .onConflictDoNothing()
    .returning({ id: users.id });
  if (!created) {
    return {
      ok: false,
      error: "There's already an account with this email (or the expert got a login a moment ago). To make an existing account the expert's login, use Link next to it in the list below.",
    };
  }
  console.info(`[accounts] Admin created login ${created.id} for expert profile ${expert.slug}.`);
  return {
    ok: true,
    message: generated
      ? `Login created for the ${expert.title}: ${email}, with this password. Send it to them privately; it isn't shown again.`
      : `Login created for the ${expert.title}: ${email}, with the password you typed.`,
    ...(generated ? { password } : {}),
  };
}
