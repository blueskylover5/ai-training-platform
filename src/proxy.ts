import type { NextRequest } from "next/server";
import { adminGate, adminSettings } from "./visits/admin-auth";

/**
 * The admin pages' tab icons (owner's request, 3 December 2026), open to all: plain pictures that say
 * nothing private, so a browser tab shows them whatever it does with the password. Exactly these
 * four addresses; everything else under /admin stays behind the password.
 */
const openIcons = /^\/admin\/(visits|chats|accounts|figures)\/icon\.svg$/;

/** Whether an admin address may load without the password. */
export const isOpenAdminPath = (pathname: string) => openIcons.test(pathname);

/**
 * Guards the admin pages (VIS-03, ADR 0008): the browser asks for the admin user name and password
 * before any of them runs. The pages check again themselves, in case this ever stops matching.
 */
export function proxy(request: NextRequest) {
  if (isOpenAdminPath(request.nextUrl.pathname)) return undefined;
  return adminGate(request.headers.get("authorization"), adminSettings()) ?? undefined;
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
