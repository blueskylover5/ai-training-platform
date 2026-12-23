"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { primaryButton } from "./buttons";

/**
 * The Best platforms page replaced "Job market" and "Platform guide" on 23 November 2026 (/market redirects there).
 * Experts joined on 30 November 2026 (EXP-13); each platform tab sits under /experts.
 */
const links = [
  { href: "/platforms", label: "Best platforms" },
  { href: "/experts", label: "Experts" },
] as const;

/** Site navigation; marks the page you are on. */
export function MainNav() {
  return <NavLinks pathname={usePathname()} />;
}

/**
 * The links themselves: big rows in the phone menu, a line of links with a sliding underline on wider
 * screens (owner's request, 24 December 2026). With no path (`null`) nothing is marked: the layout
 * shows this while the address of a page that isn't built ahead (such as a chat) is still unknown.
 */
export function NavLinks({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Main" className="flex flex-col gap-1 md:flex-row md:items-center md:gap-7">
      {links.map((link) => {
        const current = pathname !== null && (pathname === link.href || pathname.startsWith(`${link.href}/`));
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={current ? "page" : undefined}
            className={`group relative flex items-center justify-between rounded-2xl px-4 py-3.5 font-display text-2xl font-medium tracking-tight hover:bg-tint hover:no-underline md:rounded-none md:px-0 md:py-1.5 md:font-sans md:text-[0.9375rem] md:tracking-normal md:hover:bg-transparent ${
              current ? "bg-brand-wash text-ink md:bg-transparent" : "text-ink md:text-ink-2 md:hover:text-ink"
            }`}
          >
            {link.label}
            <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5 text-ink-3 md:hidden" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M7.5 4.5L13 10l-5.5 5.5" />
            </svg>
            <span
              aria-hidden="true"
              className={`absolute inset-x-0 bottom-0 hidden h-0.5 origin-left rounded-full bg-brand transition-transform duration-300 ease-out md:block ${
                current ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
              }`}
            />
          </Link>
        );
      })}
      <Link
        href="/contact"
        aria-current={pathname === "/contact" ? "page" : undefined}
        className={`${primaryButton} mt-4 h-12 px-6 text-base shadow-[0_8px_20px_-10px_rgba(11,122,90,0.7)] md:mt-0 md:h-9 md:px-4 md:text-sm ${
          pathname === "/contact" ? "ring-2 ring-brand/30 ring-offset-2 ring-offset-page" : ""
        }`}
      >
        Contact us
      </Link>
    </nav>
  );
}
