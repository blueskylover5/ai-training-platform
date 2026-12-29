# ATRE (AI Training Resolution Expert): system design

**System design · Version 3.2 · 13 November 2026**

| | |
|---|---|
| **Status** | Proposed for build |
| **Replaces** | v2.1 (paid plans with crypto billing) |
| **Model** | Free for everyone |
| **Audience** | Product owner, engineering team, AI coding agents, QA, operations |
| **Conventions** | **MUST**, **SHOULD** and **MAY** follow RFC 2119. Requirement IDs (for example `EXP-04`) are stable: cite them in code, tests and pull requests. |

---

## 1. Summary

The service has two jobs:

1. **Attract experts into AI training work.** It shows real market data as charts and figures: how many roles are open, which kinds of work are growing, and what they pay. Doctors, lawyers, engineers, linguists and other professionals can see where their skills are in demand.
2. **Help them succeed.** When experts run into problems, the site connects them with members of our own team who have already worked through the same problems. Since 30 November 2026 the two talk in a one-to-one chat on the site (`CHT-01`); for now the experts are demo profiles (`EXP-13`).

Everything is free. Data comes from AITraining.jobs open data (CC BY 4.0) and, for the optional jobs module, from their partner feed under terms confirmed on 9 November 2026.

### What changed in v3.2 (13 November 2026)

- The **Platforms** page is now a four-part guide: platform status (the platform race), projects by sector, pay, and contact. The menu reads "Job market", "Platform guide" and "Contact us".
- Added a **general contact section** that anyone can use without signing in: an email form, plus Telegram and Discord links (`CON-01` to `CON-06`, §6). See [ADR 0005](adr/0005-public-contact-form.md).
- 14 November 2026: the Telegram and Discord buttons use two personal accounts until the team has its own channels, as an exception to `SEC-03` approved by the owner (`CON-05`, #3).
- 15 November 2026: by the owner's decision, the contact section is shorter (#7). The "We can help with" list, the "Your account stays yours" box, the topic list and the rules confirmation are gone, so the form asks only for an email address, a message and, optionally, a name (`CON-02`, `CON-06`, `AT-15`).
- The site is light only (black text on a white page) with a larger, roomier layout.
- 18 November 2026: at the owner's request, trend figures are collected every 6 hours (00:30, 06:30, 12:30 and 18:30 UTC) by a schedule inside the app server. A later run on the same date replaces that date's figures with the newer file, the pages show the time of the figures, and the out-of-date notice appears after 8 hours (`TRD-01`, `TRD-09`, `TRD-11`, `AT-01`). See [ADR 0006](adr/0006-collect-every-6-hours.md).
- 18 November 2026: at the owner's request, the contact section moved from the end of the Platform guide to its own **Contact us** page (`/contact`, #9). The menu and the home page link there, the guide has three parts again and ends with the same "Struggling with AI training?" box as the home page, and old `/platforms#contact` links land on `/contact` (`CON-01`).
- 19 November 2026: the site is hosted on Vercel (free plan) with a Neon Postgres database. On Vercel, a Vercel Schedule calls a protected address every 6 hours instead of the schedule inside the app server, and raw copies of downloaded files are kept in the database (`TRD-01`). See [ADR 0007](adr/0007-host-on-vercel.md).
- 19 November 2026: at the owner's request, each contact message is also emailed to the owner through Resend, with the visitor's address as Reply-To (`CON-03`). See the amendment to [ADR 0005](adr/0005-public-contact-form.md).
- 19 November 2026: by the owner's decision, the site keeps a **visitor log**: each page view with its time, page, IP address, approximate location and browser, kept without a time limit, shown only on a password-protected admin page. The footer tells visitors (`VIS-01` to `VIS-04`, §10). See [ADR 0008](adr/0008-visitor-log.md).
- 19 November 2026: at the owner's request, the site has no footer. The data credit line now sits under the headline figures on the home page and the Platform guide, as it already did under every chart (`TRD-04`). The notice that visits are logged went with the footer (`VIS-02`).
- 19 November 2026: the product is named **AI Training Resolution Expert (ATRE)**, and "ATRE" is its logo and favicon. The site has brand colours (indigo with amber highlights). The home page now speaks to people who are stuck on AI training work: a headline over a background slideshow of photos, then a section with who it is for and what we do, "Are you facing these challenges?", and the platforms we help with. The job market overview moved to `/market` (menu: "Job market"). The heroes of the home page, Job market and the Platform guide have a call-to-action row: "Tell us where you're stuck" to Contact us. Contact us has none, because its form is already there; at the owner's request, the Telegram and Discord buttons appear on Contact us only. The photos are CC0 or public domain, and the platform badges show each platform's own site icon; sources are in [image credits](image-credits.md).
- 19 November 2026: the site has its own domain, **www.ai-solver.support** (on Vercel; `ai-solver.support` redirects there). The data feed requests name it so AITraining.jobs can see who is reading.
- 20 November 2026: at the owner's request, the visitor log on `/admin/visits` shows times in Japan time (JST). The database still keeps UTC, and the CSV download has both (`VIS-03`).
- 21 November 2026: at the owner's request, the home page hero names the main AI training platforms (AfterQuery, Outlier, Handshake and DataAnnotation, with their icons and "and more"), asks visitors whether they work on any of them, and offers full support when they run into trouble there. The headline "Stuck on an AI training project? We'll get you through it." is replaced.
- 23 November 2026: at the owner's request, the Job market and Platform guide pages are one page, **Best platforms** (`/platforms`; menu: "Best platforms"). Its hero names today's top picks from the figures (most open roles, hiring fastest, most roles advertising $100+ an hour, best odds of $100+ an hour) and says we give full support to anyone who has trouble creating an account. Four numbered sections follow (platform ranking, fields in demand, pay, hiring trend), each a short summary with a "View more" button that opens its full table. `/market` redirects there permanently (`TRD-09`, `TRD-10`).
- 30 November 2026: at the owner's request, the Telegram button on Contact us opens `@yetotensei` (`https://t.me/yetotensei`) instead of `@happyman01110` (`CON-05`).
- 30 November 2026: at the owner's request, the site has **accounts** and an **Experts** page with **one-to-one chat**. People sign up and log in with an email address and a password (`ACC-01` to `ACC-07`, [ADR 0009](adr/0009-accounts-email-password.md)). `/experts` has one tab per platform with 50 demo expert profiles each, labelled as demo; each card's Chat button opens a chat with that expert, after logging in. Members start conversations; accounts the owner links to an expert profile reply to them. There are no group chats or channels (`EXP-13`, `CHT-01` to `CHT-08`, [ADR 0010](adr/0010-expert-chat-demo-profiles.md)). Conversations are now stored on the site, so `EXP-11` no longer holds, and the contact-request flow (`EXP-01` to `EXP-09`) is on hold.
- 30 November 2026, later: the owner clarified that there is **one expert per platform**, all on one page. `/experts` now shows 50 platforms A to Z, each with one demo expert and a placeholder platform icon instead of a photo; the per-platform tabs are gone (`/experts/<platform>` goes to `/experts`). Conversations and expert links made for the earlier addresses (such as `outlier-07`) moved to the platform's expert (`outlier`) (`EXP-13`).
- 1 December 2026: at the owner's request, experts have **no names** on the site: each is "the <platform> expert" (for example "AfterQuery expert"), and the buttons say "Chat with the expert". The owner **creates each expert's login** (email and password) on `/admin/accounts`; the expert logs in on the log-in page and lands on their Messages page (`ACC-08`, `CHT-04`, `EXP-13`).
- 1 December 2026, later: at the owner's request, the header's unread count and the Messages page update **without reloading** (`CHT-07`).
- 1 December 2026, later: at the owner's request, a new admin page, **Chats** (`/admin/chats`), shows every conversation with every expert in one place. The owner can read them, reply as the expert, and delete messages or whole conversations (`CHT-09`). `CHT-05` changed accordingly: the owner can now read members' chats, which the privacy policy must say.
- 1 December 2026, later: at the owner's request, the site has a **clean, fresh design** in place of the look of 19 November, which read as made by AI. The home page hero's background slideshow and all stock photos are gone. Beside the hero headline is a short example conversation with a platform expert, labelled "Example conversation", and each challenge has a drawn line icon. The colours are now near-black on white with one fresh green for actions and links, replacing indigo and amber. Headlines are set in an editorial serif (Newsreader); the rest of the text stays in Geist. Buttons have softly squared corners instead of pills, and panels use hairline borders instead of shadows. The logo and favicon are a green square with a tick beside the ATRE wordmark. The words, pages and features are unchanged.
- 1 December 2026, later: at the owner's request, the heroes of the home page, Best platforms and Experts have a **background video** (free Mixkit stock videos: someone working at a laptop, a laptop showing charts, a video call), muted and looping behind a dark layer, with a lighter copy for phones. Visitors who ask for less motion or to save data see a still instead, and a button in the corner pauses it. The home page's challenges have **their photos back** (the same CC0 photos as before), and the example conversation moved from the hero to "What we do". Sources are in [image and video credits](image-credits.md).
- 1 December 2026, later: at the owner's request, the hero videos **play even when the device asks for less motion**. Windows with "Show animations in Windows" turned off asks every site for less motion, so on the owner's computer the videos never started. The pause button in the corner still stops them (WCAG 2.2.2); only browsers that ask to save data get the still. On the home page, "What we do" is shorter and a little wider: a shorter text, a two-message example and a link to Experts beside the button.
- 1 December 2026, later: at the owner's request, the example in "What we do" shows only the member's message; the expert's reply is removed.
- 1 December 2026, later: at the owner's request, "What we do" has no example chat at all. "Chat with a platform expert" is now a button (white, with a green border) beside "Tell us where you're stuck".
- 1 December 2026, later: at the owner's request, the expert cards show **the platform's own logo** instead of the placeholder icon, and **no time zone**. 46 of the 50 platforms have their site icon (the home page's 12 plus 34 more, sources in [image and video credits](image-credits.md)); Sigma AI (no icon on its site), and Lifted (Upwork), Pasiflora AI and Fleet AI (sites not confirmed) keep the placeholder. The logos also show on the chat page and the Messages page. The experts' other details are unchanged (`EXP-13`).
- 1 December 2026, later: at the owner's request, the home page's challenges are **six separate cards** with space between them, the hero videos have **no play or pause button**, and `/admin/accounts` shows **expert accounts and user accounts on separate tabs**, each with its count (`ACC-06`). Without the button, the videos can't be paused, which WCAG 2.2.2 asks for; this is the owner's choice. Browsers that ask to save data still get the still.
- 2 December 2026: at the owner's request, chat has **files, emoji and a chime** ([ADR 0011](adr/0011-chat-files-in-database.md)). Members, experts and the owner on the admin Chats page can send a file with a message, or on its own. Any kind of file is allowed, up to 4 MB, and kept in the database, private to the conversation; pictures show in the chat and other files are downloads (`CHT-10`). An Emoji button adds common emoji (`CHT-11`). A short sound plays when a message arrives, on every page while logged in and on the admin Chats pages, with a Sound switch to turn it off (`CHT-12`).
- 3 December 2026 (live from 23 December): at the owner's request, chat has **stickers**: a Stickers button beside Emoji opens 24 big emoticons, and clicking one sends it at once as a message of its own, like LINE or KakaoTalk stickers. A sticker, or any message of only 1 to 3 emoji, shows large without a bubble (`CHT-11`).
- 3 December 2026: at the owner's request, the three admin pages have **their own tab icons**, so their browser tabs are easy to tell apart: the Visitor log a bar chart on blue, Chats a speech bubble on orange (conversation pages share it), and Accounts a person on purple. The site's own icon was then the green tick. The three icon files load without the admin password, because a tab shows its icon whatever the browser does with the password; everything else under `/admin` still asks for it (`VIS-03`).
- 23 December 2026: the live database stopped answering: the free Neon plan's monthly allowance had run out, most likely because pages that update themselves kept it awake around the clock, even in forgotten background tabs. At the owner's request, pages now **check for new messages often only while someone is using them** ([ADR 0012](adr/0012-check-for-messages-only-while-in-use.md)). A page in a background tab, or one nobody has touched for 10 minutes, checks after 15 minutes, then 30, then once an hour, and at once when the person comes back (`CHT-02`, `CHT-07`, `CHT-09`). A message that arrives meanwhile chimes at that next check (`CHT-12`).
- 23 December 2026, later: at the owner's request, to make the pages simpler, the expert cards show only the platform's logo and name, "Platform expert", the languages and the Chat button. The **Demo** tag, the specialty (such as "Physics, chemistry and biology") and the "Can help with" topics are gone from the cards, the chat page and the Messages list. The Experts page hero still says the profiles are demo (`EXP-13`). The admin pages no longer say "Japan time (JST)" next to times; the times themselves are still in Japan time (`VIS-03`, `CHT-09`, `ACC-06`).
- 23 December 2026, later: the owner asked to delete the data credit line. The data's licence (CC BY 4.0) requires it, so at the owner's choice it stays in the same places but is **smaller and lighter**: small grey text with grey, faintly underlined links, and no separator line above it under the charts (`TRD-04`).
- 24 December 2026: at the owner's request, the Discord button on Contact us, now **"Join our Discord server"**, opens an invite to the platform's own Discord server, "AI - Solvers", in place of the personal account `sina2949` and its copy button. Discord now meets `SEC-03`; only Telegram still uses a personal account (`CON-05`). An invite link stops working when it expires, so it should be one set never to expire.
- 24 December 2026: at the owner's request ("much more refined", "add animations", "background animations", a chat that looks clean "similar to LINE", especially on a phone), a **redesign** in the site's own green, not a copy of any app:
  - **Chat** (`CHT-02`, `CHT-10`, `CHT-11`, `CHT-12`): on a phone the chat fills the whole screen like a messenger app, with a slim bar (back arrow, the expert's picture and name, the sound switch) and the message box kept above the keyboard; on wider screens it is a tall card over the moving background. Messages from one side within 5 minutes form a group with one picture and one time (`chatConfig.groupWithinMs`); each day has a label ("Today", "Yesterday") that stays at the top while scrolling; new messages pop in. The safety reminder ("Never share your platform login…") sits at the top of the conversation. The message box is a "+" button for files, a rounded box that grows as you write with the Emoji and Stickers buttons in it, and a round Send button; on a phone Enter starts a new line. An empty chat waves hello and offers three first messages to pick. A button jumps back to the newest message after scrolling up.
  - **Header**: one slim, frosted line that stays at the top. On a phone the links fold into a menu button that opens a full-screen menu (with Log in and Create account, or Log out); Messages becomes a chat icon with its count.
  - **Motion**: page titles arrive in turn; sections and cards rise into view as you scroll; cards lift when pointed at; soft colour clouds drift slowly behind several pages; the platform logos slide past in a strip that stops when pointed at and has a Pause button. With "reduce motion" turned on, things fade instead of moving, and the background and logo strip move more slowly.
  - **Messages list** (`CHT-07`): rows like a messenger app's chat list, with round pictures, the time at the top right and a "New" mark.
- 24 December 2026, later: at the owner's request, the **whole site takes the style of a business template** the owner liked (charcoal, orange and navy), recreated in the site's own code; none of the template's code, pictures or words were copied. The words, pages and features are unchanged.
  - **Look**: charcoal heroes with faint contour lines and a warm orange glow; small orange labels in spaced capitals with a short line beside them; headlines that mix heavy and light words; one typeface (DM Sans) for everything. Buttons are rounded pills: bright orange with dark writing and a round dark arrow for the main action. Orange is dark writing on light orange where it fills, and a deeper orange where it is writing on white, so every pair stays easy to read.
  - **Header**: a rounded bar floating on a charcoal strip at the top, with the menu links in white and an orange line under the current page. On a phone the links still fold into the menu button.
  - **Home**: the hero has the platform names as pills, the video in a rounded frame with two small floating cards, and a large outlined "ATRE" at the side on wide screens. "Who we help" is three numbered cards; "What we do" has two photos and a slowly turning round seal; a navy band shows true figures only (the platforms we help with, how often the figures update, one-to-one, free) and the three steps of how it works; the challenges are cards with orange marks.
  - **Footer** (new, the owner's choice): on every page, a charcoal footer with the logo and a short description, the Telegram and Discord buttons, the pages, the ways to get help and the platform disclaimer.
  - The site's icon is now an orange square with a dark tick; the admin tab icons keep their own colours.
- 24 December 2026, later: at the owner's request, the "Until you have a complete solution" box is gone from "What we do". The **"Who is this for?" cards** each have a photo, with the card's number on its edge; the photo grows slightly when pointed at. Later the same day, at the owner's request, the platform name on each photo and the "That's me" row at the foot of each card were removed: a card is now the photo, its number and the situation. The section's **background moves**: its white diagonal streaks drift slowly to and fro, two layers at different speeds, over drifting colour clouds. With "reduce motion" turned on, the streaks stay still and the clouds move more slowly. The photos are CC0; sources in [image credits](image-credits.md).
- 24 December 2026, later: at the owner's request, the four figures in the navy band sit level, each label on one line. Then **"What we do" has a collage of five photos** in place of two: a tall one on the left, two wide ones on the right, and a small and a wide one along the bottom, with the turning ATRE seal where they meet. Each photo grows slightly when pointed at. The seal's words now go exactly once round the circle, with no empty side. Four photos are CC0 and the fifth is the still of the Experts video; sources in [image credits](image-credits.md).
- 24 December 2026, later: at the owner's request, the button on each expert card on `/experts` says just **"Chat"**, so it fits on one line; screen readers hear "Chat with the <platform> expert" (`EXP-13`).
- 29 December 2026: since 18 December, AITraining.jobs answers our automatic download of `roles.json` and `pay.json` with HTTP 403 (seen in the Vercel logs), though the files are still public and its data page still allows programs to read them. We do not disguise our requests to get past this; the owner is asking AITraining.jobs to let them through. Meanwhile, at the owner's request, a new admin page, **Figures** (`/admin/figures`), takes the two files saved by hand from a browser and puts them through the usual checks (`TRD-12`). Per-platform new-role and big-pay counts can't be uploaded, so they are hidden while more than a day older than the roles file.

### What changed in v3.1 (12 November 2026)

Added the **platform race** page (`TRD-11`): each day, per-platform counts of new roles and big-pay roles from the AITraining.jobs job search, alongside open roles from `roles.json`. See [ADR 0004](adr/0004-platform-counts-from-job-search.md).

### What changed from v2.1

| Area | v2.1 | v3.0 |
|---|---|---|
| Pricing | Three paid plans ($1, $2, $3 per month) | Free for everyone |
| Payments | Direct USDC payments, deposit addresses, ledger, refunds | None |
| Expert help | Ticket system, credits, screening engine, engineer payouts | Team expert directory and contact requests; conversations continue by chat or meeting |
| Market data | Not included | New **Trends** module |
| Jobs | Core feature | Optional free module (phase 3) |
| Kept | AITraining.jobs source rules, 3-state eligibility, security baseline | Same |

---

## 2. Goals, users and boundaries

### Success measures

- Trend pages are updated every 6 hours. No chart is ever more than 8 hours old without a visible "out of date" notice.
- At least 90% of contact requests get an answer (accept or decline) from a team expert within 48 hours.
- Tracked weekly: visitors to trend pages, sign-ups, contact requests, share of requests marked "resolved", reports upheld.
- Zero upheld policy incidents involving task content or assessments.

### Roles

| Role | Can | Limits |
|---|---|---|
| Visitor | Read trend pages, browse expert profiles (without contact details), browse jobs | No contact requests, alerts or tracker |
| Member (signed in) | Chat one-to-one with experts (`CHT-01`); later, contact requests, alerts and tracker | Own data only; chat limits (`CHT-06`) |
| Team expert | Answer the chats of the expert profile the admin linked to their account (`CHT-04`); later, edit own profile and capacity | Sees only their profile's conversations; can't start chats (`CHT-03`) |
| Admin | Manage experts, review reports, watch data health, edit trend page text | MFA required; every action audited |

### Boundaries

**In scope:** public market data with credit, introductions between members and our team experts, sharing experience and skills, public job listings with permitted links.

**Never:**

- Help with the content of a specific task, assessment answers, or project guidelines and rubrics covered by a confidentiality agreement.
- Review a member's work before they submit it to a platform.
- Ask for or use anyone's platform login, or log in to platforms on their behalf.
- Scrape logged-in pages, submit applications automatically, or bypass CAPTCHAs.
- Promise acceptance, work or earnings.
- Let experts take private payments from members. The service is free, so experts do not charge members.

The principle for team experts: **share experience, not answers.**

---

## 3. Business model

The service is free for users. Its costs are team time and hosting. Funding is an open decision (§13). Options, which can be combined:

- **Recruiting partnerships.** Platforms pay to reach qualified experts. The trend pages attract exactly that audience.
- **Referral income** from platforms we make direct agreements with.
- **Sponsorship** of trend pages or reports, clearly labelled.
- **Optional paid extras** later, such as in-depth reports. These must never be needed to use the core service.

Measure from day one what partners will ask about: experts attracted per profession and kind of work, sign-ups, and contact outcomes.

---

## 4. Architecture

```mermaid
flowchart LR
  subgraph AITJ[AITraining.jobs]
    OD[Open data - roles.json and pay.json]
    FEED[Job feed - RSS and XML, optional]
  end
  OD --> W[Scheduled worker]
  FEED -.-> W
  W --> DB[(PostgreSQL)]
  W --> RAW[(File storage - raw copies)]
  DB --> WEB[Next.js app]
  WEB --> V[Visitors and members]
  WEB --> EXP[Team experts]
  WEB --> ADM[Admin]
  WEB --> MAIL[Email]
  WEB -.-> TG[Telegram bot, optional]
```

| Component | Choice | Notes |
|---|---|---|
| App | One Next.js + TypeScript codebase (pages and API routes) | Trend pages rendered on the server so search engines index them. FastAPI remains an option if the team prefers Python |
| Charts | Recharts | Line, bar, range and sparkline charts; every chart has an accessible data table |
| Share images | Server-generated Open Graph images per chart | So shared links show the chart on social media |
| Database | PostgreSQL 16 | Point-in-time recovery |
| Worker | Scheduled job runner: on Vercel, a Vercel Schedule that calls a protected address (ADR 0007); on a long-running server, a schedule inside the app server, or cron (ADR 0006) | Trend collection every 6 hours; feed polling if the jobs module is on |
| File storage | S3-compatible; on Vercel, raw copies are kept in a database table for now (ADR 0007) | Raw copies of every downloaded data file; expert photos |
| Email | Transactional provider with SPF, DKIM, DMARC | Contact requests, follow-ups, alerts |
| Sign-in | Email magic link or passkey; MFA for team experts and admins | |
| Meetings | External scheduling links set by each expert | No meeting system built in |
| Observability | Error tracking, uptime checks, job-run dashboard | |
| Delivery | GitHub Actions; staging and production | Migrations gated in CI |

---

## 5. Trends module

### Data sources

AITraining.jobs open data, licensed **CC BY 4.0**: reuse is allowed when AITraining.jobs is credited and the data date is given.

| File | Contents |
|---|---|
| `https://aitraining.jobs/roles.json` | Totals (open roles, live platforms, new roles in the last 7 days); open roles and pay by kind of work; open roles by platform; new roles per week |
| `https://aitraining.jobs/pay.json` (also `pay.csv`) | Advertised hourly pay by kind of work |
| `https://aitraining.jobs/api/v1/jobs` (job search) | Open roles matching filters. On every collection run we read only the `total` of three searches per platform (`TRD-11`); the roles in the answers are never stored |
| Field reference | `https://aitraining.jobs/data` |

Example from 9 November 2026, to show the shape of the data:

| Measure | Value |
|---|---|
| Open roles / live platforms / new in last 7 days | 4,376 / 62 / 388 |
| Law, Medicine & Finance | 1,611 open roles, 40 platforms, median **$75/h** (typical $40–$150), 1,082 rate samples |
| Multilingual & Localization | 825 open roles, 19 platforms, median **$35/h** (typical $25–$65) |
| Largest platforms by open roles | Invisible 533, SuperAnnotate 379, micro1 378, Alignerr 316, Mercor 269 |

These files hold only the current day's figures. **Saving a copy every day builds our own history**, which is what makes trend charts possible.

### Requirements

| ID | Requirement |
|---|---|
| `TRD-01` | Every 6 hours at fixed UTC times (00:30, 06:30, 12:30 and 18:30), download `roles.json` and `pay.json`. Store the raw file and the parsed rows under the data's own date (`temporal_coverage`). Each date keeps one snapshot: a later run on that date replaces its rows with a newer file (by the file's `updated` time), and an unchanged or older file changes nothing. A newer file that `TRD-02` holds MUST NOT replace figures already published for its date. Keep the raw copy of every version. |
| `TRD-02` | Validate every file against the expected schema. If fields change, or total open roles moves more than 50% from the previous day, do not publish; alert an admin. |
| `TRD-03` | Never fill in missing days. A missing day appears as a gap in charts. |
| `TRD-04` | Every chart, page, shared image and export MUST show: "Data: AITraining.jobs open data (CC BY 4.0), [date]", with a link. |
| `TRD-05` | Publish charts and summary figures only. Do not publish a role-by-role history; AITraining.jobs sells that as a separate product. |
| `TRD-06` | Every chart states what is counted, the data date and the sample size (rate samples, number of platforms). |
| `TRD-07` | Pay is labelled "advertised hourly pay", never "earnings". Show median and typical range together. |
| `TRD-08` | Hide a pay figure when it rests on fewer than 10 rate samples. |
| `TRD-09` | Trend pages show the date and time of the figures, and a notice when the latest snapshot is more than 8 hours old (one missed run plus some slack). |
| `TRD-10` | Each chart has a stable URL, a data table for screen readers, and a server-generated share image. |
| `TRD-11` | On every collection run, after `roles.json`, count three figures for every platform listed in it, using the job search: open roles, roles first listed in the last 7 days, and roles whose advertised hourly pay reaches $100 at the top of its range. Keep only the counts, the settings used and a raw record of them. Store nothing when a search fails. Hold (do not publish) when the platform counts add up to more than 50% away from `roles.json`, or when a filter looks ignored (new or big-pay roles equal all open roles). Skip when the newest `roles.json` is more than 1 day old, because the search is live. A later run on the same date replaces the date's counts, but not within 5 hours of the last count, and counts that would be held MUST NOT replace counts already published. |
| `TRD-12` | While AITraining.jobs refuses the automatic download, the owner MAY upload `roles.json` and `pay.json`, saved from a browser, on `/admin/figures` (behind the admin password, checked again on upload). Both files are required, as files or as pasted text. A file the browser saved as a web page (.html, the data in a `<pre>` box) is accepted: the form takes the data out of it in the browser and sends only the data, at most 1.5 MB per file. Uploaded files go through exactly the `TRD-01` and `TRD-02` checks and storage, under their usual source addresses. Per-platform counts (`TRD-11`) cannot be uploaded; counts more than 1 day older than the newest published `roles.json` are not shown beside it. |

### Pages

| Page | Shows |
|---|---|
| **Home** (`/`) | Over a background video (no play or pause button; a still for browsers that ask to save data): "Are you working on any of these AI training platforms?" with AfterQuery, Outlier, Handshake and DataAnnotation, and an offer of full support when things go wrong there; then who ATRE is for, with real examples, and what we do, with buttons to Contact us and to the Experts page; "Are you facing these challenges?" as six separate cards, each with a photo; the platforms we help with (names and logos, no links) |
| **Kind of work** (one page each, for example "Law, Medicine & Finance") | Open roles over time, median and typical pay, number of platforms, a short team-written explanation of the work, links to matching team experts and jobs |
| **Pay** | Median and typical range for every kind of work, side by side |
| **Best platforms** (`/platforms`; menu: "Best platforms"; `/market` redirects here) | **Hero:** "The best AI training platforms right now" with today's top picks, the leader on each measure (most open roles; hiring fastest, most new roles in the last 7 days; most roles advertising $100+ an hour; best odds of $100+ an hour among platforms with at least 20 open roles), each with its icon where we have one; a box saying we give full support to anyone who has trouble creating an account, with the button to Contact us; links to the four sections. **Today at a glance:** open roles, platforms hiring, new roles in the last 7 days (each with the change since the previous file) and roles advertising $100+ an hour. **1. Platform ranking:** the animated leaderboard with three races (open roles, new roles, $100+ roles), the top 10 with ties at 10th, commentary written from the figures, and a link per race (`#race-new`). **2. Fields in demand:** the top 6 sectors by open roles. **3. Pay:** three highlights, each platform's share of roles advertising $100+ an hour (platforms with at least 20 open roles), and advertised hourly pay by sector. **4. Hiring trend:** new roles per week for the last 12 weeks. Every section has a "View more" button that opens its full table (all platforms, all sectors, the full pay table, the weekly figures). It ends with a "Struggling with AI training?" box linking to the Contact us page |
| **Experts** (`/experts`; menu: "Experts") | **Hero:** "Chat with an expert on your AI training platform", the three steps (find your platform, meet its expert, log in and chat), sign-up and log-in buttons (or "Your messages" when logged in), and a note that the profiles are demo. **One expert for each platform:** 50 platforms A to Z, one card each, with the platform's logo (a placeholder icon where we have none), the platform's name, "Platform expert", languages and a **Chat with the expert** button. Experts have no names on the site. Ends with how our experts help (Appendix A, shortened) (`EXP-13`) |
| **Chat** (`/chat/<expert>`) and **Messages** (`/messages`, `/messages/<id>`) | A member's one-to-one chat with one expert, and the list of their conversations with unread marks. Expert accounts see their profile's conversations on Messages and reply there. Messages can carry a file, and the box has emoji and stickers; a sound plays when a message arrives, with a Sound switch. Both need logging in (`CHT-01` to `CHT-07`, `CHT-10` to `CHT-12`) |
| **Sign up** (`/signup`) and **Log in** (`/login`) | Name, email and password; after logging in, back to the page you came from. The header shows "Log in", or "Messages" with the number of conversations with something new and "Log out" (`ACC-01` to `ACC-05`) |
| **Contact us** (`/contact`; menu: "Contact us") | The general contact page (`CON-01` to `CON-06`): a heading and intro, "Prefer to chat?" with the Telegram and Discord buttons, and the "Send us a message" form. It shows no market data. Old `/platforms#contact` links land here |

The **kind-of-work pages** are the main way experts arrive: a nurse searching "AI training jobs for nurses" should land on the right page, see real figures, and find a team expert from the same field.

---

## 6. Expert directory and contact

### Expert profiles

Profiles exist only for members of our own team.

| Field | Notes |
|---|---|
| Display name, optional photo | Each expert consents in writing to what is shown |
| Headline and professions | Linked to the kinds of work used on trend pages |
| Problems they can help with | Tags from the controlled list below |
| Skills, languages, time zone | |
| Availability and weekly capacity | Number of new requests per week they accept |
| Contact channels offered | Work email on our domain, a work Telegram account, or a scheduling link. **Never personal contacts.** |
| Outcome summary | Requests handled, share marked resolved |

Profiles MUST NOT name confidential projects, clients or customers. Some platforms forbid saying which project a person worked on.

### Problem tags (controlled list)

- **Getting accepted:** applications, profiles, résumés, onboarding steps that platforms publish
- **Assessment preparation:** general skills and practice material only, never real assessment questions
- **Skills:** coding, math, writing, domain knowledge, how AI evaluation works in general
- **Tools and setup:** environments, time tracking, common software
- **Work habits:** workload, quality, consistency, handling rejections
- **Payments and taxes:** general information only
- **Scams and safety:** spotting fake offers and protecting accounts
- **Career:** moving into better-paid kinds of work

### Contact flow

```mermaid
sequenceDiagram
  participant M as Member
  participant S as Site
  participant E as Team expert
  M->>S: Contact request with topic, short description, policy confirmed
  S->>E: New request by email and dashboard
  E->>S: Accept or decline within 48 h
  S->>M: Expert's work contact or scheduling link
  M->>E: Chat or meeting, off the site
  S->>M: Follow-up after 7 days, resolved and rating
  S->>E: Follow-up after 7 days, outcome
```

```mermaid
stateDiagram-v2
  [*] --> Sent
  Sent --> Accepted: expert accepts
  Sent --> Declined: expert declines
  Sent --> Expired: no answer in 48 h
  Declined --> [*]: other experts suggested
  Expired --> [*]: other experts suggested
  Accepted --> FollowUp: 7 days later
  FollowUp --> Resolved
  FollowUp --> NotResolved
  Resolved --> [*]
  NotResolved --> [*]
```

### Requirements

| ID | Requirement |
|---|---|
| `EXP-01` | Only signed-in members can send contact requests. Visitors see profiles without contact channels. |
| `EXP-02` | The request form asks for problem tags, a short description (up to 500 characters), preferred channel, and time zone. The member MUST tick: "I will not share task content, assessment questions or confidential project material, and I follow my platform's rules." |
| `EXP-03` | The site suggests experts ranked by matching problem tags and profession, then by past resolved outcomes on those tags, then by remaining weekly capacity. |
| `EXP-04` | An expert's contact channels are shown only to the member whose request that expert accepted, and only after acceptance. They never appear in public page HTML. |
| `EXP-05` | A request not answered within 48 hours expires, and the member is offered other experts. A declined request does the same. |
| `EXP-06` | Experts set a weekly capacity. When every matching expert is full, the member can join a waitlist and is notified when someone is free. |
| `EXP-07` | Seven days after acceptance, both sides get a follow-up: resolved or not, and a 1–5 rating from the member. |
| `EXP-08` | With the member's permission, a resolved case can become an anonymized guide in a public "Solved problems" library. This library also improves matching (`EXP-03`). An admin reviews every guide before publishing. |
| `EXP-09` | Limits per member: 3 open requests at a time and 5 new requests per week. Limits live in configuration. |
| `EXP-10` | Every profile and every follow-up email has a **Report** link. Reports reach an admin, who reviews them within 48 hours and can pause an expert's profile. |
| `EXP-11` | The site stores only the request, its status and the outcome. Conversations happen off the site and are not recorded by us. |
| `EXP-12` | Experts MUST NOT ask members for platform logins or account access, and MUST NOT take payments from members. |

### Experts page, accounts and chat (30 November 2026)

The owner asked for an Experts page with chat on the site instead of contact requests. See [ADR 0009](adr/0009-accounts-email-password.md) and [ADR 0010](adr/0010-expert-chat-demo-profiles.md). Until real experts join, the contact-request flow (`EXP-01` to `EXP-09`) is on hold, and `CHT-05` replaces `EXP-11`.

| ID | Requirement |
|---|---|
| `EXP-13` | `/experts` has a short hero and, on the same page, one expert for each AI training platform: 50 platforms (the home page's 12 and the next 38 by open roles in the AITraining.jobs data of 9 November 2026), A to Z, each card with the platform's own logo (a placeholder icon where we have none; owner's request, 1 December 2026) and a Chat button. An expert's address is the platform's (for example `outlier`). Experts have no names on the site (owner's request, 1 December 2026): each is "the <platform> expert". Until real experts join, they are fixed demo profiles from a seeded generator: no photos, ratings or results. The Experts page hero says they are demo profiles; the cards and chats no longer carry a "Demo" tag, a specialty or help topics (owner's request, 23 December 2026). |
| `ACC-01` | Anyone can sign up with a name, an email address and a password. Emails are unique, compared without capitals. A hidden field turns bots away. |
| `ACC-02` | Passwords have 10 to 128 characters and are stored only as salted scrypt hashes. |
| `ACC-03` | Sessions are stored in the database; the browser's cookie (HttpOnly, SameSite=Lax, Secure) holds only a random token, whose hash is stored. A session lasts 30 days from logging in; logging out ends it. |
| `ACC-04` | In any 15 minutes, at most 5 wrong passwords per account and 10 per network address; at most 5 new accounts per address per hour. A wrong email and a wrong password get the same answer. Addresses and emails are stored for this only as salted hashes. |
| `ACC-05` | Chat and Messages need logging in. A visitor who presses Chat is sent to log in (or sign up) and comes back to that chat afterwards. Only paths on this site are accepted as the way back. |
| `ACC-06` | On `/admin/accounts` the owner sees every account (expert accounts and user accounts on separate tabs, each with its count), sets a temporary password for someone who forgot theirs (signing them out everywhere), and links or unlinks an account and an expert profile. |
| `ACC-08` | On `/admin/accounts` the owner creates an expert's login: picks the expert, types an email, and types a password (at least 4 characters, by the owner's choice of 1 December 2026; members signing up need 10) or leaves it empty to have one made up and shown once. One login per expert; the email must not belong to an existing account. The expert logs in on `/login` and lands on their Messages page. |
| `ACC-07` | Not yet built: email verification, password-reset emails and deleting your own account. They need email delivery to any address (a verified domain with Resend) and the privacy policy (`SEC-05`). |
| `CHT-01` | Chat is one-to-one only, between a member and an expert profile, with at most one conversation per pair. There are no group chats, channels or rooms. |
| `CHT-02` | Messages have up to 2,000 characters and are stored on our server. An open chat checks for new messages every 4 seconds while someone is using it. In a background tab, or after 10 minutes untouched, it checks after 15 minutes, then 30, then once an hour, and at once when the person comes back ([ADR 0012](adr/0012-check-for-messages-only-while-in-use.md), since 23 December 2026). |
| `CHT-03` | Members start conversations with the Chat button. Expert accounts reply in their profile's conversations and cannot start new ones. |
| `CHT-04` | An account answers for an expert profile once the owner creates it as that expert's login (`ACC-08`) or links an existing account to the expert (`ACC-06`). It then sees all of that profile's conversations, earlier ones included. One account per profile. |
| `CHT-05` | Only a conversation's member, the account linked to its expert profile, and the owner on the admin Chats page (`CHT-09`, since 1 December 2026) can read or write it. |
| `CHT-06` | At most 20 messages per minute per account and 10 new conversations per member per day. |
| `CHT-07` | `/messages` lists your conversations, newest first, with the last message and an unread mark; the header shows how many have something new. Both stay current without reloading: they check every 5 seconds while someone is using the page (away, as in `CHT-02`: after 15 minutes, then 30, then hourly), and at once when a chat has read something, so new messages show and read ones clear straight away. |
| `CHT-09` | `/admin/chats` (owner's request, 1 December 2026; behind the admin password) lists every conversation with every expert, newest first, with totals (all conversations, waiting for a reply) and filters by expert and "waiting for a reply". Opening one shows all its messages; the owner can reply as that conversation's expert (the member sees it as the expert's reply), delete a message, or delete the whole conversation, each after a confirmation. The list and the open conversation update by themselves, with the same timing as `CHT-07`. Reading there marks nothing read for the member or the expert. |
| `CHT-10` | A message can carry one file of any kind, up to 4 MB, with or without text (owner's request, 2 December 2026, [ADR 0011](adr/0011-chat-files-in-database.md)). Files are kept in the database and open only for the conversation's two sides and the owner (`CHT-05`). A file shows as a picture only when its content is a PNG, JPEG, GIF or WebP; every other file is a download that browsers save rather than open. Photos and screenshots are shrunk in the browser before sending. Limits: 30 files per account per day and 300 MB in all. Files can be chosen with a button, pasted (screenshots) or dropped on the message box. |
| `CHT-11` | The message box has an Emoji button with 64 common emoji in four groups, each named for screen readers (owner's request, 2 December 2026), and a Stickers button with 24 big emoticons, each sent at once as a message of its own; the text being written stays in the box (3 December 2026). A sticker, or any message of only 1 to 3 emoji, shows large without a bubble. |
| `CHT-12` | A short sound plays when a message from the other side arrives: on every page for logged-in members and experts, and on the admin Chats pages for members' messages (owner's request, 2 December 2026). A Sound switch on the chat, Messages and admin Chats pages turns it off for that browser. With several tabs open, only one chimes. |
| `CHT-08` | Not yet built: reporting a conversation (`EXP-10`), blocking, deleting messages, email alerts for new messages, and virus scanning of chat files. |

### Safeguards

The team agreement (Appendix B) is our main protection: the experts are our team, so platforms will treat their actions as ours. The community rules (Appendix A) are shown on the request form and linked from every profile.

### General contact (before sign-in)

Until expert matching launches, the Contact us page (`/contact`) is there for anyone who is struggling with AI training. It reaches our team in general, not a chosen expert, so it needs no sign-in. See [ADR 0005](adr/0005-public-contact-form.md).

| ID | Requirement |
|---|---|
| `CON-01` | The Contact us page (`/contact`) has an email form, plus Telegram and Discord links, that anyone can use without signing in. The menu's "Contact us", the home page and the end of the Platform guide link to it. It offers general help (choosing platforms, getting accepted, finding work, pay, using your field). It does not replace expert contact requests, which still need sign-in (`EXP-01`). |
| `CON-02` | The form asks for an email address, a message (20 to 1,000 characters) and, optionally, a name. The server checks every field again. Until 15 November 2026 it also asked for a topic from a fixed list and the same confirmation as `EXP-02`; the owner removed both (#7), and messages stored before then keep theirs. |
| `CON-03` | Messages are stored on the server and never shown on any public page. Each stored message is then emailed to the team's address (`CONTACT_NOTIFY_TO`) through Resend, as plain text with the visitor's address as Reply-To; the visitor's answer never waits for the email, and a failed email is logged and loses nothing. The team can also read messages with `npm run contact:list`. Both neutralise control characters and direction marks in visitor text. |
| `CON-04` | At most 3 messages per network address per hour, and a hidden field turns bots away (`SEC-04`). The address is the one the hosting proxy recorded (a setting that must match the host), never one the visitor sends, and it is stored only as a hash mixed with a server secret. In production the server refuses to start without that secret (at least 32 characters). The count and the insert happen under a lock, so simultaneous messages cannot exceed the limit. |
| `CON-05` | The Telegram and Discord buttons appear only once they are set in configuration. They are team or community channels, never anyone's personal account (`SEC-03`). **Exception (14 November 2026, #3):** until the team has its own Telegram channel, the owner approved a personal account: Telegram `@yetotensei` (until 30 November 2026, `@happyman01110`). It is swapped for a team channel in `src/config.ts` when one exists. Since 24 December 2026 the Discord button, "Join our Discord server", opens an invite to the platform's own server, "AI - Solvers" (until then, the personal account `sina2949`, shown with a copy button). |
| `CON-06` | By the owner's decision (15 November 2026, #7), the section no longer states the community rules. Until then it said that we never ask for platform logins or passwords and never do assessments or tasks for anyone, and asked people not to send task content. `EXP-12` and Appendix A are unchanged. |

---

## 7. Jobs module (optional, free)

This module carries over from v2.1 unchanged in substance. It is phase 3 and can be left out of the first release.

**AITraining.jobs terms (confirmed 9 November 2026):** paying users may see the roles (this also covers a free service); every listing links through AITraining.jobs, and their `/go/` redirect may be used; polling frequency is our choice. Still pending: a `/go/` field in the feed and how clicks are credited to us.

| ID | Requirement |
|---|---|
| `JOB-01` | Read the RSS feed (newest 100 roles) every 30 minutes and the full XML feed (all pages, 5 seconds apart) every 3 hours, with a User-Agent naming the service and a contact address. |
| `JOB-02` | A full read is complete only when every page returned and parsed, and the count matches `totaljobs` within 0.5%. A role closes only after it is missing from 2 complete reads in a row. RSS never closes roles. |
| `JOB-03` | Store `listing_url` and, once provided, `apply_url` (the `/go/` link). Apply uses `apply_url`, else `listing_url`. Never link to a platform URL taken from a description. |
| `JOB-04` | Show pay exactly as the feed states it. Sanitize description HTML. |
| `JOB-05` | Eligibility is eligible, not eligible or unknown, with reasons. Country checks use the feed's country lists. |
| `JOB-06` | Alerts by email and optional Telegram, with timezone, quiet hours, unsubscribe and a unique key per notification so nothing is sent twice. |
| `JOB-07` | Application tracker with user-entered stages, reminders and notes, plus a warning not to paste confidential assessment content. |

---

## 8. Data model

| Entity | Key fields |
|---|---|
| `users` | id, email (lowercased, unique), name, password_hash (scrypt), role (member, expert), expert_slug (the linked demo expert profile, unique), created_at, last_login_at (`ACC-01`, `CHT-04`) |
| `user_sessions` | id, token_hash (SHA-256 of the cookie's token), user_id, created_at, expires_at (`ACC-03`) |
| `auth_attempts` | id, kind (login, signup), address_hash, email_hash, succeeded, attempted_at (`ACC-04`) |
| `conversations` | id, member_id, expert_slug, created_at, last_message_at, last_sender, member_read_at, expert_read_at; one per member and expert (`CHT-01`, `CHT-07`) |
| `chat_messages` | id, conversation_id, sender (member, expert), sender_user_id, body, created_at (`CHT-02`) |
| `chat_attachments` | id, message_id (one file per message), sender_user_id, name, kind (image, file), content_type, size, data, created_at (`CHT-10`, [ADR 0011](adr/0011-chat-files-in-database.md)) |
| `member_profiles` | user_id, professions[], kinds_of_work[], languages[], country |
| `consents` | user_id, kind, version, granted_at, revoked_at |
| `experts` | user_id, display_name, headline, photo_file_id, professions[], kinds_of_work[], languages[], timezone, weekly_capacity, status (active, paused), profile_consent_at |
| `expert_tags` | expert_id, tag |
| `expert_channels` | expert_id, kind (work_email, telegram, scheduling_link), value |
| `contact_requests` | id, member_id, expert_id, tags[], description, preferred_channel, member_timezone, policy_confirmed_at, status (sent, accepted, declined, expired), created_at, answered_at |
| `request_outcomes` | request_id, resolved, rating, expert_note, recorded_at |
| `waitlist` | member_id, tags[], created_at, notified_at |
| `guides` | id, source_request_id, title, body, tags[], status (draft, published), published_at, reviewed_by |
| `reports` | id, reporter_id, target_type, target_id, reason, status, decided_by, decided_at |
| `trend_snapshots` | id, data_date, file_kind, raw_file_id, sha256, fetched_at, published |
| `trend_totals` | data_date, open_roles, platforms_live, new_last_7d |
| `trend_work_types` | data_date, slug, label, open_count, median, typical_low, typical_high, rate_samples, platforms |
| `trend_platforms` | data_date, slug, name, open_count |
| `trend_weekly` | iso_week, new_roles, as_of_date |
| `contact_messages` | id, created_at, name, email, topic (empty since #7), message, policy_confirmed_at (empty since #7), address_hash, status (new, answered) |
| `site_visits` | id, visited_at, path, ip, country, region, city, user_agent, referrer (`VIS-01`) |
| `trend_raw_files` | key, body, stored_at: raw copies on hosting without a lasting disk (ADR 0007) |
| `sources`, `source_syncs`, `jobs`, `job_versions`, `saved_jobs`, `applications`, `notifications` | Jobs module only; as in v2.1 §13 |
| `audit_events` | actor_id, action, resource, at (append-only) |

---

## 9. API

All endpoints return JSON with `application/problem+json` errors and are rate-limited.

| Group | Endpoints | Who |
|---|---|---|
| Trends | `GET /api/trends/overview` · `GET /api/trends/work-types` · `GET /api/trends/work-types/{slug}` · `GET /api/trends/pay` · `GET /api/trends/platforms` | Public |
| Auth | `POST /api/auth/magic-link` · `POST /api/auth/verify` · `POST /api/auth/logout` | Everyone |
| Me | `GET/PATCH /api/me` · `GET /api/me/export` · `POST /api/me/delete` | Member |
| Experts | `GET /api/experts` (filter by tag, profession, language) · `GET /api/experts/{id}` | Public; no contact channels |
| Requests | `POST /api/requests` · `GET /api/requests` · `GET /api/requests/{id}` (channels shown when accepted) · `POST /api/requests/{id}/outcome` | Member |
| Waitlist | `POST /api/waitlist` · `DELETE /api/waitlist` | Member |
| Guides | `GET /api/guides` · `GET /api/guides/{id}` | Public |
| Reports | `POST /api/reports` | Member |
| Expert console | `GET /api/expert/requests` · `POST /api/expert/requests/{id}/accept` · `POST /api/expert/requests/{id}/decline` · `POST /api/expert/requests/{id}/outcome` · `PATCH /api/expert/profile` | Expert, MFA |
| Admin | `GET /api/admin/data-health` · `POST /api/admin/trends/{date}/publish` · `GET/POST /api/admin/reports` · `POST /api/admin/experts/{id}/pause` · `POST /api/admin/guides/{id}/publish` · `GET /api/admin/audit` | Admin, MFA |
| Jobs (optional) | As in v2.1 §14 | Public and member |

---

## 10. Security and privacy

| ID | Requirement |
|---|---|
| `SEC-01` | MFA for team experts and admins. Members sign in with a magic link or passkey. **Owner's decision (30 November 2026):** members sign in with an email address and a password for now (`ACC-01` to `ACC-04`, ADR 0009); expert accounts too, without MFA yet. |
| `SEC-02` | Object-level authorization on every resource. A member sees only their own requests; an expert sees only requests sent to them. |
| `SEC-03` | Contact channels are stored server-side and released only under `EXP-04`. Experts use work channels on our domain or work accounts, never personal ones. (The public contact section has a temporary exception; see `CON-05`.) |
| `SEC-04` | Rate limits per IP and per account. Bot protection on sign-up and on contact requests. |
| `SEC-05` | Data minimization; consent records for members and experts; data export and deletion within 30 days; a privacy policy and terms of use. |
| `SEC-06` | A strict Content Security Policy, CSRF protection, sanitized user and source text, and file-type and size limits on photos. |
| `SEC-07` | An append-only audit log for admin actions and access to contact channels. |
| `SEC-08` | Dependency and secret scanning in CI; checks against OWASP ASVS Level 2 before launch. |

### Visitor log

The owner decided on 19 November 2026 to log each visit with the visitor's IP address and to keep the records without a time limit. This goes further than `SEC-05` (data minimization) and needs the privacy policy (§13) to describe it. See [ADR 0008](adr/0008-visitor-log.md).

| ID | Requirement |
|---|---|
| `VIS-01` | Each page view is recorded: the time (UTC), the page's path, the visitor's IP address as the hosting proxy recorded it, its approximate location from the host (country, region, city), the browser (user agent), and the other site the visit came from on its first page. The page reports the view with a small script, so visitors without JavaScript, including most crawlers, are not recorded. Admin pages are not recorded. |
| `VIS-02` | The records are kept without a time limit. The footer said that visits are logged until the owner removed the footer on 19 November 2026; the site no longer tells visitors, so the privacy policy (§13) must say it before launch. |
| `VIS-03` | Only the owner sees the records, on `/admin/visits`: totals, the top pages and countries of the last 7 days, every visit newest first, and a CSV download of all visits. Times show in Japan time (JST), without a label on the page since 23 December 2026 (owner's request); the database keeps UTC, and the CSV has both. The owner can select visits (one by one, a range with Shift-click, the whole page, or every visit in the log) and delete them after a confirmation; each deletion is written to the server log until the audit log exists (`SEC-07`). The admin pages ask for a user name and password (`ADMIN_USER`, `ADMIN_PASSWORD`) and answer "not found" while no password of at least 12 characters is set. |
| `VIS-04` | Only the site's own pages can report a view (browsers that say a request comes from another site are refused), and at most 30 views per IP address per minute are recorded. |

---

## 11. Operations

| Task | Schedule |
|---|---|
| Trend data download and validation | Daily, fixed UTC time |
| Trend page rebuild and share images | After each successful download |
| Request expiry and "suggest other experts" | Hourly |
| 7-day follow-ups | Daily |
| Waitlist notifications | Hourly |
| Jobs RSS / full feed (if enabled) | Every 30 min / every 3 h |
| Backups | Continuous plus nightly; restore drill monthly |

**Alerts to the team:**
- a failed or rejected trend download
- a trend page older than 8 hours
- requests nearing 48 hours unanswered
- a new report
- the error rate

---

## 12. Delivery phases

Sizes are rough, for one or two developers.

| Phase | Deliverables | Exit criteria | Rough size |
|---|---|---|---|
| **0 · Discovery** | Product name and domain; trend pages mentioned to AITraining.jobs; team agreement signed; expert profile consents; wireframes; decision records | Every decision in §13 resolved or given an owner and date | 1 week |
| **1 · Trends (public launch)** | Collection every 6 hours, validation, overview, kind-of-work, pay and platform pages, credit lines, share images | AT-01 to AT-05 pass; pages indexed | 2–3 weeks |
| **2 · Experts** | Sign-in, expert profiles, matching, contact requests, follow-ups, waitlist, guides, reports, expert and admin consoles | AT-06 to AT-11 and AT-14 pass; 5 team experts live | 3–4 weeks |
| **3 · Jobs (optional)** | Feed adapter, explorer, eligibility, alerts, tracker | AT-12, AT-13 pass | 3 weeks |
| **4 · Growth and funding** | Partner reporting, referral agreements, sponsorship slots | First funding agreement signed | Ongoing |

---

## 13. Open decisions

| Decision | Status | Owner | Notes |
|---|---|---|---|
| AITraining.jobs: showing roles; linking through them; polling | Resolved | Product owner | Confirmed 9 Nov 2026 |
| AITraining.jobs: `/go/` field in feed and click credit | Pending | Product owner | Only needed for the jobs module |
| Tell AITraining.jobs about the trend pages | Pending | Product owner | The licence already allows it; telling them keeps the partnership healthy |
| Hosting | Resolved | Business owner | Vercel free plan with Neon Postgres (free plan), decided 19 Nov 2026 ([ADR 0007](adr/0007-host-on-vercel.md)). Vercel's free plan is for non-commercial use: move to Pro once the site earns money |
| Product name | Resolved | Business owner | AI Training Resolution Expert (ATRE), decided 19 Nov 2026; "ATRE" is the logo and favicon |
| Domain | Resolved | Business owner | www.ai-solver.support, set up on Vercel on 19 Nov 2026 (`ai-solver.support` redirects to it). Still to do: verify it with Resend so contact emails come from our own address |
| Funding model | Pending | Business owner | See §3 |
| Contact channels and scheduling tool | Pending | Operations | Work email, work Telegram, scheduling links; a team Telegram channel for the contact section, which uses a personal account until then; Discord has used the platform's own server since 24 December 2026 (`CON-05`) |
| Email delivery for contact messages | Resolved for now | Operations | Resend, to the owner's Gmail address, decided 19 Nov 2026 (`CON-03`). Until the product domain is verified with Resend, emails come from onboarding@resend.dev and can only go to the address the Resend account was opened with |
| How expert names appear (full name or first name) | Pending | Operations | Needs each expert's written consent |
| Jobs module in the first release | Pending | Product owner | Recommended: after experts (phase 3) |
| Privacy policy, terms of use, disclaimers | Pending | Legal | Include "no guarantee of work" and "experts give general guidance". Since 30 November 2026 it must also cover accounts (name, email, password hash) and stored chat messages, including how long they are kept and, since 1 December 2026, that the owner can read, answer and delete them (`CHT-09`) |
| Real experts to replace the demo profiles | Pending | Operations | `EXP-13`: who they are, how their names appear, and which profile addresses they take over (ADR 0010) |

---

## 14. Acceptance tests

| ID | Test |
|---|---|
| AT-01 | Running the trend download twice with unchanged files keeps one snapshot per date. A newer file for the same date replaces that date's figures, still as one snapshot. |
| AT-02 | A schema change or a jump of more than 50% in total open roles blocks publishing and alerts an admin. |
| AT-03 | Every chart, page and share image shows the AITraining.jobs credit line with the data date. |
| AT-04 | A missing day appears as a gap; nothing is filled in. |
| AT-05 | Pay figures with fewer than 10 rate samples are hidden; shown pay is labelled "advertised". |
| AT-06 | Expert contact channels are visible only to the member whose request was accepted, and never in public HTML. |
| AT-07 | A contact request cannot be sent without the policy confirmation. |
| AT-08 | A request unanswered for 48 hours expires and the member is offered other experts. |
| AT-09 | A member over the request limits is stopped with a clear message. |
| AT-10 | A report reaches an admin, and an admin can pause the expert's profile. |
| AT-11 | A member cannot see another member's requests; an expert cannot see requests sent to other experts. |
| AT-12 | (Jobs) Apply uses `apply_url` when present, else `listing_url`; never a description link. |
| AT-13 | (Jobs) An incomplete feed read never closes a role. |
| AT-14 | Deleting an account removes the member's personal data from requests within 30 days. |
| AT-15 | A contact-form message with a wrong email address or with a too-short message is refused with a clear message, and what was typed is kept. |
| AT-16 | A fourth contact-form message from the same address within an hour is refused; a filled hidden field stores nothing. |
| AT-17 | Opening a page records one visit with its time, page and IP address; moving to another page through the menu records another. `/admin/visits` asks for the admin password and then lists both. |
| AT-18 | A visitor who presses Chat on an expert's card is sent to log in, can sign up from there, and lands back in that chat. |
| AT-19 | A member's message reaches the account linked to that expert profile, whose reply appears in the member's open chat within a few seconds. Another member or expert account cannot open or write in the conversation. |
| AT-20 | An expert account cannot start a conversation; there is no way to create a group chat or channel. |
| AT-21 | A sixth wrong password for one account within 15 minutes is refused even when correct, and works again after the wait. |

---

## 15. Instructions for AI development agents

- Treat this document as the baseline. Cite requirement IDs in commits, tests and pull requests.
- Before full implementation, produce decision records, the API contract, database migrations, wireframes and a test plan.
- Use recorded copies of `roles.json`, `pay.json` and the feed as test fixtures. Do not call live endpoints in tests.
- Read limits, schedules and thresholds from configuration, never from constants.
- Never scrape logged-in pages, store third-party credentials, or submit applications automatically.
- Build authorization, audit logging and the credit line from the first commit.
- Deliver in reviewable increments with tests, CI, deployment notes and a change log.

---

## Appendix A: Community rules (draft text for the site)

> **How our experts help**
>
> Our experts are members of our team who have done AI training work themselves. They share their experience: how to get accepted, which skills matter, how to work well and avoid scams.
>
> **What they will not do**
>
> They will not help with the content of a specific task, give assessment answers, discuss confidential project guidelines, or review your work before you submit it. They will never ask for your platform login or for money.
>
> **What we ask of you**
>
> Do not share task content, assessment questions or anything your platform treats as confidential. Follow the rules of every platform you work on. If anything feels wrong, use the Report link.

## Appendix B: Team expert agreement (key clauses)

1. **Confidentiality first.** I will not share or ask for task content, assessment questions or answers, or project guidelines covered by any platform's confidentiality agreement.
2. **No account access.** I will never ask for or use a member's platform login, and I will never act on a member's account.
3. **No payments.** I will not take money from members for help given through this service.
4. **Work channels only.** I will contact members only through the work channels the service provides.
5. **Accurate profile.** My profile lists my real skills and experience and names no confidential projects or clients.
6. **Reports.** I will tell an admin about any request that asks for prohibited help, and I accept that my profile can be paused while a report is reviewed.

---

*Market figures from AITraining.jobs open data (CC BY 4.0), read 9 November 2026. This document is not legal advice; have the privacy policy, terms and team agreement reviewed by a lawyer.*
