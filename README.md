# ATRE: AI Training Resolution Expert

Live at **https://www.ai-solver.support**.

A free service for people who are stuck on AI training work: rejected tasks, failed assessments, prompts that are too easy. It has two parts:

- **Trends:** charts and figures showing the AI training job market (open roles, growth and advertised pay by kind of work), built from AITraining.jobs open data. They help experts see where their skills are in demand.
- **Experts:** a directory of our own team members who have done AI training work. Members send a contact request, and the conversation continues by chat or meeting.

The product baseline is [docs/system-design-v3.md](docs/system-design-v3.md). Architecture decisions are in [docs/adr](docs/adr).

**Status:** Phase 1 (Trends) is in development. The home page, collection every 6 hours, the Best platforms page (top picks, platform race, sectors, pay and hiring trend), the Contact us page, accounts, and the Experts page with one-to-one chat (demo experts for now) work; separate chart pages and share images are next.

## Stack

| Area | Choice |
|---|---|
| App | Next.js 16 (App Router) + TypeScript |
| Styling | Tailwind CSS 4 |
| Database | PostgreSQL via Drizzle ORM; PGlite for local development and tests |
| Hosting | Vercel (free plan) with Neon Postgres; see [Deploying to Vercel](#deploying-to-vercel) |
| Tests | Vitest, with recorded fixtures |
| CI | GitHub Actions: lint, type check, tests, build |

## Getting started

Requires Node.js 26 (see [.nvmrc](.nvmrc)).

```bash
npm ci
npm run db:migrate       # create the local database in .data/pglite
npm run dev              # http://localhost:3000; collects the figures by itself (see below)
```

The home page is for people who are stuck on AI training work: a headline over a background video, then who it is for and what we do (with buttons to Contact us and to the Experts page), common challenges as separate cards with a photo each, and the platforms we help with. The heroes of the home page, `/platforms` and `/experts` each have a background video (`src/app/_components/hero-video.tsx`). Words and the paths of photos and videos are in `src/content/landing.ts`; the files are in `public/images` and `public/videos`, with their sources in [docs/image-credits.md](docs/image-credits.md). The look (the charcoal, orange and navy colours, the DM Sans typeface, the pill buttons, the orange labels from `src/app/_components/eyebrow.tsx`) is set in `src/app/globals.css`, `src/app/_components/typography.ts` and `src/app/_components/buttons.ts`. Every page ends with the same footer (`src/app/_components/site-footer.tsx`). The heroes of the home page and `/platforms` share the same call-to-action button (`src/app/_components/hero-cta.tsx`); Contact us has none. `/platforms` is the Best platforms page, from the newest published figures: today's top picks and an offer of help with creating an account, then the platform race, fields in demand, pay and the hiring trend, each with a "View more" button for its full table. `/market`, the old job market page, redirects there. `/contact` is the Contact us page with the contact form (`CON-01`). The figures update themselves: the app server collects them at 00:30, 06:30, 12:30 and 18:30 UTC, and about 30 seconds after it starts if it missed one (`TRD-01`, [ADR 0006](docs/adr/0006-collect-every-6-hours.md)). A run takes 2 to 3 minutes, most of it spent on gently paced per-platform searches (`TRD-11`). A later run on the same day replaces that day's figures with the newer file, so the history keeps one point per day. To collect with a cron job instead, set `TRENDS_SCHEDULE=off` and run `npm run trends:collect`, or call `/api/trends/collect` (see [Deploying to Vercel](#deploying-to-vercel)). With several servers, keep the schedule on in one.

In production, set `CONTACT_HASH_SECRET` to a random value of at least 32 characters; the server will not start without it (`CON-04`, see `.env.example`).

The local database (PGlite) can only be open in one program at a time, so stop `npm run dev` before running `db:migrate`, `trends:collect` or `contact:list`. While `npm run dev` runs, it does the collecting itself. Production uses PostgreSQL (`DATABASE_URL`), which has no such limit.

## Deploying to Vercel

The site runs on Vercel's free plan with a Neon Postgres database ([ADR 0007](docs/adr/0007-host-on-vercel.md)). `vercel.json` already holds the rest:

- **Build:** each build runs `npm run db:migrate` first. Only production builds migrate.
- **Schedule:** `collect-trends` calls `/api/trends/collect` at 00:30, 06:30, 12:30 and 18:30 UTC. On the free plan, a run may start up to 15 minutes late.

One-time set-up:

1. On [vercel.com](https://vercel.com), sign in with GitHub, choose **Add New → Project** and import this repository.
2. Under **Environment Variables**, add these for Production and Preview. Generate each value with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
   - `CONTACT_HASH_SECRET`: at least 32 characters (`CON-04`).
   - `CRON_SECRET`: at least 16 characters.
   - `RESEND_API_KEY`: from [resend.com](https://resend.com) → **API Keys**. Open the Resend account with the address that should receive contact messages.
   - `CONTACT_NOTIFY_TO`: that address. Each contact message is emailed there (`CON-03`).
   - `ADMIN_PASSWORD`: at least 12 characters. It opens the visitor log at `/admin/visits`, with the user name `admin` (`VIS-03`).
3. Deploy. The first build stops with "DATABASE_URL is not set"; that is expected.
4. In the project, open **Storage → Create Database → Neon**, choose the free plan and connect it to the project. This sets `DATABASE_URL` and `DATABASE_URL_UNPOOLED`.
5. Open **Deployments**, then **Redeploy** the latest one. Its build creates the tables.

The pages say "The first update has not run yet" until the schedule's first run. To collect straight away, run `collect-trends` by hand from the project's **Schedules** page, or call the address yourself:

```bash
curl -X POST -H "Authorization: Bearer $CRON_SECRET" https://www.ai-solver.support/api/trends/collect
```

On Vercel:

- **Deployments:** every push to `main` deploys the site. Other branches get preview deployments, which don't migrate the database and don't collect.
- **Collection:** the schedule inside the app server stays off; `TRENDS_SCHEDULE=on` turns it back on.
- **Raw copies** of downloaded files go into the `trend_raw_files` table instead of a folder.
- **Visitor log:** Vercel adds each visitor's approximate location (country, region, city); in local development it shows as "Unknown".

## Visitor log

Every page view is recorded with its time, page, IP address, approximate location and browser, and kept without a time limit (`VIS-01` to `VIS-04`, [ADR 0008](docs/adr/0008-visitor-log.md)). Open `/admin/visits` to see it; times show in Japan time (JST). The browser asks for the user name `admin` (or `ADMIN_USER`) and `ADMIN_PASSWORD`. While no password of at least 12 characters is set, the admin pages answer "not found". **Download all as CSV** on that page gives every visit as a spreadsheet. To delete visits, tick them (Shift-click for a range, the header box for the whole page, then "Select all" for every visit) and press **Delete**; it asks for confirmation first.

## Accounts, experts and chat

People sign up at `/signup` and log in at `/login` with an email address and a password (`ACC-01` to `ACC-07`, [ADR 0009](docs/adr/0009-accounts-email-password.md)). `/experts` shows one demo expert for each of 50 AI training platforms on one page, A to Z, with the platform's logo (a placeholder icon for the 4 we have none for); a card's **Chat** button opens `/chat/<expert>` after logging in, and `/messages` lists your conversations (`EXP-13`, `CHT-01` to `CHT-08`, [ADR 0010](docs/adr/0010-expert-chat-demo-profiles.md)). Chat is one-to-one only; there are no group chats or channels. The demo profiles come from `src/experts/demo.ts`; limits are in `accountConfig` and `chatConfig` in `src/config.ts`.

Messages can carry a file of any kind, up to 4 MB: choose it with the **+** button beside the message box, paste a screenshot, or drop a file on the message box (`CHT-10`). Files are kept in the database and open only for the conversation's two sides and the admin; pictures show in the chat, and other files download ([ADR 0011](docs/adr/0011-chat-files-in-database.md)). The **Emoji** button (the smiley in the message box) adds common emoji, and the **Stickers** button beside it sends a big emoticon as a message of its own; a message of only 1 to 3 emoji shows large (`CHT-11`). A short sound plays when a message arrives, on any page while logged in and on the admin Chats pages; the **Sound** switch turns it off for that browser (`CHT-12`).

Pages that update themselves (the header's unread count, Messages, an open chat, the admin Chats pages) check every few seconds only while someone is using them. In a background tab, or after 10 minutes untouched, they check after 15 minutes, then 30, then once an hour, and at once when the person comes back, so the free database can sleep ([ADR 0012](docs/adr/0012-check-for-messages-only-while-in-use.md)). The waits are in `chatConfig.away` in `src/config.ts`; new self-updating pages should use `usePolling` from `src/app/_components/live-updates.ts`.

Each admin page has its own tab icon, so the tabs are easy to tell apart: the Visitor log is blue with bars, Chats orange with a speech bubble, Accounts purple with a person (`src/app/admin/*/icon.svg`).

`/admin/accounts` has two tabs, **Expert accounts** and **User accounts**. To give an expert a login: on the Expert accounts tab of `/admin/accounts` (same password as the visitor log), under **Create an expert login**, pick the expert, type their email, and type a password or leave it empty to have one made up (shown once). They log in at `/login` with that email and password, land on their Messages page, and reply there. Experts have no names on the site; each is "the <platform> expert". An existing account can also be linked to an expert with **Link** next to it. The same page sets a temporary password for anyone who forgets theirs, until reset emails exist. `/admin/chats` (same password) shows every conversation with every expert: filter by expert or "waiting for a reply", open one to read it, reply as that expert, or delete a message or the whole conversation (`CHT-09`).

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | Generate route types, then run the TypeScript compiler |
| `npm test` | Run the test suite once |
| `npm run test:watch` | Run tests in watch mode |
| `npm run db:migrate` | Apply database migrations (on Vercel, before each production build) |
| `npm run trends:collect` | One collection run by hand or from cron: download, check and store the latest trend figures, then count each platform's new and big-pay roles (`TRD-01`, `TRD-02`, `TRD-11`) |
| `npm run contact:list` | Print the newest contact-form messages (`CON-03`), which are also emailed when `RESEND_API_KEY` and `CONTACT_NOTIFY_TO` are set; with the local database, stop `npm run dev` first |

Before opening a pull request, run `npm run lint && npm run typecheck && npm test && npm run build`.

## Working on this repository

- Read [AGENTS.md](AGENTS.md) first; it applies to people and AI coding agents alike.
- Cite requirement IDs from the design (for example `TRD-04`) in commits, tests and pull requests.
- Work on a branch and open a pull request; `main` stays deployable.

## Data credit

Market data: [AITraining.jobs open data](https://aitraining.jobs/data), licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Every page, chart and export that shows this data credits AITraining.jobs and states the data date (`TRD-04`).
