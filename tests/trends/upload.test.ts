import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { trendsConfig } from "../../src/config";
import type { DbHandle } from "../../src/db/client";
import { trendSnapshots, trendTotals } from "../../src/db/schema";
import { MemoryRawStore } from "../../src/trends/raw-store";
import { importUploadedFiles, newestFiles, unwrapSavedPage, uploadFiguresAsAdmin, type UploadAsAdminDeps } from "../../src/trends/upload";
import type { AdminSettings } from "../../src/visits/admin-auth";
import { createTestDb, PAY_FIXTURE, readFixture, resetTrendTables, ROLES_FIXTURE } from "../helpers";

const settings: AdminSettings = { user: "admin", password: "a-long-enough-admin-password", passwordMinChars: 12 };
const signedIn = `Basic ${Buffer.from(`${settings.user}:${settings.password}`).toString("base64")}`;

let handle: DbHandle;
let rawStore: MemoryRawStore;
let alerts: string[];

function deps(authorization: string | null = signedIn): UploadAsAdminDeps {
  return { db: handle.db, rawStore, alert: (m) => void alerts.push(m), authorization, settings };
}

const file = (text: string) => new File([text], "upload.json", { type: "application/json" });

/** The data file as a browser saves the page that shows it: in a <pre> box, with HTML escapes. */
const savedPage = (text: string) =>
  `<html><head><meta name="color-scheme" content="light dark"></head><body><pre style="word-wrap: break-word; white-space: pre-wrap;">${text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/"/g, "&quot;")}</pre><div class="json-formatter-container"></div></body></html>`;

beforeAll(async () => {
  handle = await createTestDb();
}, 60_000);

afterAll(async () => {
  await handle.close();
});

beforeEach(async () => {
  await resetTrendTables(handle);
  rawStore = new MemoryRawStore();
  alerts = [];
});

describe("importUploadedFiles (TRD-12)", () => {
  it("stores uploaded files as if downloaded from their usual addresses, with the same checks", async () => {
    const outcomes = await importUploadedFiles(deps(), { roles: readFixture(ROLES_FIXTURE), pay: readFixture(PAY_FIXTURE) });

    expect(outcomes.map((o) => [o.kind, o.status])).toEqual([
      ["roles", "published"],
      ["pay", "published"],
    ]);
    const snapshots = await handle.db.select().from(trendSnapshots).orderBy(trendSnapshots.fileKind);
    expect(snapshots.map((s) => s.sourceUrl)).toEqual([trendsConfig.sources.pay, trendsConfig.sources.roles]);
    const [totals] = await handle.db.select().from(trendTotals).where(eq(trendTotals.dataDate, "2026-11-09"));
    expect(totals?.openRoles).toBeGreaterThan(0);
    expect(rawStore.files.size).toBe(2);
  });
});

describe("uploadFiguresAsAdmin (TRD-12)", () => {
  it("publishes both files and says so in plain words", async () => {
    const result = await uploadFiguresAsAdmin(deps(), { roles: file(readFixture(ROLES_FIXTURE)), pay: file(readFixture(PAY_FIXTURE)) });

    expect(result).toEqual({
      ok: true,
      changed: true,
      lines: [
        "roles.json: the figures for 9 November 2026 are now on the site.",
        "pay.json: the figures for 9 November 2026 are now on the site.",
      ],
    });
    expect((await newestFiles(handle.db)).map((f) => [f.kind, f.dataDate, f.status])).toEqual([
      ["roles", "2026-11-09", "published"],
      ["pay", "2026-11-09", "published"],
    ]);
  });

  it("changes nothing when the same files are uploaded again", async () => {
    const form = () => ({ roles: file(readFixture(ROLES_FIXTURE)), pay: file(readFixture(PAY_FIXTURE)) });
    await uploadFiguresAsAdmin(deps(), form());

    const again = await uploadFiguresAsAdmin(deps(), form());

    expect(again).toMatchObject({ ok: true, changed: false });
  });

  it("refuses without the admin password, and stores nothing", async () => {
    const result = await uploadFiguresAsAdmin(deps(null), { roles: file(readFixture(ROLES_FIXTURE)), pay: file(readFixture(PAY_FIXTURE)) });

    expect(result.ok).toBe(false);
    expect(await newestFiles(handle.db)).toEqual([]);
  });

  it("takes the data as pasted text, as the form sends it", async () => {
    const result = await uploadFiguresAsAdmin(deps(), { roles: readFixture(ROLES_FIXTURE), pay: readFixture(PAY_FIXTURE) });

    expect(result).toMatchObject({ ok: true, changed: true });
  });

  it("asks for both files", async () => {
    expect(await uploadFiguresAsAdmin(deps(), { roles: file(readFixture(ROLES_FIXTURE)), pay: null })).toEqual({
      ok: false,
      error: "Choose the pay.json file you saved, or paste its text.",
    });
    expect(await uploadFiguresAsAdmin(deps(), { roles: "roles.json", pay: file(readFixture(PAY_FIXTURE)) })).toMatchObject({ ok: false });
  });

  it("refuses a file far larger than the real one", async () => {
    const result = await uploadFiguresAsAdmin(
      { ...deps(), maxBytesPerFile: 100 },
      { roles: file(readFixture(ROLES_FIXTURE)), pay: file(readFixture(PAY_FIXTURE)) },
    );

    expect(result).toMatchObject({ ok: false, error: expect.stringContaining("roles.json is larger than") });
    expect(trendsConfig.upload.maxBytesPerFile).toBeGreaterThan(1024 * 1024);
  });

  it("rejects files chosen in the wrong boxes, through the usual schema check", async () => {
    const result = await uploadFiguresAsAdmin(deps(), { roles: file(readFixture(PAY_FIXTURE)), pay: file(readFixture(ROLES_FIXTURE)) });

    expect(result.ok).toBe(false);
    expect(result.ok ? [] : result.lines).toEqual([
      expect.stringMatching(/^roles\.json: not accepted: schema check failed/),
      expect.stringMatching(/^pay\.json: not accepted: schema check failed/),
    ]);
    expect(alerts).toHaveLength(2);
    expect(await newestFiles(handle.db)).toEqual([]);
  });

  it("takes the data out of a page the browser saved as .html", async () => {
    const result = await uploadFiguresAsAdmin(deps(), {
      roles: new File([savedPage(readFixture(ROLES_FIXTURE))], "roles.json.html", { type: "text/html" }),
      pay: new File([savedPage(readFixture(PAY_FIXTURE))], "pay.html", { type: "text/html" }),
    });

    expect(result).toMatchObject({ ok: true, changed: true });
  });

  it("says plainly when a file is a web page without the data", async () => {
    const result = await uploadFiguresAsAdmin(deps(), {
      roles: file("<!DOCTYPE html><html><body><h1>Forbidden</h1></body></html>"),
      pay: file(readFixture(PAY_FIXTURE)),
    });

    expect(result).toMatchObject({ ok: false, error: expect.stringContaining("roles.json doesn't hold the data") });
    expect(await newestFiles(handle.db)).toEqual([]);
  });
});

describe("unwrapSavedPage (TRD-12)", () => {
  it("leaves a file saved as it was served exactly as it is, so it matches a download", () => {
    const raw = readFixture(ROLES_FIXTURE);
    expect(unwrapSavedPage(raw)).toBe(raw);
  });

  it("takes the box that holds data when a browser added its own boxes", () => {
    const page = `<html><body><pre class="line-numbers">1\n2</pre><pre>{"a":1}</pre></body></html>`;
    expect(unwrapSavedPage(page)).toBe('{"a":1}');
  });

  it("decodes the page's escapes", () => {
    expect(unwrapSavedPage('<pre>{"a":"&lt;b&gt; &amp; &#39;c&#x27; &quot;d&quot;"}</pre>')).toBe(`{"a":"<b> & 'c' \"d\""}`);
  });
});
