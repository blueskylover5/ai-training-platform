import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { currentUser } from "@/accounts/current";
import { siteConfig } from "@/config";
import { heroVideos } from "@/content/landing";
import { demoExperts, type DemoExpert } from "@/experts/demo";
import { Ambient } from "../_components/ambient";
import { buttonSize, ghostButton, lightButton, quietButton } from "../_components/buttons";
import { PlatformIcon } from "../_components/expert-avatar";
import { HeroVideo } from "../_components/hero-video";
import { delay, liftCard } from "../_components/motion";
import { pageWidth } from "../_components/page-width";
import { heroLede, heroTitle, sectionTitle } from "../_components/typography";

export const metadata: Metadata = {
  title: `Chat with AI training experts · ${siteConfig.shortName}`,
  description: "One expert for each of 50 AI training platforms. Find yours and chat one-to-one. Free.",
};

/**
 * The Experts page (EXP-13, owner's request of 30 November 2026): a short introduction, then one
 * expert for each AI training platform, all on this page, A to Z. Each card's Chat button opens a
 * one-to-one chat (CHT-01), which needs an account.
 */
export default function ExpertsPage() {
  const experts = demoExperts();
  return (
    <main className="flex-1">
      <Hero platformCount={experts.length} />
      <section aria-labelledby="experts-heading" className="relative isolate overflow-hidden py-12 sm:py-16">
        <Ambient />
        <div className={pageWidth}>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 id="experts-heading" className={sectionTitle}>
              One expert for each platform
            </h2>
            <p className="text-sm text-ink-3">{experts.length} platforms, A to Z · demo profiles</p>
          </div>
          <ul role="list" className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {experts.map((expert) => (
              <ExpertCard key={expert.slug} expert={expert} />
            ))}
          </ul>
          <Rules />
        </div>
      </section>
    </main>
  );
}

function Hero({ platformCount }: { platformCount: number }) {
  return (
    // Over a background video (owner's request, 1 December 2026).
    <section className="relative isolate overflow-hidden text-white">
      <HeroVideo video={heroVideos.experts} />
      <div className={`${pageWidth} py-20 sm:py-24`}>
        <p className="enter inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm font-medium text-white/85 ring-1 ring-white/20 backdrop-blur-sm">
          <span aria-hidden="true" className="relative flex size-1.5">
            <span className="absolute inset-0 animate-ping rounded-full bg-accent opacity-70 motion-reduce:hidden" />
            <span className="relative size-1.5 rounded-full bg-accent" />
          </span>
          One-to-one chat · Free
        </p>
        <h1 className={`${heroTitle} enter mt-5 max-w-4xl`} style={delay(1)}>Chat with an expert on your AI training platform</h1>
        <p className={`${heroLede} enter mt-6 max-w-3xl`} style={delay(2)}>
          Every platform works differently. Each of these {platformCount} platforms has its own expert: find yours and
          message them directly about getting accepted, preparing for assessments, finding work or getting paid.
        </p>
        <ol className="mt-10 grid max-w-4xl grid-cols-1 border-t border-white/20 sm:grid-cols-3 sm:border-t-0">
          {["Find your platform", "Meet its expert", "Log in and start chatting"].map((step, i) => (
            <li key={step} style={delay(i + 3)} className="enter flex items-baseline gap-3 border-b border-white/20 py-3 sm:border-t sm:border-b-0 sm:pt-4 sm:pr-6">
              <span className="font-display text-lg leading-none text-accent tabular-nums">{String(i + 1).padStart(2, "0")}</span>
              <span className="text-base font-medium text-white">{step}</span>
            </li>
          ))}
        </ol>
        <div className="enter" style={delay(6)}>
          <Suspense fallback={<div className="mt-8 h-12" />}>
            <HeroAccount />
          </Suspense>
        </div>
        <p style={delay(7)} className="enter mt-10 max-w-3xl border-l-2 border-white/40 pl-4 text-base leading-7 text-white/80">
          <span className="font-semibold text-white">These are demo profiles.</span> The experts below are examples while
          our team of experts gets set up, so replies may be slow for now.
        </p>
      </div>
    </section>
  );
}


/** Signed out: how to start. Signed in: the way to your conversations. */
async function HeroAccount() {
  const user = await currentUser();
  if (user) {
    return (
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Link href="/messages" className={`${lightButton} ${buttonSize.lg}`}>
          Your messages&nbsp;→
        </Link>
        <p className="text-base text-white/80">Logged in as {user.name}.</p>
      </div>
    );
  }
  return (
    <div className="mt-8 flex flex-wrap items-center gap-3">
      <Link href="/signup" className={`${lightButton} ${buttonSize.lg}`}>
        Create a free account
      </Link>
      <Link href="/login" className={`${ghostButton} ${buttonSize.lg}`}>
        Log in
      </Link>
    </div>
  );
}

function ExpertCard({ expert }: { expert: DemoExpert }) {
  return (
    <li id={expert.slug} className="reveal flex scroll-mt-6">
      <div className={`group flex w-full flex-col rounded-2xl border border-line bg-surface/90 p-5 backdrop-blur-sm ${liftCard}`}>
      <div className="flex items-start gap-3">
        <PlatformIcon platform={expert.platform} tone={expert.tone} />
        <div className="min-w-0 flex-1">
          <h3 className="text-lg leading-6 font-semibold text-balance text-ink [overflow-wrap:anywhere]">{expert.platform.name}</h3>
          <p className="mt-1 text-sm leading-5 text-ink-2">Platform expert</p>
        </div>
      </div>
      {/* No time zone (owner's request, 1 December 2026), and no Demo tag, specialty or "Can help with" list (23 December 2026). */}
      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        <dt className="text-ink-3">Speaks</dt>
        <dd className="text-ink-2">{expert.languages.join(", ")}</dd>
      </dl>
      <div className="mt-auto pt-5">
        <Link
          href={`/chat/${expert.slug}`}
          prefetch={false}
          className={`${quietButton} ${buttonSize.md} w-full`}
        >
          <svg aria-hidden="true" viewBox="0 0 20 20" className="size-[1.125rem]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
            <path d="M10 3.25c3.9 0 7 2.55 7 5.75s-3.1 5.75-7 5.75c-.75 0-1.5-.1-2.2-.27L4.25 15.9l1-2.8C4 12 3 10.6 3 9c0-3.2 3.1-5.75 7-5.75z" />
          </svg>
          Chat with the expert
          <span className="sr-only"> for {expert.platform.name}</span>
        </Link>
      </div>
      </div>
    </li>
  );
}

/** The community rules, shortened (Appendix A, EXP-12). */
function Rules() {
  return (
    <aside aria-labelledby="rules-heading" className="reveal mt-12 rounded-3xl border border-line bg-tint p-6 sm:p-8">
      <h2 id="rules-heading" className="text-lg font-semibold text-ink">
        How our experts help
      </h2>
      <ul className="mt-3 flex list-disc flex-col gap-2 pl-5 text-base leading-7 text-ink-2">
        <li>Experts share their experience: how to get accepted, which skills matter, how to work well and avoid scams.</li>
        <li>They never ask for your platform login, your password or money.</li>
        <li>
          They don&apos;t help with the content of a specific task or give assessment answers. Please don&apos;t share
          anything your platform treats as confidential.
        </li>
      </ul>
    </aside>
  );
}
