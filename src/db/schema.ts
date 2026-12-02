import {
  boolean,
  customType,
  date,
  doublePrecision,
  index,
  integer,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/** One downloaded data file per data date and kind (TRD-01). */
export const trendSnapshots = pgTable(
  "trend_snapshots",
  {
    id: serial("id").primaryKey(),
    dataDate: date("data_date").notNull(),
    fileKind: text("file_kind", { enum: ["roles", "pay", "platform_stats"] }).notNull(),
    sourceUrl: text("source_url").notNull(),
    sourceUpdatedAt: timestamp("source_updated_at", { withTimezone: true }),
    rawKey: text("raw_key").notNull(),
    sha256: text("sha256").notNull(),
    status: text("status", { enum: ["published", "held"] }).notNull(),
    holdReason: text("hold_reason"),
    fetchedAt: timestamp("fetched_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("trend_snapshots_date_kind_uq").on(t.dataDate, t.fileKind)],
);

/**
 * Raw copies of downloaded data files (TRD-01), when they are kept in the database instead of on
 * disk: on hosting without a lasting disk, such as Vercel (ADR 0007). `key` is the snapshot's `raw_key`.
 */
export const trendRawFiles = pgTable("trend_raw_files", {
  key: text("key").primaryKey(),
  body: text("body").notNull(),
  storedAt: timestamp("stored_at", { withTimezone: true }).notNull().defaultNow(),
});

const snapshotRef = () =>
  integer("snapshot_id")
    .notNull()
    .references(() => trendSnapshots.id, { onDelete: "cascade" });

export const trendTotals = pgTable("trend_totals", {
  snapshotId: snapshotRef().primaryKey(),
  dataDate: date("data_date").notNull(),
  openRoles: integer("open_roles").notNull(),
  platformsLive: integer("platforms_live").notNull(),
  newLast7d: integer("new_last_7d").notNull(),
});

/** Open roles by kind of work from roles.json; pay columns are empty where the source gives none. */
export const trendWorkTypes = pgTable(
  "trend_work_types",
  {
    snapshotId: snapshotRef(),
    dataDate: date("data_date").notNull(),
    slug: text("slug").notNull(),
    label: text("label").notNull(),
    openCount: integer("open_count").notNull(),
    currency: text("currency"),
    unit: text("unit"),
    median: doublePrecision("median"),
    typicalLow: doublePrecision("typical_low"),
    typicalHigh: doublePrecision("typical_high"),
    rateSamples: integer("rate_samples"),
    platforms: integer("platforms"),
  },
  (t) => [
    primaryKey({ columns: [t.snapshotId, t.slug] }),
    index("trend_work_types_slug_date_idx").on(t.slug, t.dataDate),
  ],
);

/** Advertised hourly pay by kind of work from pay.json. */
export const trendPay = pgTable(
  "trend_pay",
  {
    snapshotId: snapshotRef(),
    dataDate: date("data_date").notNull(),
    slug: text("slug").notNull(),
    label: text("label").notNull(),
    currency: text("currency").notNull(),
    unit: text("unit").notNull(),
    median: doublePrecision("median").notNull(),
    typicalLow: doublePrecision("typical_low").notNull(),
    typicalHigh: doublePrecision("typical_high").notNull(),
    rateSamples: integer("rate_samples").notNull(),
    platforms: integer("platforms").notNull(),
    openTotal: integer("open_total"),
    unpriced: integer("unpriced"),
  },
  (t) => [
    primaryKey({ columns: [t.snapshotId, t.slug] }),
    index("trend_pay_slug_date_idx").on(t.slug, t.dataDate),
  ],
);

export const trendPlatforms = pgTable(
  "trend_platforms",
  {
    snapshotId: snapshotRef(),
    dataDate: date("data_date").notNull(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    openCount: integer("open_count").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.snapshotId, t.slug] }),
    index("trend_platforms_slug_date_idx").on(t.slug, t.dataDate),
  ],
);

/**
 * Per-platform counts from the AITraining.jobs job search (TRD-11, ADR 0004). Each row keeps
 * the search settings it was counted with, so changing them later never mixes definitions.
 */
export const trendPlatformStats = pgTable(
  "trend_platform_stats",
  {
    snapshotId: snapshotRef(),
    dataDate: date("data_date").notNull(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    /** Open roles the search finds for this platform, with no other filter. */
    openRoles: integer("open_roles").notNull(),
    /** Open roles first listed on or after `newSince`. */
    newRoles: integer("new_roles").notNull(),
    newSince: date("new_since").notNull(),
    /** Open roles whose advertised hourly pay reaches `bigPayMinHourlyUsd` at the top of its range. */
    bigPayRoles: integer("big_pay_roles").notNull(),
    bigPayMinHourlyUsd: integer("big_pay_min_hourly_usd").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.snapshotId, t.slug] }),
    index("trend_platform_stats_slug_date_idx").on(t.slug, t.dataDate),
  ],
);

/** New roles per ISO week. A newer published file updates a week's value (ADR 0003). */
export const trendWeekly = pgTable("trend_weekly", {
  weekStart: date("week_start").primaryKey(),
  newRoles: integer("new_roles").notNull(),
  asOfDate: date("as_of_date").notNull(),
  snapshotId: snapshotRef(),
});

/**
 * Messages sent with the contact form on the Platforms page (CON-01 to CON-06, ADR 0005).
 * Never shown on a public page. The sender's network address is kept only as a salted hash,
 * for the per-hour limit (CON-04).
 */
export const contactMessages = pgTable(
  "contact_messages",
  {
    id: serial("id").primaryKey(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    name: text("name"),
    email: text("email").notNull(),
    /** The topic picked in the form. The form no longer asks for one (#7), so it is empty for new messages. */
    topic: text("topic"),
    message: text("message").notNull(),
    /**
     * When the sender ticked the platform-rules confirmation. The form no longer has it (#7), so it is
     * empty for new messages; older messages keep theirs.
     */
    policyConfirmedAt: timestamp("policy_confirmed_at", { withTimezone: true }),
    addressHash: text("address_hash").notNull(),
    status: text("status", { enum: ["new", "answered"] }).notNull().default("new"),
  },
  (t) => [index("contact_messages_address_created_idx").on(t.addressHash, t.createdAt)],
);

/**
 * The visitor log (VIS-01 to VIS-04, ADR 0008): one row per page view, kept without a time limit at
 * the owner's decision. Shown only to the owner on /admin/visits, behind a password.
 */
export const siteVisits = pgTable(
  "site_visits",
  {
    id: serial("id").primaryKey(),
    visitedAt: timestamp("visited_at", { withTimezone: true }).notNull().defaultNow(),
    /** The page's path, without query or #hash. */
    path: text("path").notNull(),
    /** The visitor's IP address as the hosting proxy recorded it; empty when unknown. */
    ip: text("ip"),
    /** Approximate location of the IP address, from the host (Vercel): country code, region code, city. */
    country: text("country"),
    region: text("region"),
    city: text("city"),
    userAgent: text("user_agent"),
    /** The other site a visit came from; only on the first page of a visit. */
    referrer: text("referrer"),
  },
  (t) => [index("site_visits_visited_at_idx").on(t.visitedAt), index("site_visits_ip_visited_at_idx").on(t.ip, t.visitedAt)],
);

/**
 * Member accounts (ACC-01 to ACC-07, ADR 0009). The email is stored lowercased; the password only as
 * a salted scrypt hash. An account becomes an expert's when the admin links it to a demo expert
 * profile (`expertSlug`, CHT-04); it then sees that expert's conversations instead of its own.
 */
export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    passwordHash: text("password_hash").notNull(),
    role: text("role", { enum: ["member", "expert"] }).notNull().default("member"),
    expertSlug: text("expert_slug"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  },
  (t) => [uniqueIndex("users_email_idx").on(t.email), uniqueIndex("users_expert_slug_idx").on(t.expertSlug)],
);

/** Signed-in sessions (ACC-03). The cookie holds a random token; only its SHA-256 hash is stored. */
export const userSessions = pgTable(
  "user_sessions",
  {
    id: serial("id").primaryKey(),
    tokenHash: text("token_hash").notNull(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [uniqueIndex("user_sessions_token_hash_idx").on(t.tokenHash), index("user_sessions_user_idx").on(t.userId)],
);

/**
 * Log-in and sign-up attempts, for the limits in ACC-04. The network address and the email are
 * kept only as hashes mixed with a server secret, as for the contact form (CON-04).
 */
export const authAttempts = pgTable(
  "auth_attempts",
  {
    id: serial("id").primaryKey(),
    kind: text("kind", { enum: ["login", "signup"] }).notNull(),
    addressHash: text("address_hash").notNull(),
    emailHash: text("email_hash"),
    succeeded: boolean("succeeded").notNull(),
    attemptedAt: timestamp("attempted_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("auth_attempts_address_idx").on(t.kind, t.addressHash, t.attemptedAt),
    index("auth_attempts_email_idx").on(t.kind, t.emailHash, t.attemptedAt),
  ],
);

/**
 * One-to-one conversations between a member and an expert (CHT-01, ADR 0010): at most one per pair,
 * started by the member. There are no group chats or channels. Each side's "read up to" time drives
 * the unread marks.
 */
export const conversations = pgTable(
  "conversations",
  {
    id: serial("id").primaryKey(),
    memberId: integer("member_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expertSlug: text("expert_slug").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    lastMessageAt: timestamp("last_message_at", { withTimezone: true }).notNull().defaultNow(),
    /** Which side wrote the newest message; with the read times below it gives the unread marks. */
    lastSender: text("last_sender", { enum: ["member", "expert"] }).notNull().default("member"),
    memberReadAt: timestamp("member_read_at", { withTimezone: true }),
    expertReadAt: timestamp("expert_read_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("conversations_member_expert_idx").on(t.memberId, t.expertSlug),
    index("conversations_expert_idx").on(t.expertSlug, t.lastMessageAt),
  ],
);

/** Messages in a conversation (CHT-02). `sender` says which side wrote it. */
export const chatMessages = pgTable(
  "chat_messages",
  {
    id: serial("id").primaryKey(),
    conversationId: integer("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    sender: text("sender", { enum: ["member", "expert"] }).notNull(),
    senderUserId: integer("sender_user_id").references(() => users.id, { onDelete: "set null" }),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("chat_messages_conversation_idx").on(t.conversationId, t.id), index("chat_messages_sender_idx").on(t.senderUserId, t.createdAt)],
);

/** Raw bytes. postgres.js hands back a Buffer and PGlite a Uint8Array; both are Uint8Arrays. */
const bytes = customType<{ data: Uint8Array; driverData: Uint8Array }>({
  dataType: () => "bytea",
  fromDriver: (value) => value,
});

/**
 * A file sent in a chat (CHT-10, ADR 0011): at most one per message, kept in the database so it is
 * private to the conversation's two sides (and the admin) and needs no other storage service.
 * Deleting the message deletes the file.
 */
export const chatAttachments = pgTable(
  "chat_attachments",
  {
    id: serial("id").primaryKey(),
    messageId: integer("message_id")
      .notNull()
      .references(() => chatMessages.id, { onDelete: "cascade" }),
    /** Who sent it, for the daily limit; null once the account is gone or when the admin sent it. */
    senderUserId: integer("sender_user_id").references(() => users.id, { onDelete: "set null" }),
    /** The file name as sent, cleaned of paths and control characters. */
    name: text("name").notNull(),
    /** "image" only when the bytes really are a PNG, JPEG, GIF or WebP picture; everything else is a "file". */
    kind: text("kind", { enum: ["image", "file"] }).notNull(),
    /** The picture's type for images; what the browser said for other files (they are always downloaded). */
    contentType: text("content_type").notNull(),
    size: integer("size").notNull(),
    data: bytes("data").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("chat_attachments_message_idx").on(t.messageId), index("chat_attachments_sender_idx").on(t.senderUserId, t.createdAt)],
);
