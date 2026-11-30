import type { Metadata } from "next";
import { siteConfig } from "@/config";
import { expertPlatforms } from "@/experts/demo";
import { ExpertsView } from "./experts-view";

export const metadata: Metadata = {
  title: `Chat with AI training experts · ${siteConfig.shortName}`,
  description: "Pick your AI training platform and chat one-to-one with an expert who knows it. Free.",
};

/** The Experts page opens on the first platform's tab. */
export default function ExpertsPage() {
  return <ExpertsView platform={expertPlatforms[0]} />;
}
