import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUser } from "../../src/accounts/sessions";
import { adminChatList, deleteChatMessage, replyAsExpert } from "../../src/chat/admin";
import { handleAdminFileRequest, handleAdminReplyRequest } from "../../src/chat/admin-http";
import { attachmentById, cleanFileName, imageTypeOf } from "../../src/chat/attachments";
import { inbox, latestIncomingId, latestMessages, sendMessage } from "../../src/chat/conversations";
import { formatSize, messagePreview, tooBigMessage } from "../../src/chat/files";
import { handleFileRequest, handleSendRequest } from "../../src/chat/http";
import { inboxRows } from "../../src/chat/inbox-view";
import { chatConfig } from "../../src/config";
import type { DbHandle } from "../../src/db/client";
import { chatAttachments, chatMessages, conversations, users } from "../../src/db/schema";
import type { AdminSettings } from "../../src/visits/admin-auth";
import { emojiGroups } from "../../src/app/_components/emoji";
import { isNewArrival } from "../../src/app/_components/message-sound";
import { createTestDb, resetAccountTables } from "../helpers";

const SITE = "https://www.ai-solver.support";
const NOW = new Date("2026-12-02T09:00:00Z");
const ADMIN: AdminSettings = { user: "admin", password: "correct horse battery", passwordMinChars: 12 };
const SIGNED_IN = `Basic ${Buffer.from("admin:correct horse battery").toString("base64")}`;

const maya: SessionUser = { id: 1, name: "Maya", email: "maya@example.com", role: "member", expertSlug: null };
const leo: SessionUser = { id: 2, name: "Leo", email: "leo@example.com", role: "member", expertSlug: null };
const outlierExpert: SessionUser = { id: 3, name: "Outlier expert", email: "outlier@example.com", role: "expert", expertSlug: "outlier" };
const mercorExpert: SessionUser = { id: 4, name: "Mercor expert", email: "mercor@example.com", role: "expert", expertSlug: "mercor" };

/** The first bytes of each picture type, then some made-up content. */
const bytes = (...values: number[]) => new Uint8Array([...values, ...Array.from({ length: 64 }, (_, i) => i)]);
const PNG = bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
const JPEG = bytes(0xff, 0xd8, 0xff, 0xe0);
const GIF = bytes(0x47, 0x49, 0x46, 0x38, 0x39, 0x61);
const WEBP = bytes(0x52, 0x49, 0x46, 0x46, 0x10, 0, 0, 0, 0x57, 0x45, 0x42, 0x50);
const text = (s: string) => new TextEncoder().encode(s);

const screenshot = { name: "screenshot.png", type: "image/png", data: PNG };
const notes = { name: "notes.pdf", type: "application/pdf", data: text("%PDF-1.7 made-up content") };

let handle: DbHandle;

beforeAll(async () => {
  handle = await createTestDb();
}, 60_000);

afterAll(async () => {
  await handle.close();
});

beforeEach(async () => {
  await resetAccountTables(handle);
  await handle.db.insert(users).values(
    [maya, leo, outlierExpert, mercorExpert].map((u) => ({ email: u.email, name: u.name, passwordHash: "x", role: u.role, expertSlug: u.expertSlug })),
  );
  vi.spyOn(console, "info").mockImplementation(() => {});
});

describe("chat files: what they are (CHT-10)", () => {
  it("recognises pictures by their content, never by their name or claimed type", () => {
    expect(imageTypeOf(PNG)).toBe("image/png");
    expect(imageTypeOf(JPEG)).toBe("image/jpeg");
    expect(imageTypeOf(GIF)).toBe("image/gif");
    expect(imageTypeOf(WEBP)).toBe("image/webp");
    // SVG can carry scripts, so it is never shown as a picture.
    expect(imageTypeOf(text('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'))).toBeNull();
    expect(imageTypeOf(text("<html>not a picture</html>"))).toBeNull();
    expect(imageTypeOf(new Uint8Array([0x89, 0x50]))).toBeNull();
  });

  it("cleans file names: no folders, control characters or reversed text; long names keep their extension", () => {
    expect(cleanFileName("C:\\Users\\maya\\Desktop\\report.pdf")).toBe("report.pdf");
    expect(cleanFileName("../../etc/passwd")).toBe("passwd");
    expect(cleanFileName("in\u202Egnp.exe")).toBe("ingnp.exe");
    expect(cleanFileName("tab\tand\nnew line.txt")).toBe("tabandnew line.txt");
    expect(cleanFileName("   ")).toBe("file");
    expect(cleanFileName(".hidden")).toBe("hidden");
    expect(cleanFileName("報告書.pdf")).toBe("報告書.pdf");
    const long = cleanFileName(`${"a".repeat(300)}.docx`);
    expect(long).toHaveLength(chatConfig.attachment.nameMaxChars);
    expect(long.endsWith(".docx")).toBe(true);
  });

  it("describes sizes and file-only messages in plain words", () => {
    expect([formatSize(1), formatSize(820), formatSize(35_400), formatSize(1_400_000), formatSize(4_000_000)]).toEqual([
      "1 byte",
      "820 bytes",
      "35 KB",
      "1.4 MB",
      "4 MB",
    ]);
    expect(messagePreview("Hello", { name: "a.png", image: true })).toBe("Hello");
    expect(messagePreview("", { name: "a.png", image: true })).toBe("Image: a.png");
    expect(messagePreview("", { name: "notes.pdf", image: false })).toBe("File: notes.pdf");
  });
});

describe("chat files: sending (CHT-10)", () => {
  it("sends a picture with a message, or on its own, and lists it without its content", async () => {
    const first = await sendMessage(handle.db, maya, { expertSlug: "outlier" }, "Here's the error", NOW, screenshot);
    const onlyFile = await sendMessage(handle.db, maya, { conversationId: 1 }, "  ", NOW, notes);

    expect(first).toMatchObject({ status: "sent", message: { body: "Here's the error", attachment: { id: 1, name: "screenshot.png", size: PNG.length, image: true } } });
    expect(onlyFile).toMatchObject({ status: "sent", message: { body: "", attachment: { id: 2, name: "notes.pdf", image: false } } });

    const listed = await latestMessages(handle.db, 1);
    expect(listed.map((m) => m.attachment)).toEqual([
      { id: 1, name: "screenshot.png", size: PNG.length, image: true },
      { id: 2, name: "notes.pdf", size: notes.data.length, image: false },
    ]);
    expect(JSON.stringify(listed)).not.toContain("data");
  });

  it("treats a file that only claims to be a picture as a file to download", async () => {
    const fake = await sendMessage(handle.db, maya, { expertSlug: "outlier" }, "", NOW, { name: "photo.png", type: "image/png", data: text("<script>alert(1)</script>") });
    expect(fake).toMatchObject({ status: "sent", message: { attachment: { name: "photo.png", image: false } } });
  });

  it("accepts any kind of file, by the owner's choice", async () => {
    const program = await sendMessage(handle.db, maya, { expertSlug: "outlier" }, "", NOW, { name: "tool.exe", type: "application/x-msdownload", data: text("MZ made up") });
    const archive = await sendMessage(handle.db, maya, { conversationId: 1 }, "", NOW, { name: "files.zip", type: "application/zip", data: bytes(0x50, 0x4b, 3, 4) });
    expect([program.status, archive.status]).toEqual(["sent", "sent"]);
  });

  it("refuses empty and too-big files, before creating a conversation", async () => {
    expect(await sendMessage(handle.db, maya, { expertSlug: "outlier" }, "", NOW, { name: "empty.txt", type: "text/plain", data: new Uint8Array() })).toEqual({
      status: "invalid",
      error: "That file is empty.",
    });
    const big = await sendMessage(handle.db, maya, { expertSlug: "outlier" }, "Hi", NOW, {
      name: "video.mp4",
      type: "video/mp4",
      data: new Uint8Array(chatConfig.attachment.maxBytes + 1),
    });
    expect(big).toEqual({ status: "invalid", error: "Files can be up to 4 MB. This one is just over that." });
    expect(tooBigMessage(12_300_000, chatConfig.attachment.maxBytes)).toBe("Files can be up to 4 MB. This one is 12.3 MB.");
    expect(await handle.db.select().from(conversations)).toEqual([]);
  });

  it("limits files per account and day", async () => {
    await sendMessage(handle.db, maya, { expertSlug: "outlier" }, "Hello", NOW);
    const earlier = Array.from({ length: chatConfig.attachment.perDay }, (_, i) => ({
      conversationId: 1,
      sender: "member" as const,
      senderUserId: maya.id,
      body: "",
      createdAt: new Date(NOW.getTime() - (i + 2) * 60_000),
    }));
    const rows = await handle.db.insert(chatMessages).values(earlier).returning({ id: chatMessages.id, createdAt: chatMessages.createdAt });
    await handle.db.insert(chatAttachments).values(
      rows.map((r) => ({ messageId: r.id, senderUserId: maya.id, name: "a.txt", kind: "file" as const, contentType: "text/plain", size: 1, data: text("a"), createdAt: r.createdAt })),
    );

    expect(await sendMessage(handle.db, maya, { conversationId: 1 }, "", NOW, notes)).toEqual({
      status: "limited",
      error: "You've sent a lot of files today. Please try again tomorrow.",
    });
    // Other people, and the next day, aren't affected.
    expect((await sendMessage(handle.db, leo, { expertSlug: "outlier" }, "", NOW, notes)).status).toBe("sent");
    expect((await sendMessage(handle.db, maya, { conversationId: 1 }, "", new Date(NOW.getTime() + 25 * 60 * 60 * 1000), notes)).status).toBe("sent");
  });

  it("stops taking files when the room for them is used up", async () => {
    await sendMessage(handle.db, maya, { expertSlug: "outlier" }, "Hello", NOW);
    const [message] = await handle.db.select({ id: chatMessages.id }).from(chatMessages);
    await handle.db.insert(chatAttachments).values({
      messageId: message.id,
      senderUserId: null,
      name: "big.bin",
      kind: "file",
      contentType: "application/octet-stream",
      size: chatConfig.attachment.storageMaxBytes - 10,
      data: text("stand-in"),
    });

    const full = await sendMessage(handle.db, leo, { expertSlug: "outlier" }, "", NOW, notes);
    expect(full).toEqual({ status: "limited", error: "There's no room for more files at the moment. Please send a link to the file instead." });
    // Text messages still go through.
    expect((await sendMessage(handle.db, leo, { expertSlug: "outlier" }, "A link: https://example.com/notes", NOW)).status).toBe("sent");
  });

  it("goes with its message when the admin deletes it", async () => {
    await sendMessage(handle.db, maya, { expertSlug: "outlier" }, "", NOW, screenshot);
    await sendMessage(handle.db, maya, { conversationId: 1 }, "Second", NOW);
    expect(await attachmentById(handle.db, 1)).not.toBeNull();
    await deleteChatMessage(handle.db, 1);
    expect(await attachmentById(handle.db, 1)).toBeNull();
  });

  it("shows file-only messages as 'Image: …' or 'File: …' in the Messages list and on the admin page", async () => {
    await sendMessage(handle.db, maya, { expertSlug: "outlier" }, "", NOW, screenshot);
    await sendMessage(handle.db, maya, { expertSlug: "mercor" }, "", NOW, notes);

    expect(inboxRows(await inbox(handle.db, maya), "member").map((r) => r.preview)).toEqual(["You: File: notes.pdf", "You: Image: screenshot.png"]);
    expect(inboxRows(await inbox(handle.db, outlierExpert), "expert").map((r) => r.preview)).toEqual(["Image: screenshot.png"]);
    expect((await adminChatList(handle.db)).rows.map((r) => r.preview)).toEqual(["File: notes.pdf", "Image: screenshot.png"]);
  });
});

describe("chat files: the addresses (CHT-10, CHT-05)", () => {
  const sendForm = (fields: Record<string, string>, file?: { name: string; type: string; data: Uint8Array }, headers: Record<string, string> = { "sec-fetch-site": "same-origin" }) => {
    const form = new FormData();
    for (const [key, value] of Object.entries(fields)) form.set(key, value);
    if (file) form.set("file", new File([new Uint8Array(file.data)], file.name, { type: file.type }));
    return new Request(`${SITE}/api/chat/send`, { method: "POST", headers, body: form });
  };
  const get = (path: string, authorization?: string) => new Request(`${SITE}${path}`, { headers: authorization ? { authorization } : {} });

  it("sends a message with a file from the page's form", async () => {
    const response = await handleSendRequest(sendForm({ expertSlug: "outlier", body: "See attached" }, screenshot), maya, handle.db);
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ conversationId: 1, message: { body: "See attached", attachment: { name: "screenshot.png", image: true } } });

    const reply = await handleSendRequest(sendForm({ conversationId: "1", body: "" }, notes), outlierExpert, handle.db);
    expect(reply.status).toBe(201);
  });

  it("refuses forms from other sites, without a message or file, and oversized uploads", async () => {
    expect((await handleSendRequest(sendForm({ expertSlug: "outlier", body: "Hi" }, screenshot, { "sec-fetch-site": "cross-site" }), maya, handle.db)).status).toBe(403);
    expect((await handleSendRequest(sendForm({ expertSlug: "outlier", body: " " }), maya, handle.db)).status).toBe(400);
    expect((await handleSendRequest(sendForm({ body: "No target" }, screenshot), maya, handle.db)).status).toBe(400);
    const declaredTooBig = new Request(`${SITE}/api/chat/send`, {
      method: "POST",
      headers: { "sec-fetch-site": "same-origin", "content-type": "multipart/form-data; boundary=x", "content-length": String(chatConfig.attachment.maxBytes * 2) },
      body: "--x--",
    });
    expect((await handleSendRequest(declaredTooBig, maya, handle.db)).status).toBe(413);
  });

  it("hands a picture to the conversation's two sides only, so the browser can show it but never run it", async () => {
    await sendMessage(handle.db, maya, { expertSlug: "outlier" }, "", NOW, screenshot);

    const forMaya = await handleFileRequest(get("/api/chat/files/1"), "1", maya, handle.db);
    expect(forMaya.status).toBe(200);
    expect(new Uint8Array(await forMaya.arrayBuffer())).toEqual(PNG);
    expect(Object.fromEntries(forMaya.headers)).toMatchObject({
      "content-type": "image/png",
      "content-disposition": `inline; filename="screenshot.png"; filename*=UTF-8''screenshot.png`,
      "x-content-type-options": "nosniff",
      "cache-control": "private, max-age=86400",
    });
    expect(forMaya.headers.get("content-security-policy")).toContain("sandbox");

    expect((await handleFileRequest(get("/api/chat/files/1"), "1", outlierExpert, handle.db)).status).toBe(200);
    expect((await handleFileRequest(get("/api/chat/files/1"), "1", leo, handle.db)).status).toBe(404);
    expect((await handleFileRequest(get("/api/chat/files/1"), "1", mercorExpert, handle.db)).status).toBe(404);
    expect((await handleFileRequest(get("/api/chat/files/1"), "1", null, handle.db)).status).toBe(401);
    expect((await handleFileRequest(get("/api/chat/files/x"), "x", maya, handle.db)).status).toBe(404);

    const saved = await handleFileRequest(get("/api/chat/files/1?download=1"), "1", maya, handle.db);
    expect(saved.headers.get("content-disposition")).toMatch(/^attachment;/);
  });

  it("hands every other file over as a download of unknown type, whatever it claims to be", async () => {
    await sendMessage(handle.db, maya, { expertSlug: "outlier" }, "", NOW, { name: "page.html", type: "text/html", data: text("<script>alert(1)</script>") });
    await sendMessage(handle.db, maya, { conversationId: 1 }, "", NOW, { name: "見積もり.pdf", type: "application/pdf", data: notes.data });

    const html = await handleFileRequest(get("/api/chat/files/1"), "1", outlierExpert, handle.db);
    expect(html.headers.get("content-type")).toBe("application/octet-stream");
    expect(html.headers.get("content-disposition")).toBe(`attachment; filename="page.html"; filename*=UTF-8''page.html`);

    const japanese = await handleFileRequest(get("/api/chat/files/2"), "2", outlierExpert, handle.db);
    expect(japanese.headers.get("content-disposition")).toBe(
      `attachment; filename="____.pdf"; filename*=UTF-8''${encodeURIComponent("見積もり.pdf")}`,
    );
  });
});

describe("chat files: the admin page (CHT-09, CHT-10)", () => {
  const replyForm = (body: string, file?: { name: string; type: string; data: Uint8Array }, headers: Record<string, string> = { "sec-fetch-site": "same-origin", authorization: SIGNED_IN }) => {
    const form = new FormData();
    form.set("body", body);
    if (file) form.set("file", new File([new Uint8Array(file.data)], file.name, { type: file.type }));
    return new Request(`${SITE}/admin/api/chats/1`, { method: "POST", headers, body: form });
  };

  beforeEach(async () => {
    await sendMessage(handle.db, maya, { expertSlug: "outlier" }, "", NOW, screenshot);
  });

  it("replies as the expert with a file, which the member can open", async () => {
    const response = await handleAdminReplyRequest(replyForm("Here's a guide", notes), "1", ADMIN, handle.db);
    expect(response.status).toBe(201);
    const { message } = await response.json();
    expect(message).toMatchObject({ sender: "expert", body: "Here's a guide", attachment: { name: "notes.pdf", image: false } });
    expect((await handleFileRequest(new Request(`${SITE}/api/chat/files/${message.attachment.id}`), String(message.attachment.id), maya, handle.db)).status).toBe(200);
    expect((await replyAsExpert(handle.db, 1, "", NOW, notes)).ok).toBe(true);
  });

  it("needs the admin password and this site's own page, and opens any file for the admin", async () => {
    expect((await handleAdminReplyRequest(replyForm("Hi", undefined, { "sec-fetch-site": "same-origin" }), "1", ADMIN, handle.db)).status).toBe(401);
    expect((await handleAdminReplyRequest(replyForm("Hi", undefined, { "sec-fetch-site": "cross-site", authorization: SIGNED_IN }), "1", ADMIN, handle.db)).status).toBe(403);
    expect((await handleAdminReplyRequest(replyForm(" "), "1", ADMIN, handle.db)).status).toBe(400);

    const file = (path: string, authorization?: string) => new Request(`${SITE}${path}`, { headers: authorization ? { authorization } : {} });
    expect((await handleAdminFileRequest(file("/admin/api/chats/files/1"), "1", ADMIN, handle.db)).status).toBe(401);
    const opened = await handleAdminFileRequest(file("/admin/api/chats/files/1", SIGNED_IN), "1", ADMIN, handle.db);
    expect(opened.status).toBe(200);
    expect(opened.headers.get("content-type")).toBe("image/png");
    expect((await handleAdminFileRequest(file("/admin/api/chats/files/9", SIGNED_IN), "9", ADMIN, handle.db)).status).toBe(404);
  });
});

describe("a chime when a message arrives (CHT-12)", () => {
  it("knows the newest message from the other side, and never counts one's own", async () => {
    expect(await latestIncomingId(handle.db, outlierExpert)).toBe(0);
    await sendMessage(handle.db, maya, { expertSlug: "outlier" }, "Hello", NOW);
    expect(await latestIncomingId(handle.db, outlierExpert)).toBe(1);
    expect(await latestIncomingId(handle.db, maya)).toBe(0);

    await sendMessage(handle.db, outlierExpert, { conversationId: 1 }, "Hi Maya", NOW);
    expect(await latestIncomingId(handle.db, maya)).toBe(2);
    // Another expert's conversations don't count.
    await sendMessage(handle.db, leo, { expertSlug: "mercor" }, "Hello Mercor", NOW);
    expect(await latestIncomingId(handle.db, outlierExpert)).toBe(1);
    expect(await latestIncomingId(handle.db, mercorExpert)).toBe(3);
    expect((await adminChatList(handle.db)).latestMemberMessageId).toBe(3);
  });

  it("chimes only for a newer message that no other tab has chimed for", () => {
    expect(isNewArrival(5, 4, 0)).toBe(true);
    expect(isNewArrival(5, 5, 0)).toBe(false);
    expect(isNewArrival(5, 4, 5)).toBe(false);
    expect(isNewArrival(6, 4, 5)).toBe(true);
  });
});

describe("emoji in the message box (CHT-11)", () => {
  it("offers each emoji once, each with a name for screen readers", () => {
    const all = emojiGroups.flatMap((g) => g.emoji);
    expect(all.length).toBeGreaterThanOrEqual(48);
    expect(new Set(all.map(([emoji]) => emoji)).size).toBe(all.length);
    for (const [emoji, name] of all) {
      expect(emoji.trim()).not.toBe("");
      expect(name).toMatch(/^[A-Za-z][A-Za-z -]+$/);
    }
  });
});
