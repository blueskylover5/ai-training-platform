"use server";

import { refresh } from "next/cache";
import { headers } from "next/headers";
import {
  createExpertLoginAsAdmin,
  linkExpertAsAdmin,
  resetPasswordAsAdmin,
  unlinkExpertAsAdmin,
  type AdminAccountResult,
} from "@/accounts/admin";
import { getDb } from "@/db/server";
import { adminSettings } from "@/visits/admin-auth";

/*
 * The account page's Server Actions (ACC-06, ACC-08, CHT-04). proxy.ts asks for the admin password before
 * the page loads; each action checks it again, because Server Actions can be called directly.
 */

async function deps() {
  return { authorization: (await headers()).get("authorization"), settings: adminSettings(), db: getDb() };
}

export async function resetPasswordAction(_previous: AdminAccountResult | null, form: FormData): Promise<AdminAccountResult> {
  return resetPasswordAsAdmin(await deps(), form.get("userId"));
}

export async function linkExpertAction(_previous: AdminAccountResult | null, form: FormData): Promise<AdminAccountResult> {
  const result = await linkExpertAsAdmin(await deps(), form.get("userId"), form.get("expertSlug"));
  if (result.ok) refresh();
  return result;
}

export async function unlinkExpertAction(_previous: AdminAccountResult | null, form: FormData): Promise<AdminAccountResult> {
  const result = await unlinkExpertAsAdmin(await deps(), form.get("userId"));
  if (result.ok) refresh();
  return result;
}

export async function createExpertLoginAction(_previous: AdminAccountResult | null, form: FormData): Promise<AdminAccountResult> {
  const result = await createExpertLoginAsAdmin(await deps(), {
    expertSlug: form.get("expertSlug"),
    email: form.get("email"),
    password: form.get("password"),
  });
  if (result.ok) refresh();
  return result;
}
