import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { expertsWithLogin, listAccounts } from "@/accounts/admin";
import { accountConfig, siteConfig, visitConfig } from "@/config";
import { getDb } from "@/db/server";
import { demoExperts, findExpert } from "@/experts/demo";
import { adminAccess, adminSettings } from "@/visits/admin-auth";
import { pageWidth } from "../../_components/page-width";
import { AccountActions } from "./account-actions";
import { CreateExpertLogin } from "./create-expert-login";

export const metadata: Metadata = {
  title: `Accounts · ${siteConfig.shortName}`,
  robots: { index: false, follow: false },
};

/** Expert logins, member accounts and expert links (ACC-06, ACC-08, CHT-04), for the owner only: proxy.ts asks for the admin password. */
export default function AccountsPage({ searchParams }: PageProps<"/admin/accounts">) {
  return (
    <main className="flex-1">
      <div className={`${pageWidth} py-12 sm:py-16`}>
        <p className="text-base">
          <Link href="/admin/visits">Visitor log</Link> · <span className="font-semibold text-ink">Accounts</span>
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-4xl">Accounts</h1>
        <p className="mt-3 max-w-3xl text-base leading-7 text-ink-2 sm:text-lg sm:leading-8">
          Give each expert a login here: they log in with it and answer that expert&apos;s chats on their Messages page.
          Below are all accounts, experts&apos; and members&apos;. Until reset emails exist, set a temporary password here when
          someone forgets theirs. Chat messages are private and not shown here.
        </p>
        <Suspense fallback={<p className="mt-10 text-ink-2">Loading accounts…</p>}>
          <Accounts searchParams={searchParams} />
        </Suspense>
      </div>
      {/* Suggestions for the "Link" boxes: every demo expert profile. */}
      <datalist id="expert-profiles">
        {demoExperts().map((e) => (
          <option key={e.slug} value={e.slug} label={e.title} />
        ))}
      </datalist>
    </main>
  );
}

const { timeZone } = visitConfig.admin;
const time = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: timeZone.id,
});
const pageSize = visitConfig.admin.pageSize;

async function Accounts({ searchParams }: { searchParams: PageProps<"/admin/accounts">["searchParams"] }) {
  // proxy.ts asks for the password first; checked again here in case it ever stops matching.
  if (adminAccess((await headers()).get("authorization"), adminSettings()) !== "allowed") notFound();
  const { page: pageParam } = await searchParams;
  const page = Math.max(1, Number.parseInt(String(pageParam ?? "1"), 10) || 1);
  await connection();
  const db = getDb();
  const [{ accounts, total, hasMore }, withLogin] = await Promise.all([listAccounts(db, page, pageSize), expertsWithLogin(db)]);
  const experts = demoExperts().map((e) => ({ slug: e.slug, title: e.title, taken: withLogin.has(e.slug) }));
  const createForm = <CreateExpertLogin experts={experts} passwordMinChars={accountConfig.expertPasswordMinChars} />;

  if (total === 0) {
    return (
      <>
        {createForm}
        <p className="mt-10 text-lg text-ink-2">No accounts yet.</p>
      </>
    );
  }

  return (
    <>
      {createForm}
      <h2 className="mt-12 text-xl font-semibold text-ink">All accounts</h2>
      <p className="mt-2 text-base text-ink-2">
        {total} {total === 1 ? "account" : "accounts"} · times in {timeZone.name} ({timeZone.label})
      </p>
      <ul role="list" className="mt-4 divide-y divide-line rounded-2xl border border-line bg-surface">
        {accounts.map((account) => {
          const expert = account.expertSlug ? findExpert(account.expertSlug) : null;
          return (
            <li key={account.id} className="grid gap-4 p-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
              <div className="min-w-0">
                <p className="text-lg font-semibold text-ink">{account.name}</p>
                <p className="text-base break-all text-ink-2">{account.email}</p>
                <p className="mt-1 text-sm text-ink-3">
                  Signed up {time.format(account.createdAt)}
                  {account.lastLoginAt ? ` · last logged in ${time.format(account.lastLoginAt)}` : ""}
                </p>
                <p className="mt-2 text-sm">
                  {expert ? (
                    <span className="rounded-full bg-brand-wash px-3 py-1 font-medium text-brand-ink">
                      {expert.title} ({expert.slug})
                    </span>
                  ) : (
                    <span className="text-ink-3">Member</span>
                  )}
                </p>
              </div>
              <AccountActions userId={account.id} linkedTo={account.expertSlug} />
            </li>
          );
        })}
      </ul>
      <nav aria-label="Pages" className="mt-6 flex gap-4 text-base">
        {page > 1 && <Link href={`/admin/accounts?page=${page - 1}`}>← Newer</Link>}
        {hasMore && <Link href={`/admin/accounts?page=${page + 1}`}>Older →</Link>}
      </nav>
    </>
  );
}
