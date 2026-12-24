"use client";

import { useEffect, useId, useState, type ReactNode } from "react";

/**
 * The header's links (owner's request, 24 December 2026). On a wide screen they sit in the bar; on a
 * phone they fold behind a menu button and open as a full-screen sheet under the bar, so the bar stays
 * one tidy line. `account` (Messages, Log in) stays in the bar either way; `menuExtra` shows only in
 * the phone sheet. The sheet is charcoal like the bar since the template style (24 December 2026). Following a link, Escape, or widening the window closes the sheet.
 */
export function HeaderMenu({ children, account, menuExtra }: { children: ReactNode; account: ReactNode; menuExtra?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    document.documentElement.classList.add("menu-open");
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const wide = window.matchMedia("(min-width: 768px)");
    const onWide = () => {
      if (wide.matches) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    return () => {
      document.documentElement.classList.remove("menu-open");
      document.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
    };
  }, [open]);

  return (
    <>
      <div
        id={panelId}
        onClick={(event) => {
          // Following a link, or logging out, closes the sheet.
          if ((event.target as Element).closest("a, button")) setOpen(false);
        }}
        className={`${
          open ? "flex animate-menu-down" : "hidden"
        } fixed inset-x-0 top-[5.5rem] bottom-0 z-40 flex-col gap-6 overflow-y-auto border-t border-white/10 bg-brand-deep/97 px-5 pt-6 pb-[max(2rem,env(safe-area-inset-bottom))] backdrop-blur-xl md:static md:flex md:animate-none md:flex-row md:items-center md:gap-7 md:overflow-visible md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none`}
      >
        {children}
        {menuExtra && <div className="md:hidden">{menuExtra}</div>}
      </div>
      {account}
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex size-11 items-center justify-center rounded-full text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-accent md:hidden"
      >
        <span className="sr-only">{open ? "Close the menu" : "Menu"}</span>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <path d={open ? "M6 6l12 12M18 6L6 18" : "M4 7.5h16M4 16.5h16"} />
        </svg>
      </button>
    </>
  );
}
