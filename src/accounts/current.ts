import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { accountConfig } from "../config";
import { getDb } from "../db/server";
import { sessionUser, type NewSession, type SessionUser } from "./sessions";

/*
 * The signed-in person, for pages, Server Actions and route handlers (ACC-03). Every place that
 * shows or changes private data calls this itself, close to the data, rather than trusting a
 * layout or the browser. Reading the cookie happens per request, so callers sit behind <Suspense>.
 */

/** Read once per request, however many components ask. */
export const currentUser = cache(async (): Promise<SessionUser | null> => {
  // Only on real visits, never while a page is prepared ahead of a click (prefetched): the session's
  // expiry is checked against the time of the visit, and nothing private is prepared early.
  await connection();
  const token = (await cookies()).get(accountConfig.session.cookie)?.value;
  if (!token) return null;
  return sessionUser(getDb(), token);
});

/** The signed-in person, or a trip to the log-in page that comes back to `returnTo` afterwards. */
export async function requireUser(returnTo: string): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  return user;
}

/** Sets the session cookie. Only Server Actions and route handlers may call this. */
export async function setSessionCookie(session: NewSession): Promise<void> {
  (await cookies()).set(accountConfig.session.cookie, session.token, {
    httpOnly: true,
    // Browsers also accept secure cookies on http://localhost, so this holds for `next start` too.
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: session.expiresAt,
  });
}

export async function readSessionToken(): Promise<string> {
  return (await cookies()).get(accountConfig.session.cookie)?.value ?? "";
}

export async function clearSessionCookie(): Promise<void> {
  (await cookies()).delete(accountConfig.session.cookie);
}
