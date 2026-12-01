import type { Metadata } from "next";
import { Geist, Geist_Mono, Newsreader } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { siteConfig, visitConfig } from "@/config";
import { AccountNav, AccountNavFallback } from "./_components/account-nav";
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
        <header className="border-b border-line bg-page">
          <div className={`${pageWidth} flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-4`}>
            <Link href="/" className="hover:no-underline">
              <Logo withName />
            </Link>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-3 sm:gap-x-6">
              {/* Marking the current page needs its address, which pages such as a chat only have at request time. */}
              <Suspense fallback={<NavLinks pathname={null} />}>
                <MainNav />
              </Suspense>
              {/* Reads the session, so it streams in; everything else in the header is static (ACC-03). */}
              <Suspense fallback={<AccountNavFallback />}>
                <AccountNav />
              </Suspense>
            </div>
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
