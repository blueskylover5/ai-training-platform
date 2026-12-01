import Image from "next/image";
import Link from "next/link";
import { challenges, heroPlatformNames, heroVideos, platforms, type Challenge, type PlatformMark } from "@/content/landing";
import { updateCadence } from "@/trends/present";
import { brandOutlineButton, buttonSize, primaryButton } from "./_components/buttons";
import { HeroCta } from "./_components/hero-cta";
import { HeroVideo } from "./_components/hero-video";
import { pageWidth } from "./_components/page-width";
import { heroLede, heroTitle, lede, panelTitle, sectionTitle } from "./_components/typography";

/*
 * The home page (19 November 2026): ATRE helps people who are stuck on AI training work. Fresh
 * design (1 December 2026), then at the owner's request the same day: a background video in the
 * hero and a photo for each challenge. "What we do" has two buttons: Contact us and the Experts page.
 * Words, photos and videos are listed in src/content/landing.ts.
 */

/** Real situations people bring to us, in the owner's words; the list ends with "…" on purpose. */
const whoFor = [
  <>
    You&apos;ve been invited to the &ldquo;Chiper&rdquo; project on AfterQuery, but your &ldquo;questions&rdquo; keep
    getting rejected as &ldquo;too easy&rdquo;, so you can&apos;t earn anything.
  </>,
  <>
    You&apos;ve been invited to the &ldquo;Bibliotheca&rdquo; project on Handshake, but you simply can&apos;t pass
    &ldquo;Attempt 2&rdquo;.
  </>,
  <>
    You&apos;ve accepted a project on Alignedhq, but you can&apos;t write problems so complex that even Gemini can&apos;t
    solve them.
  </>,
];

export default function Home() {
  return (
    <main className="flex-1">
      <Hero />
      <WhoWeHelp />
      <Challenges />
      <Platforms />
      {/* The Telegram and Discord buttons are on Contact us only (owner's request, 19 November 2026). */}
      <MarketPointer />
    </main>
  );
}

/** The hero's platforms, with their logos from the platform list. */
const heroPlatforms: PlatformMark[] = heroPlatformNames.map(
  (name) => platforms.find((p) => p.name === name) ?? { name, logo: null },
);

/**
 * The hero, over a background video (owner's request, 1 December 2026). At the owner's request
 * (21 November 2026) it names the main platforms, asks whether the visitor works on any of them,
 * and offers full support when something goes wrong there.
 */
function Hero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative isolate flex min-h-[34rem] items-center overflow-hidden text-white sm:min-h-[40rem] lg:min-h-[44rem]"
    >
      <HeroVideo video={heroVideos.home} />
      <div className={`${pageWidth} py-20 sm:py-24`}>
        <div className="max-w-3xl">
          <p className="inline-flex items-center gap-2 text-sm font-medium text-white/80">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
            AI Training Resolution Expert
          </p>
          <h1 id="hero-title" className={`${heroTitle} mt-5 lg:text-[4.25rem]`}>
            Are you working on any of these AI training platforms?
          </h1>
          <ul role="list" aria-label="AI training platforms" className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            {heroPlatforms.map((platform) => (
              <li key={platform.name} className="flex items-center gap-2.5 text-base font-medium text-white">
                <PlatformLogo platform={platform} size={24} eager onDark />
                {platform.name}
              </li>
            ))}
            <li className="text-base text-white/70">and more</li>
          </ul>
          <p className={`${heroLede} mt-8 max-w-xl`}>
            If you run into any trouble while working on them, we&apos;ll give you{" "}
            <strong className="font-semibold text-white">full support</strong>, every step of the way.
          </p>
          <HeroCta onDark className="mt-10" />
        </div>
      </div>
    </section>
  );
}

/** "Who is this for?" and "What we do", in their own section below the hero (owner's request). */
function WhoWeHelp() {
  return (
    <section aria-labelledby="who-title" className="py-20 sm:py-28">
      <div className={`${pageWidth} grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-14`}>
        <div>
          <h2 id="who-title" className={sectionTitle}>
            Who is this for?
          </h2>
          <ol role="list" className="mt-10 border-t border-line">
            {whoFor.map((item, i) => (
              <li key={i} className="flex gap-5 border-b border-line py-6 text-base leading-7 text-ink-2 sm:gap-7 sm:text-lg sm:leading-8">
                <span aria-hidden="true" className="font-display text-xl leading-7 text-brand tabular-nums sm:text-2xl sm:leading-8">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-2xl leading-none text-ink-3" aria-label="and many more situations like these">
            …
          </p>
        </div>

        {/* Compact and a little wider (owner's request, 1 December 2026): a short text and two buttons, no example chat. */}
        <div className="self-start rounded-2xl border border-line bg-tint p-6 sm:p-8 lg:mt-1">
          <h2 className={panelTitle}>What we do</h2>
          <p className="mt-3 text-base leading-7 text-ink-2">
            Tell us where you&apos;re stuck. Someone who knows these projects works through it with you, step by step,
            until you have a complete solution.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link href="/contact" className={`${primaryButton} ${buttonSize.lg} w-full sm:w-auto lg:w-full`}>
              Tell us where you&apos;re stuck&nbsp;→
            </Link>
            <Link href="/experts" className={`${brandOutlineButton} ${buttonSize.lg} w-full sm:w-auto lg:w-full`}>
              Chat with a platform expert&nbsp;→
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function Challenges() {
  return (
    <section aria-labelledby="challenges-title" className="border-y border-line bg-tint py-20 sm:py-28">
      <div className={pageWidth}>
        <div className="max-w-3xl">
          <h2 id="challenges-title" className={sectionTitle}>
            Are you facing these challenges?
          </h2>
          <p className={`${lede} mt-4`}>
            These are the problems people bring to us most often. If one of them sounds like you, we can help.
          </p>
        </div>
        {/* Six separate cards with space between them (owner's request, 1 December 2026). */}
        <ul role="list" className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          {challenges.map((challenge) => (
            <ChallengeCard key={challenge.key} challenge={challenge} />
          ))}
        </ul>
        <div className="mt-10 flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-lg font-medium text-ink">Sounds familiar? Tell us about it, and we&apos;ll work through it together.</p>
          <Link href="/contact" className={`${primaryButton} ${buttonSize.lg} w-full shrink-0 sm:w-auto`}>
            Get help with your challenge&nbsp;→
          </Link>
        </div>
      </div>
    </section>
  );
}

/** A challenge with its photo on top (owner's request, 1 December 2026: the same photos as before). */
function ChallengeCard({ challenge }: { challenge: Challenge }) {
  return (
    <li className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="relative aspect-[3/2] overflow-hidden border-b border-line">
        <Image
          src={challenge.src}
          alt={challenge.alt}
          fill
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover"
          style={challenge.position ? { objectPosition: challenge.position } : undefined}
        />
      </div>
      <div className="p-6 sm:p-7">
        <h3 className="text-lg font-semibold tracking-tight text-ink">{challenge.title}</h3>
        <p className="mt-2 text-base leading-7 text-ink-2">{challenge.text}</p>
      </div>
    </li>
  );
}

function Platforms() {
  return (
    <section aria-labelledby="platforms-title" className="py-20 sm:py-24">
      <div className={pageWidth}>
        <h2 id="platforms-title" className="text-center text-base font-medium text-ink-2">
          We help with projects on platforms like these
        </h2>
        <ul role="list" className="mx-auto mt-10 flex max-w-4xl flex-wrap justify-center gap-x-9 gap-y-6">
          {platforms.map((platform) => (
            <li key={platform.name} className="flex items-center gap-2.5 text-[0.9375rem] font-medium text-ink">
              <PlatformLogo platform={platform} size={28} />
              {platform.name}
            </li>
          ))}
        </ul>
        <p className="mt-10 text-center text-sm text-ink-3">
          Names and logos belong to their owners. We are not affiliated with any of these platforms.
        </p>
      </div>
    </section>
  );
}

/** A platform's own icon, or its first letter. The name always sits next to it, so it needs no description. */
function PlatformLogo({
  platform,
  size,
  eager = false,
  onDark = false,
}: {
  platform: PlatformMark;
  size: 24 | 28 | 32;
  eager?: boolean;
  onDark?: boolean;
}) {
  const box = { 24: "size-6 rounded-md text-xs", 28: "size-7 rounded-md text-sm", 32: "size-8 rounded-lg text-sm" }[size];
  if (platform.logo) {
    return (
      <Image
        src={platform.logo}
        alt=""
        width={size}
        height={size}
        loading={eager ? "eager" : "lazy"}
        className={`${box} shrink-0 object-contain ring-1 ${onDark ? "ring-white/30" : "ring-line"}`}
      />
    );
  }
  return (
    <span aria-hidden="true" className={`${box} flex shrink-0 items-center justify-center bg-ink font-semibold text-white`}>
      {platform.name.charAt(0).toUpperCase()}
    </span>
  );
}

function MarketPointer() {
  return (
    <section aria-labelledby="market-title" className="pb-20 sm:pb-28">
      <div className={pageWidth}>
        <div className="flex flex-col gap-8 rounded-2xl border border-brand-soft bg-brand-wash p-8 sm:p-12 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <h2 id="market-title" className={sectionTitle}>
              Where is the work right now?
            </h2>
            <p className="mt-4 text-lg leading-8 text-ink-2">
              The best AI training platforms today: who has the most work, who is hiring fastest and what the roles pay,
              updated {updateCadence()}.
            </p>
          </div>
          <Link href="/platforms" className={`${primaryButton} ${buttonSize.lg} w-full shrink-0 sm:w-auto`}>
            See the best platforms&nbsp;→
          </Link>
        </div>
      </div>
    </section>
  );
}
