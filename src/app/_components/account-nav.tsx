import Link from "next/link";
import { currentUser } from "@/accounts/current";
import { unreadCount } from "@/chat/conversations";
import { getDb } from "@/db/server";
import { logOutAction } from "../_actions/account";

/**
 * The account part of the header (ACC-03, CHT-07): "Log in", or "Messages" with the number of
 * conversations that have something new, and "Log out". It reads the session, so the layout
 * renders it behind <Suspense> and the rest of every page stays static.
 */
export async function AccountNav() {
  const user = await currentUser();
  if (!user) {
    return (
      <Link href="/login" className="py-1 text-base font-medium text-ink-2 hover:text-ink hover:no-underline">
        Log in
      </Link>
    );
  }
  const unread = await unreadCount(getDb(), user);
  return (
    <div className="flex items-center gap-5 text-base">
      <Link href="/messages" className="flex items-center gap-2 py-1 font-medium text-ink-2 hover:text-ink hover:no-underline">
        Messages
        {unread > 0 && (
          <span className="min-w-6 rounded-full bg-accent px-1.5 text-center text-sm font-bold text-brand-deep">
            {unread}
            <span className="sr-only"> with new messages</span>
          </span>
        )}
      </Link>
      <form action={logOutAction}>
        <button type="submit" className="py-1 font-medium text-ink-3 hover:text-ink">
          Log out
        </button>
      </form>
    </div>
  );
}

/** Same footprint as the signed-out link, so the header doesn't jump while the session is read. */
export function AccountNavFallback() {
  return <span className="inline-block h-8 w-14" aria-hidden="true" />;
}
