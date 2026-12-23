# ADR 0011: Chat files kept in the database; emoji and a new-message chime

- **Status:** Accepted, amended 2026-12-03 (stickers); see the amendment at the end. Since 2026-12-23 the checks the chime relies on run every few seconds only while someone is using the page ([ADR 0012](0012-check-for-messages-only-while-in-use.md))
- **Date:** 2026-12-02
- **Design reference:** system design v3.2, §6 (`CHT-10`, `CHT-11`, `CHT-12`); builds on [ADR 0010](0010-expert-chat-demo-profiles.md) and [ADR 0007](0007-host-on-vercel.md)

## Context

On 2 December 2026 the owner asked for three additions to the chat: sending files, emoji, and a sound when a message arrives. Asked the same day, the owner chose:

- to keep files **in the database**, rather than in a separate storage service (Vercel Blob), which would have meant setting one up;
- to allow **any kind of file**;
- to play the sound on every page for logged-in members and experts, and on the admin Chats pages.

The site runs on Vercel's free plan with a free Neon database ([ADR 0007](0007-host-on-vercel.md)). A request to a Vercel function can carry at most 4.5 MB, and the free database has limited room. The site already keeps raw data files in a database table on Vercel.

## Decision

- **Where files live (`CHT-10`):** a `chat_attachments` table holds each file's bytes, its cleaned name, its kind, the type the browser gave, and its size. Each message has at most one file, and deleting the message deletes the file.
- **Limits:** these are all in `chatConfig.attachment` in `src/config.ts`.
  - Each file can be up to 4 MB, which stays under Vercel's limit with room for the message.
  - Each account can send 30 files a day. The admin has no daily limit.
  - All files together can take up to 300 MB. Past that, uploads stop with a message asking for a link instead, and text messages still work.
- **Smaller photos:** the browser shrinks photos and screenshots before sending when they are over 1 MB, or wider or taller than 2,400 pixels. They become JPEGs of at most 2,400 pixels, so most screenshots end up well under 1 MB.
- **Privacy:** files open only through addresses that check who is asking.
  - `/api/chat/files/<number>` serves the conversation's member and the expert account linked to it; anyone else gets "not found" (`CHT-05`).
  - `/admin/api/chats/files/<number>` serves the admin, behind the admin password.
  - Files are never public and never cached by shared caches.
- **Safety:** any kind of file is accepted, but nothing anyone sends can run on this site.
  - A file is shown as a picture only when its first bytes prove it is a PNG, JPEG, GIF or WebP. The name and the type the browser claims don't count. SVG is never shown, because it can carry scripts.
  - Every other file is handed over as a download of unknown type ("attachment", `application/octet-stream`), which browsers save rather than open.
  - Every file response forbids content sniffing and carries a sandboxing Content Security Policy.
  - File names lose folders, control characters and the characters that reverse text, which can disguise "fdp.exe" as "exe.pdf".
- **Sending:** the chat sends a form with the message and an optional file. The send address still accepts JSON, so pages opened before this change keep working. The admin replies through `POST /admin/api/chats/<id>` instead of a Server Action, because Server Actions take at most 1 MB by default. Like the member's address, it accepts posts only from this site's own pages, since browsers attach the admin password to any site's requests.
- **Emoji (`CHT-11`):** an Emoji button in the message box opens a panel of 64 common emoji in four groups. Clicking one adds it where the cursor is.
  - Each emoji has a name, which screen readers say.
  - All are from Emoji 11 or older, so Windows 10 can draw them.
  - There is no emoji library; the list is in `src/app/_components/emoji.ts`.
- **Chime (`CHT-12`):** a short two-note sound that the browser makes itself, so there is no sound file to license.
  - **Where it plays:** the header's unread check, which already runs every 5 seconds on every page while someone is logged in, also returns the number of the newest message from the other side. When that number goes up, the page chimes. The admin Chats list and an open admin conversation do the same for members' messages.
  - **No double chimes:** only the header chimes for members and experts, so an open chat doesn't chime twice. Across tabs, the number of the last message that chimed is kept in the browser's storage, and only the first tab to notice a message chimes.
  - **Off switch:** a **Sound** switch on the chat, Messages and admin Chats pages turns it off for that browser.
  - **Browser rules:** browsers allow sound only after the person has clicked or pressed a key on the page, so the first message after opening a page can arrive silently.

## Consequences

- **Database space:** files share the free database's room with everything else. 300 MB in all leaves room for the rest; if it fills, people are asked to send links, and the owner can delete old conversations on the admin Chats page.
- **No virus scanning:** files are kept and handed over as they are, and the site can't vouch for what someone sends. Since anyone can send any kind of file, members and experts should open files only from people they trust. A scanning service would be a later addition.
- **Privacy policy:** it must also cover files sent in chat (§13).
- **Phones:** a file taken straight from an iPhone's camera arrives as a JPEG in most browsers, and shows as a picture. HEIC files that arrive as they are show as a download.

## Amendment, 3 December 2026: stickers

The owner asked for stickers: big emoticons sent as a message of their own, like LINE or KakaoTalk stickers.

- A **Stickers** button beside Emoji opens 24 of them. Clicking one sends it at once; the text and file being written stay in the box.
- A sticker is a message whose text is that one emoji, so nothing new is stored and every page that shows messages shows stickers. Any message of only 1 to 3 emoji (counted as whole emoji, with skin tones, flags and joined families as one) shows large without a bubble.
- They are the system's own emoji drawn large, so there are no images to host or license; all are from Emoji 11 or older, so Windows 10 draws them.
- They count towards the limit of 20 messages per minute (`CHT-06`).
