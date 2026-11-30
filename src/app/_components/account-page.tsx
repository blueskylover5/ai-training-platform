import Link from "next/link";
import { Suspense } from "react";
import { safeNext } from "@/accounts/credentials";
import { currentUser } from "@/accounts/current";
import { accountConfig } from "@/config";
import { AccountForm, type AccountFormSettings } from "./account-form";
import { pageWidth } from "./page-width";

const settings: AccountFormSettings = {
  nameMaxChars: accountConfig.nameMaxChars,
  emailMaxChars: accountConfig.emailMaxChars,
  passwordMinChars: accountConfig.passwordMinChars,
  passwordMaxChars: accountConfig.passwordMaxChars,
  honeypotField: accountConfig.honeypotField,
};

const copy = {
  signup: {
    title: "Create your account",
    intro: "An account lets you chat one-to-one with our AI training experts. It's free.",
  },
  login: {
    title: "Log in",
    intro: "Log in to chat with our AI training experts and see your messages.",
  },
} as const;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** The sign-up and log-in pages (ACC-01, ACC-02). */
export function AccountPage({ mode, searchParams }: { mode: "signup" | "login"; searchParams: SearchParams }) {
  return (
    <main className="flex-1 bg-linear-to-b from-brand-wash to-page">
      <div className={`${pageWidth} flex justify-center py-12 sm:py-20`}>
        <div className="w-full max-w-md rounded-3xl border border-line bg-surface p-6 shadow-sm sm:p-10">
          <h1 className="text-3xl font-bold tracking-tight text-ink">{copy[mode].title}</h1>
          <p className="mt-3 text-base leading-7 text-ink-2">{copy[mode].intro}</p>
          <div className="mt-8">
            <Suspense fallback={<p className="text-ink-2">Loading…</p>}>
              <FormOrSignedIn mode={mode} searchParams={searchParams} />
            </Suspense>
          </div>
        </div>
      </div>
    </main>
  );
}

async function FormOrSignedIn({ mode, searchParams }: { mode: "signup" | "login"; searchParams: SearchParams }) {
  const { next } = await searchParams;
  const returnTo = safeNext(typeof next === "string" ? next : null);
  const user = await currentUser();
  if (user) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p className="text-base leading-7 text-ink">
          You&apos;re logged in as <span className="font-semibold">{user.name}</span> ({user.email}).
        </p>
        <Link
          href={returnTo}
          className="inline-flex items-center rounded-full bg-brand px-6 py-3 font-semibold text-white hover:no-underline hover:opacity-90"
        >
          Continue →
        </Link>
      </div>
    );
  }
  return <AccountForm mode={mode} next={returnTo} settings={settings} />;
}
