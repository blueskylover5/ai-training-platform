import { and, count, eq, gt, sum } from "drizzle-orm";
import { chatConfig } from "../config";
import type { Db } from "../db/client";
import { chatAttachments } from "../db/schema";
import { tooBigMessage, type ChatAttachment } from "./files";

/*
 * Files sent in chat (CHT-10, ADR 0011), on the server. Any kind of file may be sent (the owner's
 * choice, 2 December 2026), and it is kept in the database, private to the conversation. Only real
 * pictures are shown on the page; every other file is handed over as a download that the browser
 * never opens itself, so nothing anyone sends can run on this site.
 */

/** A file as it arrived in the upload. */
export interface IncomingFile {
  name: string;
  /** What the sender's browser said the type is; trusted for nothing. */
  type: string;
  data: Uint8Array;
}

/** A checked file, ready to store. */
export interface PreparedFile {
  name: string;
  kind: "image" | "file";
  contentType: string;
  size: number;
  data: Uint8Array;
}

/** A stored file, ready to hand over. */
export interface StoredFile {
  name: string;
  kind: "image" | "file";
  contentType: string;
  data: Uint8Array;
}

/**
 * The picture types shown in the chat, recognised by their first bytes rather than by the name or
 * by what the browser says. SVG is deliberately not among them: it can carry scripts.
 */
export function imageTypeOf(data: Uint8Array): string | null {
  const startsWith = (bytes: number[], at = 0) => data.length >= at + bytes.length && bytes.every((b, i) => data[at + i] === b);
  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (startsWith([0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith([0x47, 0x49, 0x46, 0x38])) return "image/gif";
  if (startsWith([0x52, 0x49, 0x46, 0x46]) && startsWith([0x57, 0x45, 0x42, 0x50], 8)) return "image/webp";
  return null;
}

/**
 * A file name that is safe to store and show: no folders, no control characters, no characters that
 * turn text around (which can disguise "fdp.exe" as "exe.pdf"), not too long, and never empty.
 */
export function cleanFileName(raw: string, maxChars: number = chatConfig.attachment.nameMaxChars): string {
  const lastPart = raw.split(/[\\/]/).pop() ?? "";
  const cleaned = lastPart
    .replace(/[\u0000-\u001f\u007f<>:"|?*\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^\.+/, "");
  const characters = Array.from(cleaned);
  if (characters.length === 0) return "file";
  if (characters.length <= maxChars) return cleaned;
  // Too long: keep the extension, so the file still opens with the right program.
  const dot = cleaned.lastIndexOf(".");
  const extension = dot > 0 && cleaned.length - dot <= 12 ? Array.from(cleaned.slice(dot)) : [];
  return characters.slice(0, maxChars - extension.length).join("").trimEnd() + extension.join("");
}

/** The type the sender's browser gave, if it looks like one; kept for reference only. */
const cleanType = (type: string) => (/^[a-z0-9][a-z0-9.+-]*\/[a-z0-9][a-z0-9.+-]*$/i.test(type) && type.length <= 100 ? type.toLowerCase() : "application/octet-stream");

export type UploadCheck = { ok: true; file: PreparedFile } | { ok: false; status: "invalid" | "limited"; error: string };

/**
 * Checks a file before it is stored: not empty, not too big, the sender's daily allowance, and room
 * left in the database. `senderUserId` is null for the admin, who has no daily allowance.
 */
export async function checkUpload(db: Db, senderUserId: number | null, file: IncomingFile, now: Date = new Date()): Promise<UploadCheck> {
  const limits = chatConfig.attachment;
  const size = file.data.byteLength;
  if (size === 0) return { ok: false, status: "invalid", error: "That file is empty." };
  if (size > limits.maxBytes) return { ok: false, status: "invalid", error: tooBigMessage(size, limits.maxBytes) };

  if (senderUserId !== null) {
    const [{ n: today }] = await db
      .select({ n: count() })
      .from(chatAttachments)
      .where(and(eq(chatAttachments.senderUserId, senderUserId), gt(chatAttachments.createdAt, new Date(now.getTime() - 24 * 60 * 60 * 1000))));
    if (today >= limits.perDay) return { ok: false, status: "limited", error: "You've sent a lot of files today. Please try again tomorrow." };
  }

  const [{ used }] = await db.select({ used: sum(chatAttachments.size) }).from(chatAttachments);
  if (Number(used ?? 0) + size > limits.storageMaxBytes) {
    return { ok: false, status: "limited", error: "There's no room for more files at the moment. Please send a link to the file instead." };
  }

  const imageType = imageTypeOf(file.data);
  return {
    ok: true,
    file: {
      name: cleanFileName(file.name),
      kind: imageType ? "image" : "file",
      contentType: imageType ?? cleanType(file.type),
      size,
      data: file.data,
    },
  };
}

/** Stores a checked file with its message; returns what the browser sees. */
export async function storeAttachment(db: Db, messageId: number, senderUserId: number | null, file: PreparedFile, now: Date): Promise<ChatAttachment> {
  const [row] = await db
    .insert(chatAttachments)
    .values({ messageId, senderUserId, name: file.name, kind: file.kind, contentType: file.contentType, size: file.size, data: file.data, createdAt: now })
    .returning({ id: chatAttachments.id });
  return { id: row.id, name: file.name, size: file.size, image: file.kind === "image" };
}

/** Any stored file by its number, for the admin pages (callers check the admin password). */
export async function attachmentById(db: Db, id: number): Promise<StoredFile | null> {
  if (!Number.isSafeInteger(id) || id <= 0) return null;
  const [row] = await db
    .select({ name: chatAttachments.name, kind: chatAttachments.kind, contentType: chatAttachments.contentType, data: chatAttachments.data })
    .from(chatAttachments)
    .where(eq(chatAttachments.id, id))
    .limit(1);
  return row ?? null;
}

/** RFC 5987 encoding, for names with letters outside ASCII. */
const encodeName = (name: string) => encodeURIComponent(name).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);

/**
 * Hands a stored file to the browser. Pictures may show in the page (unless `download`); every other
 * file is a download of unknown type, which browsers save rather than open. The page can't run
 * anything either way, and it stays private to this browser.
 */
export function fileResponse(file: StoredFile, download: boolean): Response {
  const inline = file.kind === "image" && !download;
  const asciiName = file.name.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
  return new Response(new Uint8Array(file.data), {
    headers: {
      "content-type": file.kind === "image" ? file.contentType : "application/octet-stream",
      "content-length": String(file.data.byteLength),
      "content-disposition": `${inline ? "inline" : "attachment"}; filename="${asciiName}"; filename*=UTF-8''${encodeName(file.name)}`,
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
      "cross-origin-resource-policy": "same-origin",
      // A file never changes; "private" keeps it out of shared caches.
      "cache-control": "private, max-age=86400",
      "x-robots-tag": "noindex",
    },
  });
}
