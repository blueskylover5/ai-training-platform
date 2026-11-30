import { and, count, eq, gt } from "drizzle-orm";
import { z } from "zod";
import { accountConfig } from "../config";
import { hashAddress } from "../contact/address";
import type { Db } from "../db/client";
import { authAttempts, users } from "../db/schema";
import { hashPassword, verifyPassword } from "./password";
import { createSession, type NewSession, type SessionUser } from "./sessions";

/*
 * Signing up and logging in with an email address and a password (ACC-01 to ACC-04, ADR 0009).
 * Kept apart from the Server Actions so tests can call it; the actions only add the cookie.
 */

export type AccountField = "name" | "email" | "password";

/** What the person typed, sent back so the form keeps it. Never the password. */
export interface AccountValues {
  name: string;
  email: string;
}

export type AccountFormState =
  | { status: "idle" }
  | { status: "invalid"; errors: Partial<Record<AccountField, string>>; values: AccountValues }
  /** Sign-up: an account with this email already exists. */
  | { status: "taken"; values: AccountValues }
  /** Log-in: the email or the password is wrong (we don't say which). */
  | { status: "wrong"; values: AccountValues }
  | { status: "limited"; values: AccountValues }
  | { status: "error"; values: AccountValues }
  /**
   * Signed in; the browser now loads `next` afresh. A server-side redirect would render `next` in
   * the same response, before the new session cookie is visible to it, and bounce back to log in.
   */
  | { status: "done"; next: string; values: AccountValues };

export type AccountOutcome = AccountFormState | { status: "signed-in"; user: SessionUser; session: NewSession };

export interface AccountContext {
  /** The visitor's network address as the hosting proxy recorded it, or "unknown". */
  address: string;
  now?: Date;
  /** Overrides the hash secret; tests use it. */
  hashSecret?: string;
}

const text = (value: FormDataEntryValue | null) => (typeof value === "string" ? value.trim() : "");
/** Passwords are taken exactly as typed, spaces included. */
const raw = (value: FormDataEntryValue | null) => (typeof value === "string" ? value : "");

/** Control characters and text-direction overrides, which could make a name display misleadingly. */
const hiddenCharacters = /[\p{Cc}‪-‮⁦-⁩]/u;

const emailSchema = z
  .string()
  .min(1, "Please enter your email address.")
  .max(accountConfig.emailMaxChars, "That email address is too long.")
  .pipe(z.email("Please check your email address. It should look like name@example.com."));

const passwordSchema = z
  .string()
  .min(accountConfig.passwordMinChars, `Please use at least ${accountConfig.passwordMinChars} characters.`)
  .max(accountConfig.passwordMaxChars, `Please use at most ${accountConfig.passwordMaxChars} characters.`)
  .refine((p) => p.trim() !== "", "Please choose a password that isn't only spaces.");

const signUpSchema = z.object({
  name: z
    .string()
    .min(1, "Please tell us your name. Experts see it when you message them.")
    .max(accountConfig.nameMaxChars, `Please keep your name under ${accountConfig.nameMaxChars} characters.`)
    .refine((n) => !hiddenCharacters.test(n), "Please use only ordinary letters, numbers and punctuation."),
  email: emailSchema,
  password: passwordSchema,
});

export const normaliseEmail = (email: string) => email.trim().toLowerCase();

function fieldErrors(error: z.ZodError): Partial<Record<AccountField, string>> {
  const errors: Partial<Record<AccountField, string>> = {};
  for (const issue of error.issues) {
    const field = issue.path[0] as AccountField;
    errors[field] ??= issue.message;
  }
  return errors;
}

const minutesAgo = (now: Date, minutes: number) => new Date(now.getTime() - minutes * 60 * 1000);

async function attempts(db: Db, where: Parameters<typeof and>): Promise<number> {
  const [row] = await db.select({ n: count() }).from(authAttempts).where(and(...where));
  return row?.n ?? 0;
}

export async function signUp(db: Db, form: FormData, context: AccountContext): Promise<AccountOutcome> {
  const now = context.now ?? new Date();
  const values: AccountValues = { name: text(form.get("name")), email: text(form.get("email")) };

  // A hidden field people never see; bots tend to fill it. Nothing is stored.
  if (text(form.get(accountConfig.honeypotField)) !== "") {
    console.warn("[accounts] Hidden anti-bot field was filled on sign-up; no account created.");
    return { status: "error", values };
  }

  const parsed = signUpSchema.safeParse({ ...values, password: raw(form.get("password")) });
  if (!parsed.success) return { status: "invalid", errors: fieldErrors(parsed.error), values };
  const { name, password } = parsed.data;
  const email = normaliseEmail(parsed.data.email);

  // ACC-04: a few new accounts per network address per hour.
  const addressHash = hashAddress(context.address, context.hashSecret);
  const recent = await attempts(db, [
    eq(authAttempts.kind, "signup"),
    eq(authAttempts.addressHash, addressHash),
    gt(authAttempts.attemptedAt, minutesAgo(now, 60)),
  ]);
  if (recent >= accountConfig.limits.signUpsPerAddressPerHour) return { status: "limited", values };

  const passwordHash = await hashPassword(password);
  const [created] = await db
    .insert(users)
    .values({ email, name, passwordHash, createdAt: now, lastLoginAt: now })
    .onConflictDoNothing({ target: users.email })
    .returning({ id: users.id, name: users.name, email: users.email, role: users.role, expertSlug: users.expertSlug });
  if (!created) return { status: "taken", values };

  await db.insert(authAttempts).values({ kind: "signup", addressHash, succeeded: true, attemptedAt: now });
  const session = await createSession(db, created.id, now);
  return { status: "signed-in", user: created, session };
}

/** Checked against when the email is unknown, so a wrong email takes as long as a wrong password. */
let decoyHash: Promise<string> | undefined;

export async function logIn(db: Db, form: FormData, context: AccountContext): Promise<AccountOutcome> {
  const now = context.now ?? new Date();
  const values: AccountValues = { name: "", email: text(form.get("email")) };
  const password = raw(form.get("password"));

  const errors: Partial<Record<AccountField, string>> = {};
  const emailCheck = emailSchema.safeParse(values.email);
  if (!emailCheck.success) errors.email = emailCheck.error.issues[0].message;
  if (password === "") errors.password = "Please enter your password.";
  else if (password.length > accountConfig.passwordMaxChars) errors.password = "That password is too long.";
  if (Object.keys(errors).length > 0) return { status: "invalid", errors, values };

  const email = normaliseEmail(values.email);
  const addressHash = hashAddress(context.address, context.hashSecret);
  const emailHash = hashAddress(`email:${email}`, context.hashSecret);

  // ACC-04: after several wrong passwords, from one address or for one account, wait a while.
  const { windowMinutes, failedLoginsPerAddress, failedLoginsPerEmail } = accountConfig.limits;
  const since = minutesAgo(now, windowMinutes);
  const failed = [eq(authAttempts.kind, "login"), eq(authAttempts.succeeded, false), gt(authAttempts.attemptedAt, since)];
  const [byAddress, byEmail] = await Promise.all([
    attempts(db, [...failed, eq(authAttempts.addressHash, addressHash)]),
    attempts(db, [...failed, eq(authAttempts.emailHash, emailHash)]),
  ]);
  if (byAddress >= failedLoginsPerAddress || byEmail >= failedLoginsPerEmail) return { status: "limited", values };

  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  decoyHash ??= hashPassword("decoy password, never used");
  const ok = await verifyPassword(password, user?.passwordHash ?? (await decoyHash));
  await db.insert(authAttempts).values({ kind: "login", addressHash, emailHash, succeeded: ok && !!user, attemptedAt: now });
  if (!user || !ok) return { status: "wrong", values };

  await db.update(users).set({ lastLoginAt: now }).where(eq(users.id, user.id));
  const session = await createSession(db, user.id, now);
  return {
    status: "signed-in",
    user: { id: user.id, name: user.name, email: user.email, role: user.role, expertSlug: user.expertSlug },
    session,
  };
}

/**
 * Where to go after logging in: only a path on this site, never another site (an open redirect)
 * and never back to the log-in or sign-up page itself.
 */
export function safeNext(next: string | null | undefined, fallback = "/experts"): string {
  const path = (next ?? "").trim();
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return fallback;
  if (/^\/(login|signup)(\/|\?|$)/.test(path)) return fallback;
  return path;
}
