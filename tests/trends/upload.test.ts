import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { trendsConfig } from "../../src/config";
import type { DbHandle } from "../../src/db/client";
import { trendSnapshots, trendTotals } from "../../src/db/schema";
import { MemoryRawStore } from "../../src/trends/raw-store";
import { importUploadedFiles, newestFiles, uploadFiguresAsAdmin, type UploadAsAdminDeps } from "../../src/trends/upload";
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

  it("asks for both files", async () => {
    expect(await uploadFiguresAsAdmin(deps(), { roles: file(readFixture(ROLES_FIXTURE)), pay: null })).toEqual({
      ok: false,
      error: "Choose the pay.json file you saved.",
    });
    expect(await uploadFiguresAsAdmin(deps(), { roles: "roles.json", pay: file(readFixture(PAY_FIXTURE)) })).toMatchObject({ ok: false });
  });

  it("refuses a file far larger than the real one", async () => {
    const result = await uploadFiguresAsAdmin(
      { ...deps(), maxBytesPerFile: 100 },
      { roles: file(readFixture(ROLES_FIXTURE)), pay: file(readFixture(PAY_FIXTURE)) },
    );

    expect(result).toMatchObject({ ok: false, error: expect.stringContaining("roles.json is larger than") });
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
});
