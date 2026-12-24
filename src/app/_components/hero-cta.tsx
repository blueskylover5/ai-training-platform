import Link from "next/link";
import { ArrowCircle } from "./arrow-circle";
import { buttonSize, primaryButton } from "./buttons";

/**
 * The call to action in the heroes of the home page and the Best platforms page (owner's request,
 * 19 November 2026): one button to Contact us. The Telegram and Discord buttons are on
 * Contact us only (owner's request), and Contact us itself has no hero button: its form and chat
 * buttons are right there. Template style (24 December 2026): the orange pill with a dark round
 * arrow, on light and dark backgrounds alike.
 */
export function HeroCta({ className = "" }: { className?: string }) {
  return (
    <div className={`flex ${className}`}>
      <Link href="/contact" className={`group ${primaryButton} ${buttonSize.arrow} w-full justify-between sm:w-auto`}>
        Tell us where you&apos;re stuck
        <ArrowCircle />
      </Link>
    </div>
  );
}
