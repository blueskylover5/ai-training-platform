# ADR 0010: One-to-one chat with experts on the site, starting with demo profiles

- **Status:** Accepted
- **Date:** 2026-11-30
- **Design reference:** system design v3.2, §6 (`EXP-13`, `CHT-01` to `CHT-08`; replaces `EXP-11` for now)

## Context

The design planned contact requests: a member asks an expert, the expert accepts, and the conversation continues off the site, unrecorded (`EXP-01` to `EXP-11`). On 30 November 2026 the owner asked instead for:

- a page introducing experts for each AI training platform, 50 per platform, as cards with a **Chat** button;
- chat on the site, after registration and login;
- experts who log in being able to message each person directly;
- no channel chat.

Asked the same day, the owner chose: members start conversations and experts reply; one tab per platform; and, for now, **fixed demo experts** with no expert registration.

## Decision

- **Experts page (`EXP-13`):** `/experts`, one tab per platform from the home page's list (`/experts/<platform>`, built ahead of time). Each tab shows that platform's 50 experts as cards: initials, name, specialty, three help topics from the controlled list, languages, time zone, and a **Chat with …** button.
- **Demo profiles:** made by a seeded generator in `src/experts/demo.ts`, so they never change between builds: 50 per platform, first name and last initial, no photos.
  - Every card and chat says **Demo**, and the hero says they are examples while our team gets set up.
  - They carry no ratings, reviews or "cases solved", which would be made-up records.
- **Chat (`CHT-01` to `CHT-03`):**
  - Only one-to-one conversations exist, between a member and an expert profile, at most one per pair. There are no group chats, channels or rooms; the database has no way to express one.
  - The member's first message creates the conversation. Expert accounts can only reply.
- **Expert accounts (`CHT-04`):** the owner links an existing account to a demo profile on `/admin/accounts`. That account then sees the profile's conversations on its Messages page, earlier ones included, and replies as the profile. Unlinking turns it back into a member account.
- **Delivery (`CHT-02`):** the open chat asks `/api/chat/<id>?after=<last id>` for new messages every 4 seconds (every 30 seconds in a background tab), and sends with `POST /api/chat/send`.
  - Vercel functions can't hold WebSocket connections, so asking regularly is the simplest thing that works on our hosting with no new service.
  - Sends must come from our own pages (Sec-Fetch-Site or Origin), on top of the SameSite cookie.
- **Privacy (`CHT-05`):** a conversation is visible only to its member and to the account linked to its expert profile. The admin pages don't show messages.
- **Limits (`CHT-06`):** 2,000 characters per message, 20 messages per minute per account, and 10 new chats per member per day.
- **Unread marks (`CHT-07`):** each side's "read up to" time. The header shows how many conversations have something new.

## Consequences

- **`EXP-11` no longer holds:** conversations are stored on our server. The privacy policy (§13) must say so, and how long messages are kept, before the site is promoted.
- **The request flow is on hold:** acceptance, expiry, waitlist and follow-ups (`EXP-01` to `EXP-09`) wait until real experts join.
- **Replies are slow:** most demo profiles have nobody behind them until the owner links team accounts, so members may wait. The page says so.
- **Not yet built (`CHT-08`):** reporting a conversation (`EXP-10`), blocking someone, deleting messages and email alerts for new messages.
- **Hosting cost:** while a chat is open, it makes one small request every 4 seconds. That is fine on the free plans at today's traffic. If traffic grows, a push service (for example Pusher or Ably) can replace it without changing the database.
- **Replacing the demos:** when real experts join, their profiles replace the generated ones. Conversations refer to a profile's address (such as `outlier-07`), so a real expert can take over a demo profile's address and keep its conversations.
