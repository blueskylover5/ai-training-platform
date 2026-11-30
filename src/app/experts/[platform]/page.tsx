import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { siteConfig } from "@/config";
import { expertPlatforms } from "@/experts/demo";
import { ExpertsView } from "../experts-view";

export function generateStaticParams() {
  return expertPlatforms.map((p) => ({ platform: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/experts/[platform]">): Promise<Metadata> {
  const { platform } = await params;
  const match = expertPlatforms.find((p) => p.slug === platform);
  return {
    title: `${match?.name ?? "AI training"} experts · ${siteConfig.shortName}`,
    description: `Chat one-to-one with experts who know ${match?.name ?? "your AI training platform"}. Free.`,
  };
}

/** One platform's tab on the Experts page (EXP-13). */
export default async function PlatformExpertsPage({ params }: PageProps<"/experts/[platform]">) {
  const { platform } = await params;
  const match = expertPlatforms.find((p) => p.slug === platform);
  if (!match) notFound();
  return <ExpertsView platform={match} />;
}
