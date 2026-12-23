# ADR 0012: Check for new messages often only while someone is using the page

- **Status:** Accepted
- **Date:** 2026-12-23
- **Design reference:** system design v3.2, §6 (`CHT-02`, `CHT-07`, `CHT-09`, `CHT-12`); changes the timing in [ADR 0010](0010-expert-chat-demo-profiles.md) and [ADR 0011](0011-chat-files-in-database.md)

## Context

On 23 December 2026 the live site's database stopped answering. Neon reported "Your account or project has exceeded the quota" (code `53000`). Logging in, chat, Messages, the admin pages' data, the visitor log and the Contact us form all failed; pages served from prebuilt copies still loaded.

The site uses Neon's free plan ([ADR 0007](0007-host-on-vercel.md)). It counts the hours the database is awake against a monthly allowance and lets it sleep 5 minutes after its last query. When the allowance runs out, the database stays off until the next month or a paid plan. No data is lost.

Since 1 and 2 December, logged-in pages have kept themselves current by asking the server again and again: the header's unread count and the Messages page every 5 seconds, an open chat every 4 seconds, and the admin Chats pages every 4 to 5 seconds. In a background tab they still asked every 30 seconds. One tab left open anywhere, by the owner, an expert or a member, kept the database awake around the clock. That is the most likely reason the allowance ran out; the Neon console's usage page shows which limit was reached.

The owner chose, on 23 December 2026, to keep the live updates but make them check rarely when nobody is using the page.

## Decision

- **In use:** a page is in use while its tab is in front and someone has clicked, typed, scrolled, touched or moved the mouse on it in the last 10 minutes. Opening a page and switching back to its tab count as use. In use, pages check as often as before: 5 seconds for the header, Messages and the admin Chats list, 4 seconds for an open chat.
- **Away:** any other time. An away page waits 15 minutes before checking, then 30 minutes, then once an hour. The database sleeps between those checks.
- **Coming back:** the first sign of use on an away page, or bringing its tab to the front, checks at once and returns to checking every few seconds.
- **One timer for all:** the header, the Messages page, an open chat and the admin Chats list and conversation all use the same timing (`src/chat/polling.ts`). The waits are in `chatConfig.away` in `src/config.ts`. Nothing changes on the server.

## Consequences

- **The database can sleep:** a tab forgotten for a day now checks about 25 times instead of almost 3,000. The database is awake mainly while people actually use the site, plus about 5 minutes after each away check and after the trends collection every 6 hours.
- **Later chimes in background tabs:** a message that arrives while a page is away shows, and chimes (`CHT-12`), at the next check: within 15 minutes at first, up to an hour later after a long time away, or at once when the person comes back. For instant alerts while nobody is at the page, email alerts for new messages (`CHT-08`) would cost no checking at all.
- **No more pages that check constantly:** any new page that updates itself should use `usePolling` from `src/app/_components/live-updates.ts`, not its own timer.
- **Getting the site back now:** this change keeps the database from being kept awake; it doesn't restore the allowance. Until the next monthly period, only a paid Neon plan brings the database back.
