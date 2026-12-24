import Link from "next/link";
import { contactConfig, siteConfig } from "@/config";
import { contactChannels } from "@/contact/channels";
import { DiscordIcon, TelegramIcon } from "./brand-icons";
import { Logo } from "./logo";
import { pageWidth } from "./page-width";

const pages = [
  { href: "/", label: "Home" },
  { href: "/platforms", label: "Best platforms" },
  { href: "/experts", label: "Experts" },
  { href: "/contact", label: "Contact us" },
] as const;

const footerLink = "text-[0.9375rem] text-white/70 transition-colors hover:text-white hover:no-underline";

/**
 * The footer (owner's choice, 24 December 2026, with the template style; the site had none from
 * 19 November 2026): what ATRE is, the pages, the ways to get help, and the platform disclaimer.
 * Charcoal with the template's contour lines. No market data here, so no data credit (TRD-04).
 */
export function SiteFooter() {
  const { telegram, discord } = contactChannels(contactConfig);
  return (
    <footer className="backdrop-dark glow-left relative isolate overflow-hidden text-white">
      <div className={`${pageWidth} grid grid-cols-1 gap-10 py-14 sm:grid-cols-2 sm:py-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,3fr)_minmax(0,4fr)] lg:gap-14`}>
        <div className="sm:col-span-2 lg:col-span-1">
          <Link href="/" className="inline-flex transition-opacity hover:no-underline hover:opacity-80">
            <Logo withName onDark />
          </Link>
          <p className="mt-5 max-w-sm text-[0.9375rem] leading-7 text-white/65">{siteConfig.description}</p>
          {(telegram || discord) && (
            <ul role="list" className="mt-6 flex gap-3">
              {telegram && (
                <li>
                  <a
                    href={telegram.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex size-11 items-center justify-center rounded-full border border-white/15 bg-white/5 transition-colors hover:border-accent hover:bg-white/10"
                  >
                    <TelegramIcon className="size-5" />
                    <span className="sr-only">Message us on Telegram</span>
                  </a>
                </li>
              )}
              {discord && (
                <li>
                  <a
                    href={discord.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex size-11 items-center justify-center rounded-full border border-white/15 bg-white/5 transition-colors hover:border-accent hover:bg-white/10"
                  >
                    <DiscordIcon className="size-5" color="#ffffff" />
                    <span className="sr-only">Join our Discord server</span>
                  </a>
                </li>
              )}
            </ul>
          )}
        </div>

        <nav aria-labelledby="footer-pages">
          <FooterHeading id="footer-pages">Pages</FooterHeading>
          <ul role="list" className="mt-5 flex flex-col gap-3">
            {pages.map((page) => (
              <li key={page.href}>
                <Link href={page.href} className={footerLink}>
                  {page.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-labelledby="footer-help">
          <FooterHeading id="footer-help">Get help</FooterHeading>
          <ul role="list" className="mt-5 flex flex-col gap-3">
            <li>
              <Link href="/contact" className={footerLink}>
                Tell us where you&apos;re stuck
              </Link>
            </li>
            <li>
              <Link href="/experts" className={footerLink}>
                Chat with a platform expert
              </Link>
            </li>
            {telegram && (
              <li>
                <a href={telegram.href} target="_blank" rel="noopener noreferrer" className={footerLink}>
                  Message us on Telegram
                </a>
              </li>
            )}
            {discord && (
              <li>
                <a href={discord.href} target="_blank" rel="noopener noreferrer" className={footerLink}>
                  Join our Discord server
                </a>
              </li>
            )}
            <li>
              <Link href="/signup" className={footerLink}>
                Create a free account
              </Link>
            </li>
          </ul>
        </nav>
      </div>

      <div className="border-t border-white/10">
        <div className={`${pageWidth} flex flex-col gap-2 py-6 text-sm text-white/50 sm:flex-row sm:items-center sm:justify-between sm:gap-8`}>
          <p>
            © {siteConfig.shortName} · {siteConfig.name}
          </p>
          <p className="max-w-xl sm:text-right">
            Names and logos of AI training platforms belong to their owners. We are not affiliated with any of them.
          </p>
        </div>
      </div>
    </footer>
  );
}

/** A column's small orange title, with the template's short line under it. */
function FooterHeading({ id, children }: { id: string; children: string }) {
  return (
    <h2 id={id} className="text-sm font-bold tracking-[0.18em] text-accent uppercase">
      {children}
      <span aria-hidden="true" className="mt-3 block h-0.5 w-8 rounded-full bg-accent/70" />
    </h2>
  );
}
