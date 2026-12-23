"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { emojiGroups, stickers } from "./emoji";

export const composerToolButton =
  "inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-ink-2 transition-colors hover:bg-tint hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand disabled:opacity-50";

/**
 * A message-box button that opens a panel above the box. The panel stays open until Escape, the
 * button again, or a click elsewhere (`close` lets its contents close it too). It lines up with the
 * nearest positioned box around it (the message box's toolbar), so on a phone it starts at the left
 * edge and fits the screen.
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
        className={composerToolButton}
      >
        {icon}
        {label}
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
          className="absolute bottom-full left-0 z-20 mb-2 max-h-72 w-[19.5rem] max-w-[calc(100vw-2.5rem)] overflow-y-auto rounded-xl border border-line-strong bg-surface p-2.5 shadow-lg shadow-black/5"
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

const iconClass = "size-[1.125rem]";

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
                  className="flex aspect-square items-center justify-center rounded-lg text-xl leading-none hover:bg-tint focus-visible:outline-2 focus-visible:outline-brand"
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
          <p className="px-1 pb-1.5 text-xs font-medium text-ink-3">Click a sticker to send it</p>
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
                className="flex aspect-square items-center justify-center rounded-lg text-[2rem] leading-none transition-transform hover:scale-110 hover:bg-tint focus-visible:outline-2 focus-visible:outline-brand motion-reduce:transition-none motion-reduce:hover:scale-100"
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
