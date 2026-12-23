import type { CSSProperties } from "react";

/*
 * Shared motion classes (owner's request, 24 December 2026). Entrances and the scroll reveal are
 * in globals.css (`.enter`, `.reveal`); these are the hover and press effects.
 */

/** A card that rises a little and casts a soft shadow when pointed at. */
export const liftCard =
  "transition-[transform,box-shadow,border-color] duration-300 ease-out hover:-translate-y-1 hover:border-line-strong hover:shadow-[0_18px_40px_-18px_rgba(17,22,20,0.25)] motion-reduce:hover:translate-y-0";

/** A button that gives a little when pressed. */
export const pressable = "transition-transform duration-150 active:scale-[0.97]";

/** `--delay` for the n-th item of a staggered entrance. */
export const delay = (n: number, stepMs = 110) => ({ "--delay": `${n * stepMs}ms` }) as CSSProperties;
