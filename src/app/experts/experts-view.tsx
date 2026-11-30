import Link from "next/link";
import { Suspense } from "react";
import { currentUser } from "@/accounts/current";
import { expertsConfig } from "@/config";
import { expertPlatforms, expertsOn, type DemoExpert, type ExpertPlatform } from "@/experts/demo";
import { DemoTag, ExpertAvatar, PlatformBadge } from "../_components/expert-avatar";
import { pageWidth } from "../_components/page-width";

/**
 * The Experts page (EXP-13, owner's request of 30 November 2026): a short introduction, then one
 * tab per AI training platform with its experts as cards. Each card's Chat button opens a
 * one-to-one chat (CHT-01), which needs an account.
 */
export function ExpertsView({ platform }: { platform: ExpertPlatform }) {
  const experts = expertsOn(platform.slug);
  return (
    <main className="flex-1">
      <Hero />
      <section aria-labelledby="experts-heading" className="py-12 sm:py-16">
        <div className={pageWidth}>
          <h2 id="experts-heading" className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Choose your platform
          </h2>
          <PlatformTabs selected={platform.slug} />
          <div className="mt-10 flex flex-wrap items-end justify-between gap-3">
            <h3 className="flex items-center gap-3 text-xl font-semibold text-ink">
              <PlatformBadge platform={platform} eager />
              {platform.name} experts
            </h3>
            <p className="text-base text-ink-2">
              {experts.length} demo profiles · up to {expertsConfig.perPlatform} per platform
            </p>
          </div>
          <ul role="list" className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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

function Hero() {
  return (
    <section className="border-b border-line bg-linear-to-b from-brand-wash to-page">
      <div className={`${pageWidth} py-14 sm:py-20`}>
        <p className="inline-flex items-center gap-2 rounded-full bg-surface px-4 py-1.5 text-sm font-semibold text-brand-ink ring-1 ring-brand-soft">
          One-to-one chat · Free
        </p>
        <h1 className="mt-6 max-w-4xl text-4xl leading-[1.1] font-bold tracking-tight text-balance text-ink sm:text-5xl lg:text-6xl">
          Chat with experts on your AI training platform
        </h1>
        <p className="mt-6 max-w-3xl text-lg leading-8 text-ink-2 sm:text-xl sm:leading-9">
          Every platform works differently. Pick yours, choose an expert who knows it, and message them directly about
          getting accepted, preparing for assessments, finding work or getting paid.
        </p>
        <ol className="mt-8 grid max-w-4xl grid-cols-1 gap-3 sm:grid-cols-3">
          {["Pick your platform", "Choose an expert", "Log in and start chatting"].map((step, i) => (
            <li key={step} className="flex items-center gap-3 rounded-2xl bg-surface px-4 py-3 ring-1 ring-line">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">
                {i + 1}
              </span>
              <span className="text-base font-medium text-ink">{step}</span>
            </li>
          ))}
        </ol>
        <Suspense fallback={<div className="mt-8 h-12" />}>
          <HeroAccount />
        </Suspense>
        <p className="mt-8 max-w-3xl rounded-xl border border-line bg-surface px-5 py-4 text-base leading-7 text-ink-2">
          <span className="font-semibold text-ink">These are demo profiles.</span> The experts below are examples while
          our team of experts gets set up, so replies may be slow for now.
        </p>
      </div>
    </section>
  );
}

const primaryButton =
  "inline-flex items-center rounded-full bg-brand px-6 py-3 text-base font-semibold text-white hover:no-underline hover:opacity-90";
const secondaryButton =
  "inline-flex items-center rounded-full border border-line-strong bg-surface px-6 py-3 text-base font-semibold text-ink hover:border-ink hover:no-underline";

/** Signed out: how to start. Signed in: the way to your conversations. */
async function HeroAccount() {
  const user = await currentUser();
  if (user) {
    return (
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Link href="/messages" className={primaryButton}>
          Your messages →
        </Link>
        <p className="text-base text-ink-2">Logged in as {user.name}.</p>
      </div>
    );
  }
  return (
    <div className="mt-8 flex flex-wrap items-center gap-3">
      <Link href="/signup" className={primaryButton}>
        Create a free account
      </Link>
      <Link href="/login" className={secondaryButton}>
        Log in
      </Link>
    </div>
  );
}

function PlatformTabs({ selected }: { selected: string }) {
  return (
    <nav aria-label="Platforms" className="mt-5">
      <ul role="list" className="flex flex-wrap gap-2">
        {expertPlatforms.map((p) => {
          const current = p.slug === selected;
          return (
            <li key={p.slug}>
              <Link
                href={`/experts/${p.slug}`}
                scroll={false}
                aria-current={current ? "page" : undefined}
                className={`flex items-center gap-2 rounded-full py-1.5 pr-4 pl-1.5 text-base font-semibold hover:no-underline ${
                  current ? "bg-brand text-white" : "bg-surface text-ink ring-1 ring-line-strong hover:ring-ink"
                }`}
              >
                <PlatformBadge platform={p} eager />
                {p.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function ExpertCard({ expert }: { expert: DemoExpert }) {
  const first = expert.name.split(" ")[0];
  return (
    <li className="flex flex-col rounded-2xl border border-line bg-surface p-5 shadow-xs">
      <div className="flex items-start gap-3">
        <ExpertAvatar expert={expert} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-semibold text-ink">{expert.name}</p>
          <p className="text-sm leading-5 text-ink-2">{expert.specialty}</p>
        </div>
        <DemoTag />
      </div>
      <p className="mt-4 text-sm font-medium text-ink">Can help with</p>
      <ul role="list" className="mt-2 flex flex-wrap gap-1.5">
        {expert.helpsWith.map((tag) => (
          <li key={tag} className="rounded-full bg-brand-wash px-2.5 py-1 text-xs font-medium text-brand-ink">
            {tag}
          </li>
        ))}
      </ul>
      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        <dt className="text-ink-3">Speaks</dt>
        <dd className="text-ink-2">{expert.languages.join(", ")}</dd>
        <dt className="text-ink-3">Time zone</dt>
        <dd className="text-ink-2">{expert.timeZone}</dd>
      </dl>
      <div className="mt-auto pt-5">
        <Link
          href={`/chat/${expert.slug}`}
          prefetch={false}
          className="flex h-11 w-full items-center justify-center rounded-full bg-brand text-base font-semibold text-white hover:no-underline hover:opacity-90"
        >
          Chat with {first}
        </Link>
      </div>
    </li>
  );
}

/** The community rules, shortened (Appendix A, EXP-12). */
function Rules() {
  return (
    <aside aria-labelledby="rules-heading" className="mt-12 rounded-2xl bg-tint p-6 sm:p-8">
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
