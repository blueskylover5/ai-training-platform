"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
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
 * off asks for that, and the video then never played). There is no play or pause button (owner's
 * request, 1 December 2026). Only visitors whose browser asks to save data see its still picture
 * instead. The hero around it needs `relative isolate overflow-hidden`.
 */
export function HeroVideo({ video }: { video: HeroVideoFiles }) {
  const ref = useRef<HTMLVideoElement>(null);
  const saveData = useSaveData();

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    // Autoplay can still be refused (a battery saver, for example); the still picture then stays.
    if (!saveData) element.play().catch(() => {});
    else element.pause();
  }, [saveData]);

  return (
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
  );
}
