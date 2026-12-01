import Link from "next/link";
import { buttonSize, lightButton, primaryButton } from "./buttons";

/**
 * The call to action in the heroes of the home page and the Best platforms page (owner's request,
 * 19 November 2026): one button to Contact us. The Telegram and Discord buttons are on
 * Contact us only (owner's request), and Contact us itself has no hero button: its form and chat
 * buttons are right there. `onDark` for a hero's dark background video.
 */
export function HeroCta({ onDark = false, className = "" }: { onDark?: boolean; className?: string }) {
  return (
    <div className={`flex ${className}`}>
      <Link href="/contact" className={`${onDark ? lightButton : primaryButton} ${buttonSize.lg} w-full sm:w-auto`}>
        {/* A no-break space keeps the arrow with its word on narrow screens. */}
        Tell us where you&apos;re stuck&nbsp;→
      </Link>
    </div>
  );
}
