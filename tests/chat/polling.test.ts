import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pollTiming } from "@/chat/poll-timing";
import { awayWait, startPolling, type Poller, type PollTiming } from "@/chat/polling";
import { chatConfig } from "@/config";

/*
 * When open pages check for new messages (CHT-02, CHT-07, CHT-09, ADR 0012): often while someone is
 * using the page, rarely while it is away, so the database can sleep in between.
 */

const minute = 60_000;
const timing: PollTiming = { activeMs: 5_000, idleAfterMs: 10 * minute, awayFirstMs: 15 * minute, awayMaxMs: 60 * minute };

let inUse = true;
let checks = 0;
let poller: Poller | undefined;

const start = (check: () => Promise<boolean | void> = async () => void checks++) => {
  poller = startPolling(check, timing, () => inUse);
  return poller;
};

beforeEach(() => {
  vi.useFakeTimers();
  inUse = true;
  checks = 0;
});

afterEach(() => {
  poller?.stop();
  poller = undefined;
  vi.useRealTimers();
});

describe("awayWait (ADR 0012)", () => {
  it("doubles from the first wait up to the longest", () => {
    expect([0, 1, 2, 3, 10].map((n) => awayWait(n, timing) / minute)).toEqual([15, 30, 60, 60, 60]);
  });
});

describe("startPolling (CHT-07, ADR 0012)", () => {
  it("checks every few seconds while someone is using the page", async () => {
    start();
    await vi.advanceTimersByTimeAsync(4_999);
    expect(checks).toBe(0);
    await vi.advanceTimersByTimeAsync(1);
    expect(checks).toBe(1);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(checks).toBe(13);
  });

  it("once away, waits 15 minutes, then 30, then once an hour", async () => {
    start();
    await vi.advanceTimersByTimeAsync(5_000);
    expect(checks).toBe(1);

    inUse = false;
    await vi.advanceTimersByTimeAsync(5_000); // the next tick sees nobody there and doesn't check
    expect(checks).toBe(1);
    await vi.advanceTimersByTimeAsync(15 * minute - 1);
    expect(checks).toBe(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(checks).toBe(2);
    await vi.advanceTimersByTimeAsync(30 * minute);
    expect(checks).toBe(3);
    await vi.advanceTimersByTimeAsync(60 * minute);
    expect(checks).toBe(4);
    await vi.advanceTimersByTimeAsync(60 * minute);
    expect(checks).toBe(5);
  });

  it("a forgotten tab checks about once an hour, so the database sleeps most of the day", async () => {
    inUse = false;
    start();
    await vi.advanceTimersByTimeAsync(24 * 60 * minute);
    // 15 min, 30 min, then hourly: 25 checks in a day instead of 2,880 at one every 30 seconds.
    expect(checks).toBeLessThanOrEqual(25);
  });

  it("checks at once when the person comes back, then every few seconds again", async () => {
    const p = start();
    inUse = false;
    await vi.advanceTimersByTimeAsync(20 * minute);
    expect(checks).toBe(1);

    inUse = true;
    p.wake();
    await vi.advanceTimersByTimeAsync(0);
    expect(checks).toBe(2);
    await vi.advanceTimersByTimeAsync(5_000);
    expect(checks).toBe(3);
  });

  it("ignores signs of use while the page is already in use", async () => {
    const p = start();
    for (let i = 0; i < 50; i++) p.wake();
    await vi.advanceTimersByTimeAsync(4_000);
    expect(checks).toBe(0);
  });

  it("checks at once on request, and never runs two checks at the same time", async () => {
    let release: () => void = () => {};
    let running = 0;
    let most = 0;
    const p = start(async () => {
      checks++;
      running++;
      most = Math.max(most, running);
      await new Promise<void>((resolve) => (release = resolve));
      running--;
    });
    p.now();
    p.now();
    await vi.advanceTimersByTimeAsync(0);
    expect(checks).toBe(1);
    release();
    await vi.advanceTimersByTimeAsync(0);
    p.now();
    await vi.advanceTimersByTimeAsync(0);
    expect(checks).toBe(2);
    expect(most).toBe(1);
    release();
  });

  it("stops for good when the check says so (logged out)", async () => {
    start(async () => {
      checks++;
      return false;
    });
    await vi.advanceTimersByTimeAsync(60_000);
    expect(checks).toBe(1);
  });

  it("keeps going after a failed check", async () => {
    start(async () => {
      checks++;
      throw new Error("offline");
    });
    await vi.advanceTimersByTimeAsync(15_000);
    expect(checks).toBe(3);
  });

  it("stops when the page closes", async () => {
    const p = start();
    p.stop();
    p.now();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(checks).toBe(0);
  });
});

describe("chat timing settings (ADR 0012)", () => {
  it("passes the configured waits to the browser", () => {
    expect(pollTiming(chatConfig.pollMs)).toEqual({
      activeMs: chatConfig.pollMs,
      idleAfterMs: chatConfig.away.idleAfterMs,
      awayFirstMs: chatConfig.away.firstCheckMs,
      awayMaxMs: chatConfig.away.maxCheckMs,
    });
  });

  it("leaves the database time to sleep between away checks (it sleeps 5 minutes after the last one)", () => {
    const neonSleepsAfterMs = 5 * minute;
    expect(chatConfig.away.firstCheckMs).toBeGreaterThanOrEqual(3 * neonSleepsAfterMs);
    expect(chatConfig.away.maxCheckMs).toBeGreaterThanOrEqual(chatConfig.away.firstCheckMs);
    expect(chatConfig.away.idleAfterMs).toBeGreaterThan(chatConfig.pollMs);
  });
});
