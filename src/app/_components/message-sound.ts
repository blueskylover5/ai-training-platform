"use client";

import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";

/*
 * A short chime when a message arrives (CHT-12, owner's request of 2 December 2026): on every page
 * for logged-in members and experts, and on the admin Chats pages. The browser makes the sound itself
 * (two soft notes), so there is no sound file. Each browser can switch it off, and remembers that.
 *
 * Browsers only allow sound once the person has clicked or pressed a key on the page, so a message
 * that arrives before that stays silent. When several tabs are open, only the first to notice a
 * message chimes.
 */

const OFF_KEY = "atre:sound";
/** The newest message number that has chimed, in any tab of this browser. */
const CHIMED_KEY = "atre:sound-last";
const CHANGED = "atre:sound-changed";

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null): void {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Storage blocked (a private window, for example): the choice lasts for this page only.
  }
}

/** On until this browser switches it off. */
export const soundIsOn = (): boolean => read(OFF_KEY) !== "off";

function subscribe(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === OFF_KEY) onChange();
  };
  window.addEventListener(CHANGED, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGED, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** Whether the chime is on in this browser, kept current across tabs. */
export function useSoundOn(): boolean {
  return useSyncExternalStore(subscribe, soundIsOn, () => true);
}

export function setSoundOn(on: boolean): void {
  write(OFF_KEY, on ? null : "off");
  window.dispatchEvent(new Event(CHANGED));
  // The click that switched it on lets the browser play sound: let it be heard once.
  if (on) playChime();
}

let context: AudioContext | null = null;

function audio(): AudioContext | null {
  if (context) return context;
  const Audio = window.AudioContext ?? (window as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Audio) return null;
  try {
    context = new Audio();
  } catch {
    return null;
  }
  return context;
}

function notes(ctx: AudioContext): void {
  const start = ctx.currentTime + 0.01;
  const volume = ctx.createGain();
  volume.gain.value = 0.16;
  volume.connect(ctx.destination);
  // Two soft notes a fifth apart (A5, then E6), each fading out.
  for (const [frequency, offset] of [
    [880, 0],
    [1318.5, 0.12],
  ]) {
    const tone = ctx.createOscillator();
    const fade = ctx.createGain();
    tone.type = "sine";
    tone.frequency.value = frequency;
    fade.gain.setValueAtTime(0.0001, start + offset);
    fade.gain.exponentialRampToValueAtTime(1, start + offset + 0.015);
    fade.gain.exponentialRampToValueAtTime(0.0001, start + offset + 0.5);
    tone.connect(fade).connect(volume);
    tone.start(start + offset);
    tone.stop(start + offset + 0.55);
  }
}

/** Plays the chime now if the browser allows sound; never later, when it would no longer make sense. */
export function playChime(): void {
  const ctx = audio();
  if (!ctx) return;
  if (ctx.state === "running") {
    notes(ctx);
    return;
  }
  const asked = Date.now();
  ctx
    .resume()
    .then(() => {
      if (Date.now() - asked < 1_000) notes(ctx);
    })
    .catch(() => {});
}

let watchingForFirstGesture = false;

/** Gets sound ready on the first click or key press, which is when browsers allow it. */
function readyOnFirstGesture(): void {
  if (watchingForFirstGesture) return;
  watchingForFirstGesture = true;
  const ready = () => {
    void audio()?.resume().catch(() => {});
    window.removeEventListener("pointerdown", ready);
    window.removeEventListener("keydown", ready);
  };
  window.addEventListener("pointerdown", ready);
  window.addEventListener("keydown", ready);
}

/**
 * Whether message number `latest` is a new arrival: newer than anything this page has seen, and not
 * already chimed in another tab. Message numbers only ever go up.
 */
export const isNewArrival = (latest: number, seen: number, chimedElsewhere: number): boolean => latest > seen && latest > chimedElsewhere;

/**
 * Chimes when the newest incoming message number goes up. `initial` is the number the page started
 * with, so messages that were already there stay silent. Call the returned function with each number.
 */
export function useArrivalChime(initial: number): (latest: number) => void {
  const seen = useRef(initial);
  useEffect(readyOnFirstGesture, []);
  return useCallback((latest: number) => {
    const chimedElsewhere = Number(read(CHIMED_KEY)) || 0;
    if (isNewArrival(latest, seen.current, chimedElsewhere) && soundIsOn()) {
      write(CHIMED_KEY, String(latest));
      playChime();
    }
    seen.current = Math.max(seen.current, latest);
  }, []);
}
