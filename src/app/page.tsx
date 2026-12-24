import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { trendsConfig } from "@/config";
import { challenges, heroPlatformNames, heroVideos, platforms, whoForPhotos, type Challenge, type PlatformMark } from "@/content/landing";
import { updateCadence } from "@/trends/present";
import { ArrowCircle } from "./_components/arrow-circle";
import { brandOutlineButton, buttonSize, primaryButton } from "./_components/buttons";
import { Ambient } from "./_components/ambient";
import { Eyebrow } from "./_components/eyebrow";
import { HeroCta } from "./_components/hero-cta";
import { HeroVideo } from "./_components/hero-video";
import { LogoMark } from "./_components/logo";
import { Marquee } from "./_components/marquee";
import { delay, liftCard } from "./_components/motion";
import { pageWidth } from "./_components/page-width";
import { heroLede, heroTitle, lede, sectionTitle, sectionTitleOnDark, thinWords } from "./_components/typography";

/*
 * The home page (19 November 2026): ATRE helps people who are stuck on AI training work. Template
 * style (owner's request, 24 December 2026, after webpropresents.com): a charcoal hero with the
 * video in a rounded frame, "Who is this for?" as cards, "What we do" beside a photo collage, a navy
 * band with plain facts and the three steps, the challenges, the platforms, and the Best platforms
 * pointer. The words are the owner's, as before. Words, photos and videos are listed in
 * src/content/landing.ts.
 */

/** Real situations people bring to us, in the owner's words; the list ends with "…" on purpose. Their photos are `whoForPhotos`. */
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
      <WhatWeDo />
      <FactsAndSteps />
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
 * The hero. At the owner's request (21 November 2026) it names the main platforms, asks whether the
 * visitor works on any of them, and offers full support when something goes wrong there. Template
 * style (24 December 2026): text on the left on charcoal, the background video (owner's request,
 * 1 December 2026) in a tall rounded frame on the right with two small cards over it.
 */
function Hero() {
  return (
    <section aria-labelledby="hero-title" className="backdrop-dark relative isolate overflow-hidden text-white">
      {/* The template's giant outlined letters, down the right-hand edge. */}
      <span aria-hidden="true" className="outline-text pointer-events-none absolute top-6 -right-6 hidden text-[13rem] [writing-mode:vertical-rl] xl:block">
        ATRE
      </span>
      <div className={`${pageWidth} grid grid-cols-1 items-center gap-14 pt-14 pb-20 sm:pt-20 sm:pb-24 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-12 lg:pt-16 lg:pb-28`}>
        <div>
          <Eyebrow onDark className="enter">
            AI Training Resolution Expert
          </Eyebrow>
          <h1 id="hero-title" className={`${heroTitle} enter mt-6 lg:text-[4.5rem] lg:leading-[1]`} style={delay(1)}>
            Are you working on <span className={thinWords}>any of these AI training platforms?</span>
          </h1>
          <ul role="list" aria-label="AI training platforms" className="mt-8 flex flex-wrap items-center gap-2.5">
            {heroPlatforms.map((platform, i) => (
              <li
                key={platform.name}
                className="enter flex items-center gap-2.5 rounded-full border border-white/12 bg-white/[0.06] py-1.5 pr-4 pl-1.5 text-[0.9375rem] font-semibold text-white"
                style={delay(i + 4, 70)}
              >
                <PlatformLogo platform={platform} size={28} eager onDark />
                {platform.name}
              </li>
            ))}
            <li className="enter px-2 text-[0.9375rem] text-white/60" style={delay(heroPlatforms.length + 4, 70)}>
              and more
            </li>
          </ul>
          <p className={`${heroLede} enter mt-8 max-w-xl`} style={delay(3)}>
            If you run into any trouble while working on them, we&apos;ll give you{" "}
            <strong className="font-bold text-white">full support</strong>, every step of the way.
          </p>
          <div className="enter mt-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-7" style={delay(4)}>
            <HeroCta />
            <Link
              href="/experts"
              className="group inline-flex items-center gap-2 self-start text-base font-semibold text-white/85 hover:text-white hover:no-underline sm:self-auto"
            >
              Chat with a platform expert
              <span aria-hidden="true" className="text-accent transition-transform group-hover:translate-x-1 motion-reduce:group-hover:translate-x-0">
                →
              </span>
            </Link>
          </div>
        </div>

        <HeroPicture />
      </div>
    </section>
  );
}

/** The framed video with the template's floating cards and orange dots. Decoration: the text says it all. */
function HeroPicture() {
  return (
    <div aria-hidden="true" className="enter relative mx-auto w-full max-w-md lg:max-w-none" style={delay(2)}>
      {/* Orange dots behind the frame's lower corner. */}
      <div className="absolute -right-4 -bottom-6 h-32 w-40 bg-[radial-gradient(rgba(251,169,30,0.7)_1.6px,transparent_1.8px)] bg-size-[14px_14px] sm:-right-8" />
      {/* A dashed ring above the frame. */}
      <div className="absolute -top-8 -left-6 hidden size-24 rounded-full border-2 border-dashed border-white/25 sm:block" />
      <HeroVideo
        framed
        video={heroVideos.home}
        position="72% center"
        className="aspect-[4/3] rounded-[2rem] ring-1 ring-white/10 sm:aspect-[5/4] lg:aspect-[4/5] lg:rounded-[2.5rem]"
      />
      <FloatingCard className="top-6 -left-3 sm:-left-10 lg:top-12" style={delay(0)}>
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-ink">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </span>
        <span>
          <span className="block text-[0.9375rem] font-bold text-ink">Step-by-step help</span>
          <span className="block text-[0.8125rem] text-ink-3">from people who know these projects</span>
        </span>
      </FloatingCard>
      <FloatingCard className="-right-3 bottom-8 sm:-right-8 lg:bottom-14" style={delay(1, 1500)}>
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-ink text-white">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
            <path d="M12 4c4.7 0 8.5 3.1 8.5 7s-3.8 7-8.5 7c-.9 0-1.8-.1-2.6-.3L5 19.5l1.2-3.4C4.6 14.8 3.5 13 3.5 11c0-3.9 3.8-7 8.5-7z" />
          </svg>
        </span>
        <span>
          <span className="block text-[0.9375rem] font-bold text-ink">One-to-one chat</span>
          <span className="block text-[0.8125rem] text-ink-3">with a platform expert · free</span>
        </span>
      </FloatingCard>
    </div>
  );
}

function FloatingCard({ children, className, style }: { children: ReactNode; className: string; style: CSSProperties }) {
  return (
    <div
      style={style}
      className={`float absolute hidden items-center gap-3 rounded-2xl bg-white/95 py-3 pr-5 pl-3 shadow-[0_24px_50px_-20px_rgba(0,0,0,0.6)] ring-4 ring-white/20 backdrop-blur-sm sm:flex ${className}`}
    >
      {children}
    </div>
  );
}

/** "Who is this for?": the owner's three situations as the template's cards, each leading to Contact us. */
function WhoWeHelp() {
  return (
    <section aria-labelledby="who-title" className="backdrop-streaks py-20 sm:py-28">
      <Ambient />
      <div className={pageWidth}>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-end lg:gap-12">
          <div>
            <Eyebrow>Who is this for</Eyebrow>
            <h2 id="who-title" className={`${sectionTitle} mt-4`}>
              Who is <span className={thinWords}>this for?</span>
            </h2>
          </div>
          <p className={`${lede} lg:pb-1`}>
            Real situations people bring to us. If one of them sounds like yours, tell us about it.
          </p>
        </div>
        <ol role="list" className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {whoFor.map((item, i) => {
            const photo = whoForPhotos[i];
            const platform = platforms.find((p) => p.name === photo?.platform);
            return (
              <li key={i} className="reveal flex">
                <div className={`group relative flex w-full flex-col rounded-[1.75rem] bg-surface p-3 shadow-[0_20px_50px_-30px_rgba(22,22,29,0.3)] ${liftCard}`}>
                  {photo && (
                    <div className="relative aspect-[16/10] overflow-hidden rounded-[1.25rem] bg-tint">
                      <Image
                        src={photo.src}
                        alt={photo.alt}
                        fill
                        sizes="(min-width: 1280px) 400px, (min-width: 768px) 31vw, 92vw"
                        className="object-cover transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                        style={{ objectPosition: photo.position }}
                      />
                      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ink/45 via-transparent to-transparent" />
                      {platform && (
                        <span className="absolute top-3 left-3 flex items-center gap-2 rounded-full bg-surface/95 py-1 pr-3.5 pl-1 text-sm font-bold text-ink shadow-[0_8px_20px_-10px_rgba(22,22,29,0.5)]">
                          <PlatformLogo platform={platform} size={28} />
                          {platform.name}
                        </span>
                      )}
                    </div>
                  )}
                  <span
                    aria-hidden="true"
                    className={`relative z-10 ml-4 flex size-14 items-center justify-center rounded-full bg-accent text-lg font-extrabold text-ink tabular-nums shadow-[0_10px_24px_-10px_rgba(251,169,30,0.9)] ring-4 ring-surface ${photo ? "-mt-7" : ""}`}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div className="flex flex-1 flex-col px-4 pb-4">
                    <p className="mt-4 flex-1 text-base leading-7 text-ink-2 sm:text-[1.0625rem]">{item}</p>
                    <Link
                      href="/contact"
                      className="mt-6 flex items-center gap-4 border-t border-line pt-5 text-sm font-bold tracking-[0.14em] text-ink uppercase hover:no-underline"
                    >
                      <span className="flex-1">That&apos;s me</span>
                      <span className="sr-only">: tell us where you&apos;re stuck</span>
                      <span
                        aria-hidden="true"
                        className="flex size-11 items-center justify-center rounded-xl bg-accent text-ink transition-transform duration-300 group-hover:rotate-90 motion-reduce:group-hover:rotate-0"
                      >
                        <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                          <path d="M10 4v12M4 10h12" />
                        </svg>
                      </span>
                    </Link>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
        <p className="mt-6 text-2xl leading-none text-ink-3" aria-label="and many more situations like these">
          …
        </p>
      </div>
    </section>
  );
}

/** "What we do" beside a photo collage with the turning ATRE seal (template's "About" section). */
function WhatWeDo() {
  return (
    <section aria-labelledby="what-title" className="py-20 sm:py-28">
      <div className={`${pageWidth} grid grid-cols-1 items-center gap-14 lg:grid-cols-2 lg:gap-16`}>
        <div aria-hidden="true" className="reveal relative mx-auto grid w-full max-w-lg grid-cols-2 gap-4 lg:max-w-none">
          <div className="relative mt-12 aspect-[3/4] overflow-hidden rounded-[1.75rem]">
            <Image src={heroVideos.experts.poster} alt="" fill sizes="(min-width: 1024px) 25vw, 45vw" className="object-cover object-[62%_center]" />
          </div>
          <div className="relative aspect-[3/4] overflow-hidden rounded-[1.75rem]">
            <Image src={heroVideos.home.poster} alt="" fill sizes="(min-width: 1024px) 25vw, 45vw" className="object-cover object-[70%_center]" />
          </div>
          <Seal />
        </div>

        <div>
          <Eyebrow>What we do</Eyebrow>
          <h2 id="what-title" className={`${sectionTitle} mt-4`}>
            We work through it <span className={thinWords}>with you, step by step</span>
          </h2>
          <p className={`${lede} mt-6`}>
            Tell us where you&apos;re stuck. Someone who knows these projects works through it with you, step by step,
            until you have a complete solution.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <Link href="/contact" className={`group ${primaryButton} ${buttonSize.arrow} w-full justify-between sm:w-auto`}>
              Tell us where you&apos;re stuck
              <ArrowCircle />
            </Link>
            <Link href="/experts" className={`${brandOutlineButton} h-14 px-7 text-base w-full sm:w-auto`}>
              Chat with a platform expert&nbsp;→
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/** The template's round badge: "ATRE · AI TRAINING RESOLUTION EXPERT ·" turning slowly around the mark. */
function Seal() {
  return (
    <div className="absolute top-1/2 left-1/2 flex size-36 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-accent shadow-[0_20px_40px_-16px_rgba(180,83,9,0.7)] ring-8 ring-white sm:size-40">
      <svg viewBox="0 0 160 160" className="spin-slow absolute inset-0 size-full text-ink">
        <defs>
          <path id="seal-ring" d="M80 80m-60 0a60 60 0 1 1 120 0a60 60 0 1 1-120 0" />
        </defs>
        <text className="fill-current text-[10.5px] font-bold tracking-[0.2em] uppercase">
          <textPath href="#seal-ring">ATRE · AI Training Resolution Expert ·</textPath>
        </text>
      </svg>
      <span className="flex size-14 items-center justify-center rounded-full bg-ink">
        <LogoMark className="size-8" />
      </span>
    </div>
  );
}

/**
 * The navy band (template's figures and work process): plain facts about the service, never market
 * figures (those carry the data credit on Best platforms, TRD-04), then the three steps.
 */
function FactsAndSteps() {
  const facts = [
    { value: `${platforms.length}+`, label: "Platforms we help with" },
    { value: `${24 / trendsConfig.schedule.everyHours}×`, label: "Platform figures updated a day" },
    { value: "1:1", label: "Chat with a platform expert" },
    { value: "Free", label: "To tell us where you're stuck" },
  ];
  const steps = [
    { title: "Tell us where you're stuck", text: "Send us a short message about your project and what is going wrong." },
    { title: "Meet someone who knows it", text: "Someone who knows these projects picks it up with you." },
    { title: "Work through it together", text: "Step by step, until you have a complete solution." },
  ];
  return (
    <section aria-labelledby="steps-title" className="px-3 sm:px-4">
      <div className="backdrop-navy relative isolate overflow-hidden rounded-[2rem] text-white sm:rounded-[2.5rem]">
        <div className={`${pageWidth} py-16 sm:py-20`}>
          <dl className="grid grid-cols-2 gap-y-10 border-b border-white/10 pb-14 text-center lg:grid-cols-4">
            {facts.map((fact) => (
              <div key={fact.label} className="reveal flex flex-col-reverse gap-2 px-2">
                <dt className="text-sm font-semibold tracking-[0.08em] text-white/70 uppercase">{fact.label}</dt>
                <dd className="text-5xl font-extrabold tracking-[-0.03em] sm:text-6xl">{fact.value}</dd>
              </div>
            ))}
          </dl>

          <div className="pt-14 text-center sm:pt-16">
            <Eyebrow onDark center>
              How it works
            </Eyebrow>
            <h2 id="steps-title" className={`${sectionTitleOnDark} mt-4`}>
              Three steps <span className={thinWords}>to get unstuck</span>
            </h2>
          </div>
          <ol role="list" className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
            {steps.map((step, i) => (
              <li key={step.title} className="reveal rounded-[1.75rem] border border-white/10 bg-white/[0.04] p-7">
                <span aria-hidden="true" className="flex size-12 items-center justify-center rounded-full bg-accent text-base font-extrabold text-ink tabular-nums">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-6 text-xl font-bold">{step.title}</h3>
                <p className="mt-2 text-base leading-7 text-white/70">{step.text}</p>
              </li>
            ))}
          </ol>

          <div className="reveal mx-auto mt-12 flex max-w-2xl flex-col items-center gap-4 rounded-[2rem] border border-white/12 bg-white/[0.04] p-3 text-center sm:flex-row sm:rounded-full sm:pl-8 sm:text-left">
            <p className="flex-1 text-lg font-bold">Not sure where to start? Tell us about it.</p>
            <Link href="/contact" className={`group ${primaryButton} ${buttonSize.arrow} w-full justify-between sm:w-auto`}>
              Get in touch
              <ArrowCircle />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function Challenges() {
  return (
    <section aria-labelledby="challenges-title" className="py-20 sm:py-28">
      <div className={pageWidth}>
        <div className="mx-auto max-w-3xl text-center">
          <Eyebrow center>Common challenges</Eyebrow>
          <h2 id="challenges-title" className={`${sectionTitle} mt-4`}>
            Are you facing <span className={thinWords}>these challenges?</span>
          </h2>
          <p className={`${lede} mt-5`}>
            These are the problems people bring to us most often. If one of them sounds like you, we can help.
          </p>
        </div>
        {/* Six separate cards with space between them (owner's request, 1 December 2026). */}
        <ul role="list" className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {challenges.map((challenge) => (
            <ChallengeCard key={challenge.key} challenge={challenge} />
          ))}
        </ul>
        <div className="mt-12 flex flex-col items-start gap-5 rounded-[2rem] bg-tint p-6 sm:flex-row sm:items-center sm:justify-between sm:rounded-full sm:py-3 sm:pr-3 sm:pl-8">
          <p className="text-lg font-bold text-ink">Sounds familiar? Tell us about it, and we&apos;ll work through it together.</p>
          <Link href="/contact" className={`group ${primaryButton} ${buttonSize.arrow} w-full shrink-0 justify-between sm:w-auto`}>
            Get help with your challenge
            <ArrowCircle />
          </Link>
        </div>
      </div>
    </section>
  );
}

/** A challenge as the template's card: a soft grey frame, the photo inside it, an orange badge. */
function ChallengeCard({ challenge }: { challenge: Challenge }) {
  return (
    <li className="reveal flex">
      <div className={`group flex w-full flex-col rounded-[1.75rem] bg-tint p-3 ${liftCard}`}>
        <div className="relative aspect-[3/2] overflow-hidden rounded-[1.25rem]">
          <Image
            src={challenge.src}
            alt={challenge.alt}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:group-hover:scale-100"
            style={challenge.position ? { objectPosition: challenge.position } : undefined}
          />
        </div>
        <div className="relative px-4 pt-9 pb-5">
          <span
            aria-hidden="true"
            className="absolute -top-7 left-4 flex size-14 items-center justify-center rounded-full bg-accent text-ink ring-4 ring-tint"
          >
            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 8v5M12 16.5h.01M10.3 3.9L2.6 17.3A2 2 0 004.3 20.3h15.4a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z" />
            </svg>
          </span>
          <h3 className="text-lg font-bold tracking-tight text-ink">{challenge.title}</h3>
          <p className="mt-2 text-base leading-7 text-ink-2">{challenge.text}</p>
        </div>
      </div>
    </li>
  );
}

/** The platforms as the template's strip of partner logos, between two hairlines. */
function Platforms() {
  return (
    <section aria-labelledby="platforms-title" className="pb-20 sm:pb-24">
      <div className={`${pageWidth} border-y border-line py-12`}>
        <Eyebrow as="h2" id="platforms-title" center>
          We help with projects on platforms like these
        </Eyebrow>
        <ul role="list" className="sr-only">
          {platforms.map((platform) => (
            <li key={platform.name}>{platform.name}</li>
          ))}
        </ul>
        <Marquee className="mt-9">
          {platforms.map((platform) => (
            <span
              key={platform.name}
              className="mr-4 flex items-center gap-2.5 rounded-full bg-tint py-2 pr-5 pl-2.5 text-[0.9375rem] font-semibold whitespace-nowrap text-ink"
            >
              <PlatformLogo platform={platform} size={32} />
              {platform.name}
            </span>
          ))}
        </Marquee>
        <p className="mt-4 text-center text-sm text-ink-3">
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
  const box = { 24: "size-6 rounded-md text-xs", 28: "size-7 rounded-full text-sm", 32: "size-8 rounded-full text-sm" }[size];
  if (platform.logo) {
    return (
      <Image
        src={platform.logo}
        alt=""
        width={size}
        height={size}
        loading={eager ? "eager" : "lazy"}
        className={`${box} shrink-0 bg-white object-contain ring-1 ${onDark ? "ring-white/30" : "ring-line"}`}
      />
    );
  }
  return (
    <span aria-hidden="true" className={`${box} flex shrink-0 items-center justify-center bg-ink font-semibold text-white`}>
      {platform.name.charAt(0).toUpperCase()}
    </span>
  );
}

/** The way to the Best platforms page, as the template's closing call-to-action band. */
function MarketPointer() {
  return (
    <section aria-labelledby="market-title" className="pb-20 sm:pb-28">
      <div className={pageWidth}>
        <div className="reveal backdrop-dark relative isolate flex flex-col gap-8 overflow-hidden rounded-[2rem] p-8 text-white sm:rounded-[2.5rem] sm:p-12 lg:flex-row lg:items-center lg:justify-between lg:p-14">
          <div className="max-w-2xl">
            <Eyebrow onDark>Best platforms</Eyebrow>
            <h2 id="market-title" className={`${sectionTitleOnDark} mt-4`}>
              Where is the work <span className={thinWords}>right now?</span>
            </h2>
            <p className="mt-4 text-lg leading-8 text-white/70">
              The best AI training platforms today: who has the most work, who is hiring fastest and what the roles pay,
              updated {updateCadence()}.
            </p>
          </div>
          <Link href="/platforms" className={`group ${primaryButton} ${buttonSize.arrow} w-full shrink-0 justify-between sm:w-auto`}>
            See the best platforms
            <ArrowCircle />
          </Link>
        </div>
      </div>
    </section>
  );
}
