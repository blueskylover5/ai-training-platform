/*
 * Chat files (CHT-10, ADR 0011): the parts both the server and the browser use. Nothing here touches
 * the database, so client components can import it.
 */

/** A file inside a message, as the browser receives it. */
export interface ChatAttachment {
  id: number;
  name: string;
  /** Bytes. */
  size: number;
  /** A picture (PNG, JPEG, GIF or WebP, checked by its content) shown in the chat; anything else is a file to download. */
  image: boolean;
}

/** "820 bytes", "35 KB", "1.4 MB". */
export function formatSize(bytes: number): string {
  if (bytes < 1_000) return `${bytes} ${bytes === 1 ? "byte" : "bytes"}`;
  if (bytes < 1_000_000) return `${Math.round(bytes / 1_000)} KB`;
  return `${(bytes / 1_000_000).toFixed(1).replace(/\.0$/, "")} MB`;
}

/** What to say about a file over the size limit. */
export function tooBigMessage(size: number, maxBytes: number): string {
  const shown = formatSize(size);
  return `Files can be up to ${formatSize(maxBytes)}. ${shown === formatSize(maxBytes) ? "This one is just over that." : `This one is ${shown}.`}`;
}

/** A line about a message for lists: its text, or what it sent when it is only a file. */
export function messagePreview(body: string, attachment?: Pick<ChatAttachment, "name" | "image"> | null): string {
  if (body !== "") return body;
  if (!attachment) return "";
  return `${attachment.image ? "Image" : "File"}: ${attachment.name}`;
}

/** Where the browser fetches a file: members and experts, or the admin pages. */
export const fileAddress = (base: string, id: number, download = false) => `${base}/${id}${download ? "?download=1" : ""}`;
