import { chatConfig } from "../config";
import type { PollTiming } from "./polling";

/**
 * How often a live page checks for changes (ADR 0012), given how often it checks while someone is
 * using it. Server components pass this to the browser, so the configuration itself stays on the server.
 */
export const pollTiming = (activeMs: number): PollTiming => ({
  activeMs,
  idleAfterMs: chatConfig.away.idleAfterMs,
  awayFirstMs: chatConfig.away.firstCheckMs,
  awayMaxMs: chatConfig.away.maxCheckMs,
});
