import Link from "next/link";

const pages = [
  { href: "/admin/visits", label: "Visitor log" },
  { href: "/admin/accounts", label: "Accounts" },
  { href: "/admin/chats", label: "Chats" },
  { href: "/admin/figures", label: "Figures" },
] as const;

/** Links between the admin pages; marks the one you are on. */
export function AdminNav({ current }: { current: (typeof pages)[number]["href"] }) {
  return (
    <nav aria-label="Admin pages" className="flex flex-wrap gap-x-2 text-base">
      {pages.map((page, i) => (
        <span key={page.href}>
          {i > 0 && <span className="pr-2 text-ink-3">·</span>}
          {page.href === current ? (
            <span aria-current="page" className="font-semibold text-ink">
              {page.label}
            </span>
          ) : (
            <Link href={page.href}>{page.label}</Link>
          )}
        </span>
      ))}
    </nav>
  );
}
