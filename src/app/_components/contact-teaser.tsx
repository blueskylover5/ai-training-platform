import Link from "next/link";
import { ArrowCircle } from "./arrow-circle";
import { buttonSize, primaryButton } from "./buttons";
import { Eyebrow } from "./eyebrow";
import { sectionTitleOnDark, thinWords } from "./typography";

/**
 * The "Struggling with AI training?" box that sends people to the Contact us page (CON-01). Template
 * style (24 December 2026): a charcoal call-to-action band with the orange arrow button.
 */
export function ContactTeaser({ className = "" }: { className?: string }) {
  return (
    <section
      aria-labelledby="help-title"
      className={`backdrop-dark relative isolate flex flex-col items-start gap-8 overflow-hidden rounded-[2rem] p-8 text-white sm:rounded-[2.5rem] sm:p-12 lg:flex-row lg:items-center lg:justify-between ${className}`}
    >
      <div className="max-w-2xl">
        <Eyebrow onDark>Get help</Eyebrow>
        <h2 id="help-title" className={`${sectionTitleOnDark} mt-4`}>
          Struggling with <span className={thinWords}>AI training?</span>
        </h2>
        <p className="mt-3 text-lg leading-8 text-white/70">
          Tell us where you&apos;re stuck and we&apos;ll work through it with you.
        </p>
      </div>
      <Link href="/contact" className={`group ${primaryButton} ${buttonSize.arrow} w-full shrink-0 justify-between sm:w-auto`}>
        Contact us
        <ArrowCircle />
      </Link>
    </section>
  );
}
