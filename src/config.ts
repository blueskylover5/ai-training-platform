/**
 * Central configuration. Limits, thresholds and schedules live here, never inline in code (AGENTS.md).
 */

export const siteConfig = {
  /** The product name, decided by the owner on 19 November 2026 (§13). "ATRE" is also the logo. */
  name: "AI Training Resolution Expert",
  shortName: "ATRE",
  /** The site's own domain, set up on Vercel on 19 November 2026; ai-solver.support redirects here. */
  url: "https://www.ai-solver.support",
  description:
    "Stuck on an AI training project? ATRE helps you get past rejected tasks, failed assessments and hard prompts, and back to earning. Plus live figures on AI training work.",
} as const;

export const trendsConfig = {
  sources: {
    roles: "https://aitraining.jobs/roles.json",
    pay: "https://aitraining.jobs/pay.json",
  },
  /** Identifies us to the data source, with our site's address so they can see who is reading. */
  userAgent: process.env.TRENDS_USER_AGENT ?? "ai-training-platform-trends/0.1 (+https://www.ai-solver.support)",
  fetchTimeoutMs: 30_000,
  fetchAttempts: 3,
  retryDelayMs: 30_000,
  /** TRD-02: hold publishing when total open roles moves more than this share from the previous snapshot. */
  maxTotalChangeRatio: 0.5,
  /** TRD-08: hide pay figures that rest on fewer rate samples than this. */
  minPaySamples: 10,
  /**
   * TRD-01 (ADR 0006): when the collection runs. AITraining.jobs rebuilds its files a few minutes
   * past every hour, so we read them every `everyHours` hours, `minuteUtc` minutes past the hour,
   * counting from midnight UTC: with 6 and 30, at 00:30, 06:30, 12:30 and 18:30 UTC.
   */
  schedule: {
    everyHours: 6,
    minuteUtc: 30,
    /**
     * The app server runs the schedule itself, except on Vercel, where nothing runs between requests
     * and a Vercel Schedule calls `endpoint.path` instead (ADR 0007). TRENDS_SCHEDULE=on or off
     * overrides: off when something else runs the collection (a cron job), or on all but one server
     * when several run.
     */
    inApp: process.env.TRENDS_SCHEDULE ? process.env.TRENDS_SCHEDULE !== "off" : !process.env.VERCEL,
    /** After a start that missed a run, wait this long before catching up, so the server settles first. */
    catchUpDelayMs: 30_000,
  },
  /**
   * ADR 0007: the address a timer calls to run one collection (POST or GET), with the header
   * "Authorization: Bearer <CRON_SECRET>". On Vercel, the schedule in vercel.json calls it at the
   * times above. Without a secret of at least `secretMinChars` characters the address is switched off.
   */
  endpoint: {
    path: "/api/trends/collect",
    secretMinChars: 16,
  },
  /**
   * TRD-12: the owner can upload roles.json and pay.json, saved from a browser, on /admin/figures,
   * while the automatic download is refused. The form takes the data out of a saved page in the
   * browser and sends only that, as text.
   */
  upload: {
    /** The most data text accepted for each file. */
    maxBytesPerFile: 1536 * 1024,
    /** The largest saved file the form will open in the browser; a saved page holds more than the data. */
    maxSavedFileBytes: 50 * 1024 * 1024,
    /**
     * Server Actions accept 1 MB by default; this fits both files at `maxBytesPerFile` plus the form's
     * own bytes, and stays under the 4.5 MB a Vercel function accepts.
     */
    serverActionBodyLimit: "4mb",
  },
  /** TRD-09: show an out-of-date notice when the newest snapshot is older than this: one missed run plus some slack. */
  staleAfterHours: 8,
  /**
   * The Best platforms page (/platforms), which replaced the Job market and Platform guide pages on
   * 23 November 2026. Each section shows a short summary; "View more" opens the full table.
   */
  bestPlatforms: {
    /** How many recent weeks the hiring trend chart shows. */
    weeks: 12,
    /** How many sector cards show before "View all"; the table lists every sector. */
    sectorsShown: 6,
  },
  /**
   * TRD-11: per-platform counts read from the AITraining.jobs job search on every collection run,
   * right after roles.json. Only the `total` of each search is kept; individual roles are never stored.
   */
  platformStats: {
    searchUrl: "https://aitraining.jobs/api/v1/jobs",
    /** "New" means first listed in this many UTC days, ending on the data date (as roles.json counts it). */
    newWindowDays: 7,
    /** "Big pay" means the top of the advertised hourly range reaches this many US dollars. */
    bigPayMinHourlyUsd: 100,
    /** Pause between searches, to stay gentle on the source (3 searches per platform). */
    requestDelayMs: 500,
    /** Live search counts only match a roles file this many days old or newer (UTC). */
    maxLagDays: 1,
    /**
     * Counts younger than this are not redone, so restarts and manual runs between scheduled runs
     * don't repeat the searches. Below `schedule.everyHours`, so every scheduled run counts afresh.
     */
    minHoursBetweenCounts: 5,
  },
  /** The platform race, in the ranking section of the Best platforms page. */
  race: {
    /** How many platforms run in each race; the data table lists them all. */
    size: 10,
    /** A platform needs this many open roles before its big-pay share is quoted. */
    minOpenRolesForShare: 20,
  },
  /** Best platforms page, pay section: how many platforms the "best odds of $100+" chart shows. */
  bigPayOddsTop: 10,
  /** TRD-04: credit shown with every chart, page, share image and export. */
  credit: {
    name: "AITraining.jobs open data",
    url: "https://aitraining.jobs/data",
    license: "CC BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
  },
} as const;

/**
 * The Contact us page, /contact (CON-01 to CON-06, ADR 0005).
 * Messages are stored on the server, emailed to the team, and never shown on any public page.
 */
export const contactConfig = {
  /**
   * CON-05: the "Prefer to chat?" channels. Each appears only once it is set here. They should be
   * team or community channels (SEC-03). Exception approved by the owner on 14 November 2026 (#3):
   * until the team has its own Telegram channel, Telegram is a personal account. Swap it here then.
   * Telegram changed to @yetotensei at the owner's request on 30 November 2026.
   */
  telegramUrl: "https://t.me/yetotensei" as string | null,
  /**
   * The platform's own Discord server, "AI - Solvers" (owner's request, 24 December 2026), in place
   * of the personal account sina2949. An invite link stops working when it expires: use one set to
   * never expire.
   */
  discordInviteUrl: "https://discord.gg/ggNPMe9kF" as string | null,
  nameMaxChars: 80,
  emailMaxChars: 254,
  messageMinChars: 20,
  messageMaxChars: 1000,
  /** CON-04: messages accepted from one network address per hour. */
  maxPerAddressPerHour: 3,
  /**
   * CON-04: where the sender's network address comes from. A hosting proxy appends the address it
   * saw to this header, so we read the entry `trustedProxyHops` from the end; anything the visitor
   * sent in the header themselves sits further left and is never used. Depends on the host: one
   * proxy in front of the app (Vercel, nginx, a load balancer) is 1.
   */
  address: {
    header: process.env.CONTACT_ADDRESS_HEADER ?? "x-forwarded-for",
    trustedProxyHops: Number(process.env.CONTACT_TRUSTED_PROXY_HOPS ?? "1") || 1,
  },
  /**
   * CON-04: the stored address hash mixes in CONTACT_HASH_SECRET. Production refuses to start
   * without one at least this long; elsewhere a fixed development value stands in.
   */
  hashSecretMinChars: 32,
  developmentHashSecret: "local-development-only",
  /** CON-04: the hidden anti-bot field. A name and label browsers and password managers don't autofill. */
  honeypotField: "leave_this_empty",
  /**
   * CON-03 (ADR 0005, amended 19 November 2026): each stored message is also emailed to the team
   * through Resend. Off until RESEND_API_KEY and CONTACT_NOTIFY_TO are both set. Until Resend has a
   * verified domain of ours, it sends only from onboarding@resend.dev, and only to the address the
   * Resend account was opened with.
   */
  email: {
    apiUrl: "https://api.resend.com/emails",
    to: process.env.CONTACT_NOTIFY_TO?.trim() || null,
    from: process.env.CONTACT_NOTIFY_FROM?.trim() || "ATRE <onboarding@resend.dev>",
    subjectMaxChars: 80,
    timeoutMs: 10_000,
  },
} as const;

export const storageConfig = {
  /** "pglite://memory", "pglite://<directory>" or a postgres:// connection string. */
  databaseUrl: process.env.DATABASE_URL ?? "pglite://.data/pglite",
  /**
   * For migrations: a direct connection when the host offers one beside a pooled DATABASE_URL
   * (the Neon integration on Vercel sets DATABASE_URL_UNPOOLED).
   */
  migrationDatabaseUrl: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? "pglite://.data/pglite",
  /**
   * TRD-01: where raw copies of downloaded files go. "files" keeps them under `rawStorageDir`;
   * "database" keeps them in the trend_raw_files table, for hosting whose disk doesn't last, such as
   * Vercel, where it is the default (ADR 0007).
   */
  rawStorage: (process.env.RAW_STORAGE ?? (process.env.VERCEL ? "database" : "files")) === "database" ? "database" : "files",
  rawStorageDir: process.env.RAW_STORAGE_DIR ?? ".data/raw",
} as const;

/**
 * The visitor log (VIS-01 to VIS-04, ADR 0008). The owner decided on 19 November 2026 to record each
 * page view with the visitor's IP address and keep the records without a time limit. The footer
 * notice went with the footer the same day (VIS-02). The records are shown only on the admin page, behind ADMIN_PASSWORD.
 */
export const visitConfig = {
  /** Where each page reports its view. */
  endpointPath: "/api/visits",
  pathMaxChars: 300,
  referrerMaxChars: 500,
  userAgentMaxChars: 400,
  /** Longest request body accepted, in characters. */
  bodyMaxChars: 2_000,
  /** VIS-04: at most this many records per IP address per minute; more are dropped. */
  maxPerAddressPerMinute: 30,
  /** Headers Vercel adds with the approximate location of the visitor's IP address. City is URL-encoded. */
  locationHeaders: {
    country: "x-vercel-ip-country",
    region: "x-vercel-ip-country-region",
    city: "x-vercel-ip-city",
  },
  /** VIS-03: the admin pages. Off (not found) until ADMIN_PASSWORD has at least `passwordMinChars` characters. */
  admin: {
    user: process.env.ADMIN_USER?.trim() || "admin",
    passwordMinChars: 12,
    /** Visits per page in the list on /admin/visits. */
    pageSize: 100,
    /** How many pages and countries the summary lists. */
    topCount: 10,
    /** Most visits one delete request may name; "all visits" is sent as such, not as a list. */
    maxDeleteIds: 500,
    /**
     * The time zone the admin page and the CSV show visit times in: Japan time, at the owner's request
     * (20 November 2026). The database keeps UTC. Japan has no daylight saving time, so the label always fits.
     */
    timeZone: { id: "Asia/Tokyo", label: "JST", name: "Japan time" },
  },
} as const;

/**
 * Member accounts (ACC-01 to ACC-07, ADR 0009): sign up and log in with an email address and a
 * password, decided by the owner on 30 November 2026. Sessions live in the database; the browser
 * holds only a random token in a cookie.
 */
export const accountConfig = {
  nameMaxChars: 60,
  emailMaxChars: 254,
  passwordMinChars: 10,
  /**
   * ACC-08: shortest password for an expert login the owner creates on the admin page. The owner
   * chose 4 on 1 December 2026, knowing that a short password is easy to guess and that an expert's
   * login can read that expert's chats. Members signing up still need `passwordMinChars`.
   */
  expertPasswordMinChars: 4,
  /** Longer passwords are refused, so hashing one can't be used to slow the server down. */
  passwordMaxChars: 128,
  /** Password hashing (scrypt). Raising `cost` later still accepts older hashes: each stores its own settings. */
  scrypt: { cost: 2 ** 15, blockSize: 8, parallelization: 1, keyLength: 64, saltBytes: 16 },
  session: {
    cookie: "atre_session",
    /** A session, and its cookie, ends this many days after logging in. */
    days: 30,
  },
  /** ACC-04: limits on guessing passwords and on creating accounts. */
  limits: {
    windowMinutes: 15,
    failedLoginsPerAddress: 10,
    failedLoginsPerEmail: 5,
    signUpsPerAddressPerHour: 5,
  },
  /** Temporary passwords the admin page hands out when someone forgets theirs (no reset emails yet). */
  temporaryPasswordChars: 14,
  /** The hidden anti-bot field on the sign-up form. */
  honeypotField: "leave_this_empty",
} as const;

/**
 * One-to-one chat between members and experts (CHT-01 to CHT-08, ADR 0010). There are no group
 * chats or channels. The browser asks for new messages every `pollMs` while someone is using the
 * open chat (see `away` for the rest of the time).
 */
export const chatConfig = {
  messageMaxChars: 2_000,
  /** How many of the newest messages a chat opens with. */
  historyShown: 200,
  pollMs: 4_000,
  /**
   * Messages from the same side this close together form one group in the chat: one picture and
   * one time for the group, like a messenger app (owner's request, 24 December 2026).
   */
  groupWithinMs: 5 * 60_000,
  /**
   * CHT-07: how often the header's unread count, the Messages page and the admin Chats list ask for
   * changes while someone is using the page, so new messages show and read ones clear without reloading.
   */
  unreadPollMs: 5_000,
  /**
   * ADR 0012: pages check that often only while someone is using them. A page is away when its tab
   * is in the background, or nobody has clicked, typed, scrolled or moved the mouse on it for
   * `idleAfterMs`. An away page waits `firstCheckMs` before it checks, then twice as long each time,
   * up to `maxCheckMs`, and checks at once when the person comes back. The database (Neon's free
   * plan) counts the time it is awake and sleeps 5 minutes after its last query, so these waits are
   * kept well over 5 minutes; checking every 30 seconds in background tabs used up the month's
   * allowance by 23 December 2026.
   */
  away: {
    idleAfterMs: 10 * 60_000,
    firstCheckMs: 15 * 60_000,
    maxCheckMs: 60 * 60_000,
  },
  /** CHT-06: limits per account. */
  messagesPerMinute: 20,
  newChatsPerDay: 10,
  /** How many conversations the Messages page lists. */
  inboxSize: 100,
  /** CHT-09: how many conversations the admin Chats page lists (newest first). */
  adminListSize: 200,
  /**
   * CHT-10, ADR 0011: files sent in chat, kept in the database. One file per message, up to 4 MB:
   * under Vercel's 4.5 MB limit on a request, with room for the message around it.
   */
  attachment: {
    maxBytes: 4_000_000,
    /** Per account and day, so one account can't fill the database. */
    perDay: 30,
    /** All chat files together. Past this, uploads stop and people are asked to send a link instead. */
    storageMaxBytes: 300_000_000,
    nameMaxChars: 120,
    /** The browser shrinks photos and screenshots before sending when they are bigger than this... */
    shrinkOverBytes: 1_000_000,
    /** ...or wider or taller than this, to this size at most, as a JPEG of this quality. */
    imageMaxSide: 2_400,
    imageQuality: 0.85,
  },
} as const;


/** The heroes' background videos (owner's request, 1 December 2026); the files are listed in src/content/landing.ts. */
export const heroVideoConfig = {
  /** Size limits that keep the first view fast: the 1280-pixel copy, and the 640-pixel copy for phones. */
  maxBytes: 1_500_000,
  maxBytesSmall: 500_000,
} as const;
