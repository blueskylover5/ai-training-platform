# ADR 0010: One-to-one chat with experts on the site, starting with demo profiles

- **Status:** Accepted, amended 2026-11-30 (one expert per platform), 2026-12-01 (no expert names; the owner's Chats page) and 2026-12-23 (simpler cards, no Demo tag); see the amendments at the end. Files, emoji and a chime were added on 2026-12-02 ([ADR 0011](0011-chat-files-in-database.md)). Since 2026-12-23, pages check for new messages often only while someone is using them ([ADR 0012](0012-check-for-messages-only-while-in-use.md))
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
- **Delivery (`CHT-02`):** the open chat asks `/api/chat/<id>?after=<last id>` for new messages every 4 seconds (every 30 seconds in a background tab; rarely while nobody is using the page since [ADR 0012](0012-check-for-messages-only-while-in-use.md)), and sends with `POST /api/chat/send`.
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
- **Replacing the demos:** when real experts join, their profiles replace the generated ones. Conversations refer to a profile's address (such as `outlier`), so a real expert can take over a demo profile's address and keep its conversations.

## Amendment (2026-11-30): one expert per platform, on one page

The owner clarified the same day: each AI training platform has **one** expert, and all of them appear on a single page, with a placeholder icon representing the platform as the picture.

- **The page:** `/experts` lists 50 platforms A to Z: the 12 the home page names, under the names and addresses they had, and the next 38 by open roles in the AITraining.jobs data of 9 November 2026, under the names published there. Each card shows a placeholder platform icon (a chip with the platform's first letter on a coloured tile), the platform's name, its demo expert, and the Chat button.
- **Fixed list:** the list stays fixed rather than following the live figures, so profile addresses and conversations stay put.
- **Addresses:** an expert's address is now the platform's, such as `outlier`. The per-platform tabs are gone, and `/experts/<platform>` goes to `/experts` with a temporary redirect.
- **Earlier data:** migration `0007_one_expert_per_platform` moves conversations and expert links made for the earlier addresses (such as `outlier-07`):
  - A member's conversations with several experts of one platform become one conversation, keeping every message.
  - When several accounts were linked to experts of one platform, the first keeps the platform's expert and the others become member accounts.

## Amendment (2026-12-01): no expert names

At the owner's request, experts have no personal names on the site. Each is called after their platform ("AfterQuery expert"), the cards say "Platform expert" with the "Demo" tag, and the buttons say "Chat with the expert". The demo profiles no longer have generated names. Expert logins are created by the owner (ADR 0009, `ACC-08`).

## Amendment (2026-12-01): the owner's Chats page

At the owner's request, the admin pages gain **Chats** (`/admin/chats`, `CHT-09`): every conversation with every expert in one place, behind the admin password.

- **Reading and filtering:** totals (all conversations, waiting for a reply), filters by expert and "waiting for a reply", and every message of any conversation.
- **Replying:** the owner can reply as the conversation's expert. The message is stored as the expert's with no sending account; the member sees it as the expert's reply.
- **Deleting:** the owner can delete a single message, which updates who wrote last, or a whole conversation. A conversation left with no messages goes too.
- **Live updates:** the list and the open conversation refresh every few seconds, like the Messages page.
- **Unread marks:** reading on the admin page marks nothing read for the member or the expert.

This reverses the earlier rule that the admin pages never show messages (`CHT-05`). Members' chats are no longer seen only by the two people in them, so the privacy policy (§13) must say that the owner can read, answer and delete them.

## Amendment (2026-12-01): platform logos, no time zone

At the owner's request, an expert's picture is now the platform's own logo: its site icon, as the home page's platforms already had, saved as a 128 × 128 PNG in `public/images/platforms` (sources in [image and video credits](../image-credits.md)). Where we have none, the placeholder icon stays: Sigma AI's site has no icon, and we could not confirm the sites of Lifted (Upwork), Pasiflora AI and Fleet AI, so we show no logo rather than a wrong one. The cards no longer show a time zone; the generator still makes the same draw, so every expert's other details stay as they were.

## Amendment (2026-12-23): simpler cards, no Demo tag

At the owner's request, to make the pages simpler, the expert cards show only the platform's logo and name, "Platform expert", the languages and the Chat button. The **Demo** tag, the specialty and the "Can help with" topics are gone from the cards, the chat page and the Messages list. This drops the earlier rule that every card and chat says "Demo". The Experts page hero still says the profiles are examples while our team gets set up, and the list heading still says "demo profiles". The generator still makes the same draw, specialty and topics included, so every expert's languages stay as they were.
