import Link from "next/link";
import { currentUser } from "@/accounts/current";
import { latestIncomingId, unreadCount } from "@/chat/conversations";
import { pollTiming } from "@/chat/poll-timing";
import { chatConfig } from "@/config";
import { getDb } from "@/db/server";
import { logOutAction } from "../_actions/account";
import { ghostButton, primaryButton } from "./buttons";
import { UnreadBadge } from "./unread-badge";

/**
 * The account part of the header (ACC-03, CHT-07): "Log in", or "Messages" with the number of
 * conversations that have something new, and "Log out". It reads the session, so the layout
 * renders it behind <Suspense> and the rest of every page stays static. On a phone, Messages is a
 * chat icon and Log out moves into the menu (owner's request, 24 December 2026). White on the charcoal
 * bar and menu (template style, same day).
 */
export async function AccountNav() {
  const user = await currentUser();
  if (!user) {
    return (
      <Link
        href="/login"
        className="inline-flex h-9 items-center rounded-full px-3 text-[0.9375rem] font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white hover:no-underline md:px-1 md:hover:bg-transparent"
      >
        Log in
      </Link>
    );
  }
  const db = getDb();
  const [unread, latestIncoming] = await Promise.all([unreadCount(db, user), latestIncomingId(db, user)]);
  return (
    <div className="flex items-center gap-5 text-[0.9375rem]">
      <Link
        href="/messages"
        className="relative inline-flex size-11 items-center justify-center rounded-full font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white hover:no-underline md:size-auto md:gap-2 md:py-1 md:hover:bg-transparent"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 md:hidden" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
          <path d="M12 4c4.7 0 8.5 3.1 8.5 7s-3.8 7-8.5 7c-.9 0-1.8-.1-2.6-.3L5 19.5l1.2-3.4C4.6 14.8 3.5 13 3.5 11c0-3.9 3.8-7 8.5-7z" />
        </svg>
        <span className="sr-only md:not-sr-only">Messages</span>
        {/* Keeps itself current: new messages show (with a chime) and read ones clear without reloading. */}
        <UnreadBadge
          initial={unread}
          initialLatestIncoming={latestIncoming}
          polling={pollTiming(chatConfig.unreadPollMs)}
          className="absolute top-0.5 right-0 ring-2 ring-brand-deep md:static md:ring-0"
        />
      </Link>
      <form action={logOutAction} className="hidden md:block">
        <button type="submit" className="py-1 font-semibold text-white/60 transition-colors hover:text-white">
          Log out
        </button>
      </form>
    </div>
  );
}

/** The account links at the foot of the phone menu: Log out, or Log in and Create account. */
export async function AccountMenuItems() {
  const user = await currentUser();
  if (!user) {
    return (
      <div className="grid grid-cols-2 gap-3 border-t border-white/10 pt-6">
        <Link href="/login" className={`${ghostButton} h-12 text-base`}>
          Log in
        </Link>
        <Link href="/signup" className={`${primaryButton} h-12 text-base`}>
          Create account
        </Link>
      </div>
    );
  }
  return (
    <div className="border-t border-white/10 pt-6">
      <p className="px-4 text-sm text-white/60">Logged in as {user.name}</p>
      <form action={logOutAction} className="mt-3">
        <button type="submit" className={`${ghostButton} h-12 w-full text-base`}>
          Log out
        </button>
      </form>
    </div>
  );
}

/** Same footprint as the signed-out link, so the header doesn't jump while the session is read. */
export function AccountNavFallback() {
  return <span className="inline-block h-9 w-14" aria-hidden="true" />;
}
