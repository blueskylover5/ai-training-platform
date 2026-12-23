"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * The box a conversation lives in (owner's request, 24 December 2026: "clean and polished, like a
 * messenger app"). On a phone it fills the whole screen, above the site's header, and follows the
 * visible part of the screen when the keyboard opens, so the message box always sits just above
 * the keyboard and the page behind doesn't scroll. On wider screens it is a card that fits the window.
 */
export function ChatScreen({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    const phone = window.matchMedia("(max-width: 639.98px)");
    const view = window.visualViewport;
    const root = document.documentElement;
    let frame = 0;
    const fit = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (phone.matches && view) {
          // The keyboard shrinks the visible part of the screen; the chat shrinks with it.
          box.style.setProperty("--chat-h", `${Math.round(view.height)}px`);
          box.style.setProperty("--chat-top", `${Math.round(view.offsetTop)}px`);
          root.classList.add("chat-open");
        } else {
          box.style.removeProperty("--chat-h");
          box.style.removeProperty("--chat-top");
          root.classList.remove("chat-open");
        }
      });
    };
    fit();
    view?.addEventListener("resize", fit);
    view?.addEventListener("scroll", fit);
    phone.addEventListener("change", fit);
    return () => {
      cancelAnimationFrame(frame);
      view?.removeEventListener("resize", fit);
      view?.removeEventListener("scroll", fit);
      phone.removeEventListener("change", fit);
      root.classList.remove("chat-open");
    };
  }, []);

  return (
    <section
      ref={ref}
      aria-labelledby="chat-title"
      className="fixed inset-x-0 top-[var(--chat-top,0px)] z-50 flex h-[var(--chat-h,100dvh)] flex-col overflow-hidden bg-surface sm:static sm:z-auto sm:h-[min(calc(100dvh-8.5rem),54rem)] sm:min-h-[34rem] sm:animate-fade-up sm:rounded-[1.75rem] sm:border sm:border-line sm:shadow-[0_30px_80px_-30px_rgba(17,22,20,0.35)]"
    >
      {children}
    </section>
  );
}
