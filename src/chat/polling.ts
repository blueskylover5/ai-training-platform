/*
 * When open pages check for new messages (CHT-02, CHT-07, CHT-09, ADR 0012). The database (Neon's
 * free plan) sleeps 5 minutes after its last query and counts the time it is awake against a monthly
 * allowance, so a page that checks every few seconds keeps it awake for as long as the page is open,
 * even forgotten in a background tab. Pages therefore check often only while someone is using them.
 * A page in a background tab, or one nobody has touched for a while, waits long enough between
 * checks for the database to fall asleep, and checks at once when the person comes back.
 *
 * No browser APIs here, so the timing can be tested on its own.
 */

export interface PollTiming {
  /** Between checks while someone is using the page. */
  activeMs: number;
  /** A page in front that nobody has clicked, typed, scrolled or moved the mouse on for this long is away. */
  idleAfterMs: number;
  /** The first wait once the page is away; each wait after that is twice as long... */
  awayFirstMs: number;
  /** ...up to this. */
  awayMaxMs: number;
}

/** The wait before the next check while away, after `checks` checks made while away. */
export const awayWait = (checks: number, timing: PollTiming): number =>
  Math.min(timing.awayFirstMs * 2 ** checks, timing.awayMaxMs);

export interface Poller {
  /** Checks at once, unless a check is running: a chat read something, or the tab came to the front. */
  now(): void;
  /** Checks at once if the page was away and someone is using it again. Cheap, so it can run on every mouse move. */
  wake(): void;
  stop(): void;
}

/**
 * Calls `check` every `activeMs` while `inUse()` says someone is using the page. Once nobody is, it
 * waits `awayFirstMs` before the next check, then twice as long each time, up to `awayMaxMs`.
 * `check` returns false to stop for good (logged out, conversation deleted).
 */
export function startPolling(check: () => Promise<boolean | void>, timing: PollTiming, inUse: () => boolean): Poller {
  let stopped = false;
  let running = false;
  let away = false;
  let awayChecks = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const schedule = () => {
    clearTimeout(timer);
    if (!stopped) timer = setTimeout(run, away ? awayWait(awayChecks, timing) : timing.activeMs);
  };

  async function run() {
    if (stopped || running) return;
    clearTimeout(timer);
    if (inUse()) {
      away = false;
      awayChecks = 0;
    } else if (!away) {
      // Nobody has used the page since the last check: the first away check comes a full wait later.
      away = true;
      awayChecks = 0;
      schedule();
      return;
    }
    running = true;
    try {
      if ((await check()) === false) stopped = true;
    } catch {
      // Offline for a moment: the next check tries again.
    } finally {
      running = false;
      if (away) {
        // The person may have come back while the check ran.
        if (inUse()) {
          away = false;
          awayChecks = 0;
        } else awayChecks += 1;
      }
      schedule();
    }
  }

  schedule();
  return {
    now: () => void run(),
    wake: () => {
      if (away && !running && inUse()) void run();
    },
    stop: () => {
      stopped = true;
      clearTimeout(timer);
    },
  };
}
