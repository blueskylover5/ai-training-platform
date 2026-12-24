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
 *
 * `framed` (template style, 24 December 2026): the video in a rounded frame of its own instead of
 * behind the whole hero, with no dark layer; size and place it with `className`, and choose which
 * part of the picture to keep with `position` (CSS object-position).
 */
export function HeroVideo({
  video,
  framed = false,
  className = "",
  position,
}: {
  video: HeroVideoFiles;
  framed?: boolean;
  className?: string;
  position?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const saveData = useSaveData();

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    // Autoplay can still be refused (a battery saver, for example); the still picture then stays.
    if (!saveData) element.play().catch(() => {});
    else element.pause();
  }, [saveData]);

  const player = (
    <video
      ref={ref}
      muted
      loop
      playsInline
      preload={saveData ? "none" : "auto"}
      poster={video.poster}
      className="size-full object-cover"
      style={position ? { objectPosition: position } : undefined}
    >
      <source src={video.srcSmall} type="video/mp4" media="(max-width: 640px)" />
      <source src={video.src} type="video/mp4" />
    </video>
  );

  if (framed) {
    return (
      <div aria-hidden="true" className={`relative overflow-hidden bg-brand-deep ${className}`}>
        {player}
        {/* A soft shade at the foot, so cards laid over the frame stand out. */}
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-brand-deep/60 to-transparent" />
      </div>
    );
  }

  return (
    <div aria-hidden="true" className={`absolute inset-0 -z-10 overflow-hidden bg-brand-deep ${className}`}>
      {player}
      {/* Charcoal, darkest where the text is: about 80% everywhere on phones, from 90% on the left to 40% on the right on wider screens. */}
      <div className="absolute inset-0 bg-brand-deep/80 sm:bg-transparent sm:bg-linear-to-r sm:from-brand-deep/90 sm:via-brand-deep/70 sm:to-brand-deep/40" />
      {/* The template's warm orange glow and faint contour lines over it (24 December 2026). */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_50%_70%_at_90%_80%,rgba(251,169,30,0.32),transparent_70%)]" />
      <div className="absolute inset-0 bg-[url(/images/decor/contour.svg)] bg-cover bg-center" />
    </div>
  );
}
