import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, lte } from "drizzle-orm";
import { accountConfig } from "../config";
import type { Db } from "../db/client";
import { userSessions, users } from "../db/schema";

/*
 * Signed-in sessions (ACC-03, ADR 0009). The browser's cookie holds a random 256-bit token; the
 * database keeps only its SHA-256 hash, so a copy of the database can't be used to sign in.
 */

/** What the rest of the site may know about the signed-in person. Never the password hash. */
export interface SessionUser {
  id: number;
  name: string;
  email: string;
  role: "member" | "expert";
  /** The demo expert profile this account answers for, when the admin has linked one (CHT-04). */
  expertSlug: string | null;
}

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export interface NewSession {
  token: string;
  expiresAt: Date;
}

export async function createSession(db: Db, userId: number, now: Date = new Date()): Promise<NewSession> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(now.getTime() + accountConfig.session.days * 24 * 60 * 60 * 1000);
  await db.insert(userSessions).values({ tokenHash: hashToken(token), userId, createdAt: now, expiresAt });
  // Expired sessions of this person are no use to anyone; tidy them while we are here.
  await db.delete(userSessions).where(and(eq(userSessions.userId, userId), lte(userSessions.expiresAt, now)));
  return { token, expiresAt };
}

/** The person a session token belongs to, or null when the token is unknown or expired. */
export async function sessionUser(db: Db, token: string, now: Date = new Date()): Promise<SessionUser | null> {
  if (token === "" || token.length > 100) return null;
  const [row] = await db
    .select({ id: users.id, name: users.name, email: users.email, role: users.role, expertSlug: users.expertSlug })
    .from(userSessions)
    .innerJoin(users, eq(users.id, userSessions.userId))
    .where(and(eq(userSessions.tokenHash, hashToken(token)), gt(userSessions.expiresAt, now)))
    .limit(1);
  return row ?? null;
}

export async function deleteSession(db: Db, token: string): Promise<void> {
  if (token === "") return;
  await db.delete(userSessions).where(eq(userSessions.tokenHash, hashToken(token)));
}

/** Signs a person out everywhere, for example after the admin sets a temporary password (ACC-06). */
export async function deleteSessionsOf(db: Db, userId: number): Promise<void> {
  await db.delete(userSessions).where(eq(userSessions.userId, userId));
}
