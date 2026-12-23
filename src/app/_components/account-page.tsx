import { redirect } from "next/navigation";
import { Suspense } from "react";
import { safeNext } from "@/accounts/credentials";
import { currentUser } from "@/accounts/current";
import { accountConfig } from "@/config";
import { AccountForm, type AccountFormSettings } from "./account-form";
import { Ambient } from "./ambient";
import { pageWidth } from "./page-width";
import { panelTitle } from "./typography";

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
    intro: "Log in with your email and password to chat with our AI training experts. Experts: use the login you were given.",
  },
} as const;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** The sign-up and log-in pages (ACC-01, ACC-02). */
export function AccountPage({ mode, searchParams }: { mode: "signup" | "login"; searchParams: SearchParams }) {
  return (
    <main className="relative isolate flex-1 overflow-hidden bg-tint">
      <Ambient />
      <div className={`${pageWidth} flex justify-center py-12 sm:py-20`}>
        <div className="w-full max-w-md animate-fade-up rounded-3xl border border-line bg-surface/90 p-6 shadow-[0_40px_90px_-50px_rgba(11,122,90,0.55)] backdrop-blur-md sm:p-10">
          <h1 className={panelTitle}>{copy[mode].title}</h1>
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
  // Already logged in, or just signed up or logged in with the form (the page renders again after
  // the form is sent): go on to where the person was heading, such as the chat they wanted.
  // Experts go to their conversations, unless they were heading somewhere in particular (ACC-08).
  const user = await currentUser();
  if (user) redirect(typeof next !== "string" && user.role === "expert" && user.expertSlug ? "/messages" : returnTo);
  return <AccountForm mode={mode} next={returnTo} settings={settings} />;
}
