import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { accountCounts, expertsWithLogin, listAccounts, type AccountKind } from "@/accounts/admin";
import { accountConfig, siteConfig, visitConfig } from "@/config";
import { getDb } from "@/db/server";
import { demoExperts, findExpert } from "@/experts/demo";
import { adminAccess, adminSettings } from "@/visits/admin-auth";
import { pageWidth } from "../../_components/page-width";
import { AdminNav } from "../admin-nav";
import { AccountActions } from "./account-actions";
import { CreateExpertLogin } from "./create-expert-login";

export const metadata: Metadata = {
  title: `Accounts · ${siteConfig.shortName}`,
  robots: { index: false, follow: false },
};

/**
 * Expert logins, member accounts and expert links (ACC-06, ACC-08, CHT-04), for the owner only: proxy.ts
 * asks for the admin password. Expert accounts and user (member) accounts are on separate tabs
 * (owner's request, 1 December 2026).
 */
export default function AccountsPage({ searchParams }: PageProps<"/admin/accounts">) {
  return (
    <main className="flex-1">
      <div className={`${pageWidth} py-12 sm:py-16`}>
        <AdminNav current="/admin/accounts" />
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-4xl">Accounts</h1>
        <p className="mt-3 max-w-3xl text-base leading-7 text-ink-2 sm:text-lg sm:leading-8">
          Expert accounts and user accounts are on separate tabs. Give each expert a login on the Expert accounts tab:
          they log in with it and answer that expert&apos;s chats on their Messages page. Until reset emails exist, set a
          temporary password here when someone forgets theirs. Conversations are on the Chats page.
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

/** The tabs, in order; the first is the one the page opens on. `param` is the `?tab=` value. */
const tabs: readonly { param: string; kind: AccountKind; label: string; noun: [string, string] }[] = [
  { param: "experts", kind: "expert", label: "Expert accounts", noun: ["expert account", "expert accounts"] },
  { param: "users", kind: "member", label: "User accounts", noun: ["user account", "user accounts"] },
];

async function Accounts({ searchParams }: { searchParams: PageProps<"/admin/accounts">["searchParams"] }) {
  // proxy.ts asks for the password first; checked again here in case it ever stops matching.
  if (adminAccess((await headers()).get("authorization"), adminSettings()) !== "allowed") notFound();
  const { page: pageParam, tab: tabParam } = await searchParams;
  const tab = tabs.find((t) => t.param === tabParam) ?? tabs[0];
  const page = Math.max(1, Number.parseInt(String(pageParam ?? "1"), 10) || 1);
  const href = (p: number) => `/admin/accounts?tab=${tab.param}${p > 1 ? `&page=${p}` : ""}`;
  await connection();
  const db = getDb();
  const [{ accounts, hasMore }, counts, withLogin] = await Promise.all([
    listAccounts(db, tab.kind, page, pageSize),
    accountCounts(db),
    expertsWithLogin(db),
  ]);
  const total = counts[tab.kind];
  const experts = demoExperts().map((e) => ({ slug: e.slug, title: e.title, taken: withLogin.has(e.slug) }));

  return (
    <>
      <nav aria-label="Kinds of account" className="mt-10 flex gap-6 overflow-x-auto border-b border-line sm:gap-8">
        {tabs.map((t) => {
          const current = t === tab;
          return (
            <Link
              key={t.param}
              href={`/admin/accounts?tab=${t.param}`}
              aria-current={current ? "page" : undefined}
              className={`-mb-px inline-flex shrink-0 items-center gap-2 border-b-2 pb-3 text-base font-semibold hover:no-underline ${
                current ? "border-brand text-ink" : "border-transparent text-ink-2 hover:border-line-strong hover:text-ink"
              }`}
            >
              {t.label}
              <span className="rounded-md bg-tint px-1.5 py-0.5 text-sm font-medium text-ink-2 tabular-nums">{counts[t.kind]}</span>
            </Link>
          );
        })}
      </nav>

      {tab.kind === "expert" && <CreateExpertLogin experts={experts} passwordMinChars={accountConfig.expertPasswordMinChars} />}

      <h2 className={`${tab.kind === "expert" ? "mt-12" : "mt-8"} text-xl font-semibold text-ink`}>{tab.label}</h2>
      {total === 0 ? (
        <p className="mt-2 text-base text-ink-2">
          {tab.kind === "expert" ? "No expert accounts yet. Create one above." : "No user accounts yet."}
        </p>
      ) : (
        <>
          <p className="mt-2 text-base text-ink-2">
            {total} {tab.noun[total === 1 ? 0 : 1]} · times in {timeZone.name} ({timeZone.label})
          </p>
          {accounts.length === 0 ? (
            <p className="mt-4 text-base text-ink-2">Nothing on this page.</p>
          ) : (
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
                      {account.expertSlug && (
                        <p className="mt-2 text-sm">
                          <span className="rounded-md bg-brand-wash px-2 py-0.5 font-medium text-brand-ink">
                            {expert ? `${expert.title} (${expert.slug})` : account.expertSlug}
                          </span>
                        </p>
                      )}
                    </div>
                    <AccountActions userId={account.id} linkedTo={account.expertSlug} />
                  </li>
                );
              })}
            </ul>
          )}
          <nav aria-label="Pages" className="mt-6 flex gap-4 text-base">
            {page > 1 && <Link href={href(page - 1)}>← Newer</Link>}
            {hasMore && <Link href={href(page + 1)}>Older →</Link>}
          </nav>
        </>
      )}
    </>
  );
}
