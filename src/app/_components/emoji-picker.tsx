"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { emojiGroups, stickers } from "./emoji";

/** A round, icon-only button in the message box, like a messenger app's (owner's request, 24 December 2026). */
export const composerIconButton =
  "inline-flex size-10 shrink-0 items-center justify-center rounded-full text-ink-2 transition-[color,background-color,transform] duration-150 hover:bg-tint hover:text-ink active:scale-90 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand disabled:opacity-40 motion-reduce:active:scale-100 aria-expanded:bg-brand-wash aria-expanded:text-brand";

/**
 * A message-box button that opens a panel above the box. The panel stays open until Escape, the
 * button again, or a click elsewhere (`close` lets its contents close it too). It lines up with the
 * nearest positioned box around it (the whole message box), so on a phone it spans the screen.
 */
function PanelButton({
  label,
  icon,
  disabled,
  children,
}: {
  label: string;
  icon: ReactNode;
  disabled: boolean;
  children: (close: () => void) => ReactNode;
}) {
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
        title={label}
        className={composerIconButton}
      >
        {icon}
        <span className="sr-only">{label}</span>
      </button>
      {open && (
        <div
          ref={panelRef}
          id={panelId}
          role="dialog"
          aria-label={label}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.stopPropagation();
              setOpen(false);
              buttonRef.current?.focus();
            }
          }}
          className="absolute inset-x-2 bottom-full z-20 mb-2 max-h-[min(18rem,45dvh)] origin-bottom animate-sheet-up overflow-y-auto overscroll-contain rounded-2xl border border-line bg-surface/95 p-2.5 shadow-[0_18px_50px_-12px_rgba(17,22,20,0.3)] backdrop-blur-xl sm:left-auto sm:w-[21rem]"
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

const iconClass = "size-[1.375rem]";

/** The Emoji button (CHT-11): common emoji in groups; each click adds one where the cursor is. */
export function EmojiPicker({ onPick, disabled = false }: { onPick: (emoji: string) => void; disabled?: boolean }) {
  return (
    <PanelButton
      label="Emoji"
      disabled={disabled}
      icon={
        <svg aria-hidden="true" viewBox="0 0 20 20" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <circle cx="10" cy="10" r="7.25" />
          <path d="M7 11.75a3.6 3.6 0 0 0 6 0" />
          <circle cx="7.5" cy="8" r=".6" fill="currentColor" />
          <circle cx="12.5" cy="8" r=".6" fill="currentColor" />
        </svg>
      }
    >
      {() =>
        emojiGroups.map((group) => (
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
                  className="flex aspect-square items-center justify-center rounded-xl text-[1.375rem] leading-none transition-transform hover:scale-115 hover:bg-tint active:scale-95 focus-visible:outline-2 focus-visible:outline-brand motion-reduce:transition-none motion-reduce:hover:scale-100"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        ))
      }
    </PanelButton>
  );
}

/**
 * The Stickers button (CHT-11, owner's request of 3 December 2026): big emoticons, each sent at once
 * as a message of its own. Whatever is being written in the box stays there.
 */
export function StickerPicker({ onSend, disabled = false }: { onSend: (sticker: string) => void; disabled?: boolean }) {
  return (
    <PanelButton
      label="Stickers"
      disabled={disabled}
      icon={
        <svg aria-hidden="true" viewBox="0 0 20 20" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17.25 10.5V5.75a3 3 0 0 0-3-3h-8.5a3 3 0 0 0-3 3v8.5a3 3 0 0 0 3 3h4.75z" />
          <path d="M17.25 10.5h-3.75a3 3 0 0 0-3 3v3.75" />
          <path d="M7 9.25a3.4 3.4 0 0 0 3.5 1.75" />
          <circle cx="7.25" cy="6.75" r=".6" fill="currentColor" />
          <circle cx="12" cy="6.75" r=".6" fill="currentColor" />
        </svg>
      }
    >
      {(close) => (
        <>
          <p className="px-1 pb-1.5 text-xs font-medium text-ink-3">Tap a sticker to send it</p>
          <div className="grid grid-cols-6 gap-1">
            {stickers.map(([sticker, name]) => (
              <button
                key={sticker}
                type="button"
                aria-label={`Send ${name}`}
                title={name}
                onClick={() => {
                  close();
                  onSend(sticker);
                }}
                className="flex aspect-square items-center justify-center rounded-xl text-[2rem] leading-none transition-transform hover:scale-110 hover:bg-tint active:scale-95 focus-visible:outline-2 focus-visible:outline-brand motion-reduce:transition-none motion-reduce:hover:scale-100"
              >
                {sticker}
              </button>
            ))}
          </div>
        </>
      )}
    </PanelButton>
  );
}
