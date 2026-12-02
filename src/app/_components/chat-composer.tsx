"use client";

import { useEffect, useMemo, useRef, useState, type DragEvent, type KeyboardEvent, type ReactNode } from "react";
import { formatSize, tooBigMessage } from "@/chat/files";
import { composerToolButton, EmojiPicker, StickerPicker } from "./emoji-picker";

/** What the message box needs to know, passed in so server-only configuration never reaches the browser. */
export interface ComposerSettings {
  messageMaxChars: number;
  attachmentMaxBytes: number;
  /** Photos and screenshots bigger than this, or wider or taller than `imageMaxSide`, are shrunk first. */
  shrinkOverBytes: number;
  imageMaxSide: number;
  imageQuality: number;
}

/**
 * Shrinks a big photo or screenshot in the browser before it is sent, as a JPEG no larger than
 * `imageMaxSide` on its longer side. Anything else, or anything that wouldn't get smaller, is sent as it is.
 */
async function shrinkImage(file: File, settings: ComposerSettings): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, settings.imageMaxSide / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size <= settings.shrinkOverBytes) {
      bitmap.close();
      return file;
    }
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const drawing = canvas.getContext("2d");
    if (!drawing) return file;
    // JPEG has no transparency: see-through parts become white rather than black.
    drawing.fillStyle = "#ffffff";
    drawing.fillRect(0, 0, canvas.width, canvas.height);
    drawing.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", settings.imageQuality));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], `${file.name.replace(/\.[^.]+$/, "") || "image"}.jpg`, { type: "image/jpeg" });
  } catch {
    return file;
  }
}

export interface ChatComposerProps {
  inputId: string;
  label: string;
  /** Members see only the box; the admin page shows its label. */
  labelVisible?: boolean;
  placeholder: string;
  settings: ComposerSettings;
  /** Sends the message; resolves to what went wrong, or null once it is sent. */
  onSend: (body: string, file: File | null) => Promise<string | null>;
  /** A problem from elsewhere, such as being logged out. */
  error?: string | null;
  /** A line under the box. */
  help?: ReactNode;
}

/**
 * The box to write in (CHT-02), with a file (CHT-10: the button, pasting a screenshot, or dropping a
 * file on the box), emoji and stickers (CHT-11). Enter sends; Shift+Enter starts a new line.
 */
export function ChatComposer({ inputId, label, labelVisible = false, placeholder, settings, onSend, error, help }: ChatComposerProps) {
  const [draft, setDraft] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const pickerRef = useRef<HTMLInputElement>(null);

  // A small preview of a picture before it is sent.
  const preview = useMemo(() => (file && file.type.startsWith("image/") ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => (preview ? URL.revokeObjectURL(preview) : undefined), [preview]);

  async function attach(picked: File) {
    setProblem(null);
    setPreparing(true);
    try {
      const ready = await shrinkImage(picked, settings);
      if (ready.size === 0) setProblem("That file is empty.");
      else if (ready.size > settings.attachmentMaxBytes) setProblem(tooBigMessage(ready.size, settings.attachmentMaxBytes));
      else setFile(ready);
    } finally {
      setPreparing(false);
    }
  }

  async function send() {
    const body = draft.trim();
    if ((body === "" && !file) || sending || preparing) return;
    setSending(true);
    setProblem(null);
    try {
      const failed = await onSend(body, file);
      if (failed) {
        setProblem(failed);
      } else {
        setDraft("");
        setFile(null);
      }
    } finally {
      setSending(false);
      boxRef.current?.focus();
    }
  }

  /** A sticker goes at once as a message of its own; the text and file being written stay. */
  async function sendSticker(sticker: string) {
    if (sending) return;
    setSending(true);
    setProblem(null);
    try {
      const failed = await onSend(sticker, null);
      if (failed) setProblem(failed);
    } finally {
      setSending(false);
      boxRef.current?.focus();
    }
  }

  function insertEmoji(emoji: string) {
    const box = boxRef.current;
    const start = box?.selectionStart ?? draft.length;
    const end = box?.selectionEnd ?? draft.length;
    const next = draft.slice(0, start) + emoji + draft.slice(end);
    if (next.length > settings.messageMaxChars) return;
    setDraft(next);
    // Put the cursor after the emoji, ready for the next one or for more text.
    requestAnimationFrame(() => {
      if (box) box.selectionStart = box.selectionEnd = start + emoji.length;
    });
  }

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // Not while an input method is composing text.
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void send();
    }
  };

  const carriesFiles = (event: DragEvent) => Array.from(event.dataTransfer.types).includes("Files");
  const nearLimit = draft.length > settings.messageMaxChars * 0.8;
  const shown = error ?? problem;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void send();
      }}
      onDragOver={(event) => {
        if (!carriesFiles(event)) return;
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={(event) => {
        if (!carriesFiles(event)) return;
        event.preventDefault();
        setDragging(false);
        const dropped = event.dataTransfer.files[0];
        if (dropped) void attach(dropped);
      }}
      className={`border-t border-line bg-surface p-4 sm:p-5 ${dragging ? "outline-2 -outline-offset-4 outline-brand outline-dashed" : ""}`}
    >
      {shown && (
        <p role="alert" className="mb-3 rounded-lg border border-error/40 bg-error-wash px-4 py-3 text-base leading-6 text-ink">
          {shown}
        </p>
      )}
      <label htmlFor={inputId} className={labelVisible ? "mb-2 block text-sm font-medium text-ink" : "sr-only"}>
        {label}
      </label>

      {file && (
        <div className="mb-3 flex items-center gap-3 rounded-lg border border-line bg-tint p-2 pr-2.5">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element -- a picture from the visitor's own device
            <img src={preview} alt="" className="size-12 shrink-0 rounded-md bg-white object-cover ring-1 ring-line" />
          ) : (
            <span aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center rounded-md bg-surface text-ink-2 ring-1 ring-line">
              <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                <path d="M5 2.75h6.5L15.25 6.5v10.75H5z" />
                <path d="M11.5 2.75V6.5h3.75" />
              </svg>
            </span>
          )}
          <p className="min-w-0 flex-1 text-sm leading-5">
            <span className="block truncate font-medium text-ink">{file.name}</span>
            <span className="block text-ink-3">{formatSize(file.size)} · sent with your message</span>
          </p>
          <button
            type="button"
            onClick={() => setFile(null)}
            disabled={sending}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-ink-2 hover:bg-surface hover:text-ink focus-visible:outline-2 focus-visible:outline-brand"
          >
            <span className="sr-only">Remove {file.name}</span>
            <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M5 5l10 10M15 5L5 15" />
            </svg>
          </button>
        </div>
      )}

      <div className="flex items-end gap-3">
        <textarea
          id={inputId}
          ref={boxRef}
          rows={2}
          value={draft}
          maxLength={settings.messageMaxChars}
          onChange={(event) => setDraft(event.currentTarget.value)}
          onKeyDown={onKeyDown}
          onPaste={(event) => {
            // A pasted screenshot becomes the file; pasted text (even from Word, which also offers a picture of it) stays text.
            const pasted = event.clipboardData.files[0];
            if (pasted && !Array.from(event.clipboardData.types).includes("text/plain")) {
              event.preventDefault();
              void attach(pasted);
            }
          }}
          placeholder={placeholder}
          aria-describedby={`${inputId}-help`}
          className="block max-h-48 min-h-12 w-full resize-y rounded-lg border border-line-strong bg-surface px-4 py-3 text-base leading-6 text-ink placeholder:text-ink-3 focus:border-brand focus:ring-4 focus:ring-brand/15 focus:outline-none"
        />
        <button
          type="submit"
          disabled={sending || preparing || (draft.trim() === "" && !file)}
          className="inline-flex h-12 shrink-0 items-center justify-center rounded-lg bg-brand px-6 text-base font-semibold text-white transition-colors hover:bg-brand-strong disabled:opacity-50"
        >
          {sending ? "Sending…" : "Send"}
        </button>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <div className="relative -ml-2.5 flex items-center gap-0.5">
          <button type="button" onClick={() => pickerRef.current?.click()} disabled={sending || preparing} className={composerToolButton}>
            <svg aria-hidden="true" viewBox="0 0 20 20" className="size-[1.125rem]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15.5 9.25l-5.9 5.9a3.6 3.6 0 0 1-5.1-5.1l6.4-6.4a2.4 2.4 0 0 1 3.4 3.4l-6.3 6.3a1.2 1.2 0 0 1-1.7-1.7l5.6-5.6" />
            </svg>
            {preparing ? "Preparing…" : "Attach file"}
          </button>
          <input
            ref={pickerRef}
            type="file"
            tabIndex={-1}
            aria-hidden="true"
            className="hidden"
            onChange={(event) => {
              const picked = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              if (picked) void attach(picked);
            }}
          />
          <EmojiPicker onPick={insertEmoji} disabled={sending} />
          <StickerPicker onSend={(sticker) => void sendSticker(sticker)} disabled={sending} />
        </div>
        <p className={`text-sm leading-6 text-ink-3 ${nearLimit ? "text-ink-2 tabular-nums" : "hidden sm:block"}`}>
          {nearLimit ? `${draft.length} / ${settings.messageMaxChars}` : "Enter to send · Shift+Enter for a new line"}
        </p>
      </div>
      <div id={`${inputId}-help`} className="mt-1 text-sm leading-6 text-ink-3">
        {help}
        <span className="sr-only"> Files up to {formatSize(settings.attachmentMaxBytes)}; you can also paste a screenshot or drop a file here.</span>
      </div>
    </form>
  );
}
