import type { Metadata } from "next";
import { Geist, Geist_Mono, Newsreader } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { siteConfig, visitConfig } from "@/config";
import { AccountMenuItems, AccountNav, AccountNavFallback } from "./_components/account-nav";
import { HeaderMenu } from "./_components/header-menu";
import { Logo } from "./_components/logo";
import { MainNav, NavLinks } from "./_components/main-nav";
import { pageWidth } from "./_components/page-width";
import { VisitTracker } from "./_components/visit-tracker";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

/** Headlines (fresh design, 1 December 2026): an editorial serif; the rest of the text stays in Geist. */
const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  style: ["normal", "italic"],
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
    <html lang="en" data-scroll-behavior="smooth" className={`${geistSans.variable} ${geistMono.variable} ${newsreader.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        {/* One slim line that stays at the top, frosted over the page (owner's request, 24 December 2026). */}
        <header className="sticky top-0 z-40 border-b border-line/70">
          {/* The frosted glass is a layer of its own: blur on the header itself would trap the phone menu inside the bar. */}
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-page/80 backdrop-blur-xl backdrop-saturate-150" />
          <div className={`${pageWidth} flex h-16 items-center gap-2 md:gap-7`}>
            <Link href="/" className="mr-auto transition-opacity hover:no-underline hover:opacity-80">
              <Logo withName />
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
        </header>
        {/* No footer, at the owner's request (19 November 2026). The data credit sits with the figures (TRD-04). */}
        {children}
        <Suspense fallback={null}>
          <VisitTracker endpoint={visitConfig.endpointPath} />
        </Suspense>
      </body>
    </html>
  );
}
