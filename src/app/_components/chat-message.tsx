import type { ChatMessage } from "@/chat/conversations";
import { fileAddress, formatSize, type ChatAttachment } from "@/chat/files";
import { bigEmojiCount } from "./emoji";

/**
 * One message's content: its file, if any (CHT-10), then its text, or a big sticker (CHT-11). `filesBase` is where files open:
 * "/api/chat/files" for members and experts, "/admin/api/chats/files" on the admin pages.
 * `onMediaLoad` lets the list keep the newest message in view once a picture has its height.
 */
export function MessageContent({
  message,
  mine,
  filesBase,
  onMediaLoad,
}: {
  message: ChatMessage;
  mine: boolean;
  filesBase: string;
  onMediaLoad?: () => void;
}) {
  // A sticker, or a message of only 1 to 3 emoji, shows large without a bubble (CHT-11).
  const bigEmoji = bigEmojiCount(message.body);
  return (
    <div className={`flex max-w-full flex-col gap-1.5 ${mine ? "items-end" : "items-start"}`}>
      {message.attachment && <Attachment attachment={message.attachment} filesBase={filesBase} onMediaLoad={onMediaLoad} />}
      {bigEmoji > 0 ? (
        <p className={`px-1 py-0.5 leading-tight ${bigEmoji === 1 ? "text-7xl" : "text-5xl"}`}>{message.body.trim()}</p>
      ) : message.body !== "" && (
        <p
          className={`rounded-2xl px-4 py-2.5 text-base leading-7 break-words whitespace-pre-wrap ${
            mine ? "rounded-br-md bg-brand text-white" : "rounded-bl-md bg-surface text-ink ring-1 ring-line"
          }`}
        >
          {message.body}
        </p>
      )}
    </div>
  );
}

function Attachment({ attachment, filesBase, onMediaLoad }: { attachment: ChatAttachment; filesBase: string; onMediaLoad?: () => void }) {
  if (attachment.image) {
    return (
      <a
        href={fileAddress(filesBase, attachment.id)}
        target="_blank"
        rel="noopener"
        className="block max-w-full overflow-hidden rounded-2xl bg-surface ring-1 ring-line hover:no-underline hover:ring-line-strong"
      >
        {/* A private file of this site, sized as it comes: next/image can't fetch it without the visitor's login. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={fileAddress(filesBase, attachment.id)}
          alt={attachment.name}
          loading="lazy"
          onLoad={onMediaLoad}
          className="block max-h-72 w-auto max-w-full min-w-24 object-contain"
        />
        <span className="sr-only"> (opens the full picture in a new tab)</span>
      </a>
    );
  }
  return (
    <a
      href={fileAddress(filesBase, attachment.id, true)}
      download={attachment.name}
      className="flex max-w-full items-center gap-3 rounded-2xl bg-surface px-3.5 py-3 text-ink ring-1 ring-line hover:no-underline hover:ring-line-strong"
    >
      <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-wash text-brand-ink">
        <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
          <path d="M5 2.75h6.5L15.25 6.5v10.75H5z" />
          <path d="M11.5 2.75V6.5h3.75" />
        </svg>
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold">{attachment.name}</span>
        <span className="block text-xs text-ink-3">
          {formatSize(attachment.size)} · <span className="font-medium text-link">Download</span>
        </span>
      </span>
    </a>
  );
}
