import Link from "next/link";
import { buttonSize, primaryButton } from "./buttons";
import { sectionTitle } from "./typography";

/** The "Struggling with AI training?" box that sends people to the Contact us page (CON-01). */
export function ContactTeaser({ className = "" }: { className?: string }) {
  return (
    <section
      aria-labelledby="help-title"
      className={`flex flex-col items-start gap-6 rounded-2xl border border-brand-soft bg-brand-wash p-7 sm:p-10 lg:flex-row lg:items-center lg:justify-between ${className}`}
    >
      <div className="max-w-2xl">
        <h2 id="help-title" className={sectionTitle}>
          Struggling with AI training?
        </h2>
        <p className="mt-3 text-lg leading-8 text-ink-2">
          Tell us where you&apos;re stuck and we&apos;ll work through it with you.
        </p>
      </div>
      <Link
        href="/contact"
        className={`${primaryButton} ${buttonSize.lg} w-full shrink-0 sm:w-auto`}
      >
        Contact us&nbsp;→
      </Link>
    </section>
  );
}
