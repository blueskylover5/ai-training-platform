"use client";

import { useEffect, useId, useRef, useState } from "react";
import { emojiGroups } from "./emoji";

export const composerToolButton =
  "inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-ink-2 transition-colors hover:bg-tint hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand disabled:opacity-50";

/**
 * The chat's emoji button (CHT-11): opens a panel of common emoji above the message box; each click
 * adds one where the cursor is. The panel stays open for more until Escape, the button again, or a
 * click elsewhere. It lines up with the nearest positioned box around it (the message box's toolbar),
 * so on a phone it starts at the left edge and fits the screen.
 */
export function EmojiPicker({ onPick, disabled = false }: { onPick: (emoji: string) => void; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    panelRef.current?.querySelector("button")?.focus();
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!panelRef.current?.contains(target) && !buttonRef.current?.contains(target)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  return (
    <div>
      <button
        ref={buttonRef}
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((o) => !o)}
        className={composerToolButton}
      >
        <svg aria-hidden="true" viewBox="0 0 20 20" className="size-[1.125rem]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <circle cx="10" cy="10" r="7.25" />
          <path d="M7 11.75a3.6 3.6 0 0 0 6 0" />
          <circle cx="7.5" cy="8" r=".6" fill="currentColor" />
          <circle cx="12.5" cy="8" r=".6" fill="currentColor" />
        </svg>
        Emoji
      </button>
      {open && (
        <div
          ref={panelRef}
          id={panelId}
          role="dialog"
          aria-label="Emoji"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.stopPropagation();
              setOpen(false);
              buttonRef.current?.focus();
            }
          }}
          className="absolute bottom-full left-0 z-20 mb-2 max-h-72 w-[19.5rem] max-w-[calc(100vw-2.5rem)] overflow-y-auto rounded-xl border border-line-strong bg-surface p-2.5 shadow-lg shadow-black/5"
        >
          {emojiGroups.map((group) => (
            <div key={group.label} role="group" aria-label={group.label} className="not-first:mt-2">
              <p aria-hidden="true" className="px-1 pb-1 text-xs font-medium text-ink-3">
                {group.label}
              </p>
              <div className="grid grid-cols-8 gap-0.5">
                {group.emoji.map(([emoji, name]) => (
                  <button
                    key={emoji}
                    type="button"
                    aria-label={name}
                    title={name}
                    onClick={() => onPick(emoji)}
                    className="flex aspect-square items-center justify-center rounded-lg text-xl leading-none hover:bg-tint focus-visible:outline-2 focus-visible:outline-brand"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
