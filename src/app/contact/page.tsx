import type { Metadata } from "next";
import { siteConfig } from "@/config";
import { Ambient } from "../_components/ambient";
import { ContactSection } from "./contact-section";

export const metadata: Metadata = {
  title: `Contact us: get help with AI training work · ${siteConfig.shortName}`,
  description:
    "Struggling with AI training, or is something in your field stopping you from earning? Send us a message or chat with us on Telegram or Discord. Free, no sign-in.",
};

/** The Contact us page (CON-01 to CON-06). No market data, so it never reads the trends tables. */
export default function ContactPage() {
  return (
    // The soft grey, with its slowly moving background (24 December 2026), runs down to the bottom of the window.
    <main className="relative isolate flex-1 overflow-hidden bg-tint">
      <Ambient />
      <ContactSection />
    </main>
  );
}
