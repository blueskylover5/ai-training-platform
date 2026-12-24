import type { Metadata } from "next";
import { DM_Sans, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { siteConfig, visitConfig } from "@/config";
import { AccountMenuItems, AccountNav, AccountNavFallback } from "./_components/account-nav";
import { HeaderMenu } from "./_components/header-menu";
import { Logo } from "./_components/logo";
import { MainNav, NavLinks } from "./_components/main-nav";
import { pageWidth } from "./_components/page-width";
import { SiteFooter } from "./_components/site-footer";
import { VisitTracker } from "./_components/visit-tracker";
import "./globals.css";

/**
 * One geometric sans for headlines and text (template style, owner's request of 24 December 2026):
 * heavy for headlines, light for the words a headline sets thin. Replaces Geist and Newsreader.
 */
const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin", "latin-ext"],
  axes: ["opsz"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  // Links to the site in shared previews and search results use our own domain.
  metadataBase: new URL(siteConfig.url),
  title: `${siteConfig.shortName} · ${siteConfig.name}`,
  description: siteConfig.description,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${dmSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        {/*
          * Template style (owner's request, 24 December 2026): a rounded pill of links on charcoal that
          * stays at the top, so it runs straight into the dark heroes below it. Solid, not frosted: a
          * blur on the header itself would trap the phone menu inside the bar.
          */}
        <header className="sticky top-0 z-40 bg-brand-deep">
          <div className={`${pageWidth} py-3`}>
            <div className="flex h-16 items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] pr-2 pl-4 sm:pl-5 md:gap-7 md:pr-2.5">
              <Link href="/" className="mr-auto transition-opacity hover:no-underline hover:opacity-80">
                <Logo withName onDark />
              </Link>
              <HeaderMenu
                account={
                  // Reads the session, so it streams in; everything else in the header is static (ACC-03).
                  <Suspense fallback={<AccountNavFallback />}>
                    <AccountNav />
                  </Suspense>
                }
                menuExtra={
                  <Suspense fallback={null}>
                    <AccountMenuItems />
                  </Suspense>
                }
              >
                {/* Marking the current page needs its address, which pages such as a chat only have at request time. */}
                <Suspense fallback={<NavLinks pathname={null} />}>
                  <MainNav />
                </Suspense>
              </HeaderMenu>
            </div>
          </div>
        </header>
        {children}
        {/* A footer again (owner's choice, 24 December 2026; there was none from 19 November). The data credit stays with the figures (TRD-04). */}
        <SiteFooter />
        <Suspense fallback={null}>
          <VisitTracker endpoint={visitConfig.endpointPath} />
        </Suspense>
      </body>
    </html>
  );
}
