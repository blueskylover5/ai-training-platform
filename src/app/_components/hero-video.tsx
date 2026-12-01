"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { HeroVideo as HeroVideoFiles } from "@/content/landing";

/**
 * True when the visitor's browser asks to save data. Assumed on the server, so nothing loads or
 * moves before the page is ready.
 */
function useSaveData(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => (navigator as { connection?: { saveData?: boolean } }).connection?.saveData === true,
    () => true,
  );
}

/**
 * A hero's background video (owner's request, 1 December 2026): muted, looping, behind a dark layer
 * that keeps the white headline readable. Phones get a lighter copy. It plays for everyone, also when
 * the device asks for less motion (owner's decision, 1 December 2026: Windows with "Show animations"
 * off asks for that, and the video then never played); the pause button in the corner stops it.
 * Only visitors whose browser asks to save data see its still picture instead.
 * The hero around it needs `relative isolate overflow-hidden`.
 */
export function HeroVideo({ video }: { video: HeroVideoFiles }) {
  const ref = useRef<HTMLVideoElement>(null);
  const saveData = useSaveData();
  const [paused, setPaused] = useState(false);
  const playing = !saveData && !paused;

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    // Autoplay can still be refused (a battery saver, for example); the still picture then stays.
    if (playing) element.play().catch(() => {});
    else element.pause();
  }, [playing]);

  return (
    <>
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-brand-deep">
        <video
          ref={ref}
          muted
          loop
          playsInline
          preload={saveData ? "none" : "auto"}
          poster={video.poster}
          className="size-full object-cover"
        >
          <source src={video.srcSmall} type="video/mp4" media="(max-width: 640px)" />
          <source src={video.src} type="video/mp4" />
        </video>
        {/* Darkest where the text is: about 75% everywhere on phones, from 85% on the left to 30% on the right on wider screens. */}
        <div className="absolute inset-0 bg-[#0b1210]/75 sm:bg-transparent sm:bg-linear-to-r sm:from-[#0b1210]/85 sm:via-[#0b1210]/65 sm:to-[#0b1210]/30" />
      </div>
      {!saveData && (
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-pressed={paused}
          className="absolute right-4 bottom-4 z-10 inline-flex size-10 items-center justify-center rounded-full bg-black/35 text-white ring-1 ring-white/30 backdrop-blur-sm hover:bg-black/55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:right-6 sm:bottom-6"
        >
          <span className="sr-only">{paused ? "Play the background video" : "Pause the background video"}</span>
          <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4" fill="currentColor">
            {paused ? <path d="M6 4.5v11l9-5.5z" /> : <path d="M5.5 4h3v12h-3zM11.5 4h3v12h-3z" />}
          </svg>
        </button>
      )}
    </>
  );
}
