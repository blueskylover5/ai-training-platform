"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { contactConfig } from "@/config";
import { logIn, safeNext, signUp, type AccountFormState, type AccountOutcome } from "@/accounts/credentials";
import { clearSessionCookie, readSessionToken, setSessionCookie } from "@/accounts/current";
import { deleteSession } from "@/accounts/sessions";
import { clientAddress } from "@/contact/address";
import { getDb } from "@/db/server";

/*
 * The account forms' Server Actions (ACC-01 to ACC-03). They check everything themselves; on
 * success they set the session cookie and go on to the page the person came from.
 */

async function visitorAddress(): Promise<string> {
  const { header, trustedProxyHops } = contactConfig.address;
  // The entry our hosting proxy added, never one the visitor sent (as for CON-04).
  return clientAddress((await headers()).get(header), trustedProxyHops);
}

async function finish(outcome: AccountOutcome, form: FormData): Promise<AccountFormState> {
  if (outcome.status !== "signed-in") return outcome;
  await setSessionCookie(outcome.session);
  const next = typeof form.get("next") === "string" ? String(form.get("next")) : null;
  // The form then loads `next` in a fresh request, which carries the new cookie (see AccountFormState).
  return { status: "done", next: safeNext(next), values: { name: outcome.user.name, email: outcome.user.email } };
}

async function attempt(form: FormData, run: typeof signUp): Promise<AccountFormState> {
  let outcome: AccountOutcome;
  try {
    outcome = await run(getDb(), form, { address: await visitorAddress() });
  } catch (error) {
    console.error("[accounts] Sign-up or log-in failed:", error);
    const email = typeof form.get("email") === "string" ? String(form.get("email")).trim() : "";
    const name = typeof form.get("name") === "string" ? String(form.get("name")).trim() : "";
    return { status: "error", values: { name, email } };
  }
  return finish(outcome, form);
}

export async function signUpAction(_previous: AccountFormState, form: FormData): Promise<AccountFormState> {
  return attempt(form, signUp);
}

export async function logInAction(_previous: AccountFormState, form: FormData): Promise<AccountFormState> {
  return attempt(form, logIn);
}

export async function logOutAction(): Promise<void> {
  await deleteSession(getDb(), await readSessionToken());
  await clearSessionCookie();
  redirect("/");
}
