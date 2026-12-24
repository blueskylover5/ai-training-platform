"use client";

import {
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from "react";
import { formatSize, tooBigMessage } from "@/chat/files";
import { composerIconButton, EmojiPicker, StickerPicker } from "./emoji-picker";

/** What the message box needs to know, passed in so server-only configuration never reaches the browser. */
export interface ComposerSettings {
  messageMaxChars: number;
  attachmentMaxBytes: number;
  /** Photos and screenshots bigger than this, or wider or taller than `imageMaxSide`, are shrunk first. */
  shrinkOverBytes: number;
  imageMaxSide: number;
  imageQuality: number;
}

/** Lets the chat put a suggested first message in the box. */
export interface ComposerHandle {
  fill: (text: string) => void;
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
  /** A short line under the box. */
  help?: ReactNode;
  handle?: Ref<ComposerHandle>;
}

/**
 * The box to write in (CHT-02), laid out like a messenger app's (owner's request, 24 December 2026):
 * a button for a file (CHT-10; pasting a screenshot or dropping a file on the box works too), a
 * rounded box that grows as you write, with emoji and stickers in it (CHT-11), and a round Send
 * button. With a keyboard, Enter sends and Shift+Enter starts a new line; on a touch screen Enter
 * starts a new line and the Send button sends, as people expect on a phone.
 */
export function ChatComposer({ inputId, label, labelVisible = false, placeholder, settings, onSend, error, help, handle }: ChatComposerProps) {
  const [draft, setDraft] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const pickerRef = useRef<HTMLInputElement>(null);
  const touchScreen = useRef(false);

  useEffect(() => {
    touchScreen.current = window.matchMedia("(pointer: coarse)").matches;
  }, []);

  useImperativeHandle(handle, () => ({
    fill: (text: string) => {
      setDraft(text.slice(0, settings.messageMaxChars));
      requestAnimationFrame(() => {
        const box = boxRef.current;
        if (!box) return;
        box.focus();
        box.selectionStart = box.selectionEnd = box.value.length;
      });
    },
  }), [settings.messageMaxChars]);

  // The box grows with what is written, up to about six lines, then scrolls.
  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    box.style.height = "auto";
    box.style.height = `${box.scrollHeight}px`;
  }, [draft]);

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
    // Not while an input method is composing text, and not on a touch screen.
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing && !touchScreen.current) {
      event.preventDefault();
      void send();
    }
  };

  const carriesFiles = (event: DragEvent) => Array.from(event.dataTransfer.types).includes("Files");
  const nearLimit = draft.length > settings.messageMaxChars * 0.8;
  const shown = error ?? problem;
  const canSend = !sending && !preparing && (draft.trim() !== "" || file !== null);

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
      className={`relative z-10 shrink-0 border-t border-line/80 bg-surface/90 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-xl sm:px-3 sm:pt-3 sm:pb-3 ${
        dragging ? "outline-2 -outline-offset-4 outline-brand outline-dashed" : ""
      }`}
    >
      {shown && (
        <p role="alert" className="mx-1 mb-2 animate-fade-up rounded-xl border border-error/40 bg-error-wash px-3.5 py-2.5 text-sm leading-6 text-ink">
          {shown}
        </p>
      )}
      <label htmlFor={inputId} className={labelVisible ? "mx-1 mb-2 block text-sm font-medium text-ink" : "sr-only"}>
        {label}
      </label>

      {file && (
        <div className="mx-1 mb-2 flex animate-fade-up items-center gap-3 rounded-2xl bg-tint p-2 pr-2.5 ring-1 ring-line">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element -- a picture from the visitor's own device
            <img src={preview} alt="" className="size-12 shrink-0 rounded-xl bg-white object-cover ring-1 ring-line" />
          ) : (
            <span aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-surface text-ink-2 ring-1 ring-line">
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
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-ink-2 hover:bg-surface hover:text-ink focus-visible:outline-2 focus-visible:outline-brand"
          >
            <span className="sr-only">Remove {file.name}</span>
            <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M5 5l10 10M15 5L5 15" />
            </svg>
          </button>
        </div>
      )}

      <div className="flex items-end gap-1 sm:gap-1.5">
        <button
          type="button"
          onClick={() => pickerRef.current?.click()}
          disabled={sending || preparing}
          title="Attach a file"
          className={`${composerIconButton} mb-[3px]`}
        >
          {preparing ? (
            <span aria-hidden="true" className="size-5 animate-spin rounded-full border-2 border-brand/25 border-t-brand" />
          ) : (
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
          )}
          <span className="sr-only">{preparing ? "Preparing the file…" : "Attach a file"}</span>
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

        <div className="flex min-w-0 flex-1 items-end rounded-[1.375rem] border border-line-strong bg-surface transition-[border-color,box-shadow] focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/15">
          <textarea
            id={inputId}
            ref={boxRef}
            rows={1}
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
            enterKeyHint="enter"
            className="block max-h-36 min-h-11 min-w-0 flex-1 resize-none bg-transparent py-2.5 pr-1 pl-4 text-base leading-6 text-ink placeholder:text-ink-3 focus:outline-none"
          />
          {/* Not positioned, so their panels line up with the whole message box. */}
          <div className="flex shrink-0 items-center self-end pr-0.5 pb-0.5">
            <EmojiPicker onPick={insertEmoji} disabled={sending} />
            <StickerPicker onSend={(sticker) => void sendSticker(sticker)} disabled={sending} />
          </div>
        </div>

        <button
          type="submit"
          disabled={!canSend}
          className="mb-[3px] inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-ink shadow-[0_4px_12px_-4px_rgba(251,169,30,0.7)] transition-[background-color,transform,box-shadow,opacity] duration-200 hover:bg-accent-strong active:scale-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:bg-line-strong disabled:shadow-none motion-reduce:active:scale-100"
        >
          {sending ? (
            <span aria-hidden="true" className="size-5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
          ) : (
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 translate-x-px" fill="currentColor">
              <path d="M3.4 20.4 21 12 3.4 3.6l-.01 6.53L15 12 3.39 13.87z" />
            </svg>
          )}
          <span className="sr-only">{sending ? "Sending…" : "Send"}</span>
        </button>
      </div>

      <div id={`${inputId}-help`} className={help || nearLimit ? "mx-1 mt-1.5 flex items-start justify-between gap-3 text-xs leading-5 text-ink-3" : "sr-only"}>
        {help && <span>{help}</span>}
        {nearLimit && (
          <span className="ml-auto shrink-0 text-ink-2 tabular-nums">
            {draft.length} / {settings.messageMaxChars}
          </span>
        )}
        <span className="sr-only">
          {" "}
          Files up to {formatSize(settings.attachmentMaxBytes)}; you can also paste a screenshot or drop a file here. With a keyboard, Enter
          sends and Shift+Enter starts a new line.
        </span>
      </div>
    </form>
  );
}
