/*
 * TRD-12: a data file saved from a browser. No server imports, so the upload form can use it in
 * the browser too and send only the data, not the whole saved page.
 */

const entities: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

/**
 * A browser asked to save a data file may save the page that shows it instead (a .html file with
 * the data in a <pre> box). Returns the data text inside such a page; any other text comes back as
 * it is, so a file saved as it was served matches a download exactly (TRD-01 keeps one copy).
 */
export function unwrapSavedPage(text: string): string {
  const start = text.replace(/^\uFEFF/, "").trimStart();
  if (!start.startsWith("<")) return text;
  // Some browsers add their own boxes beside the original one, so take the first that holds data.
  const boxes = [...start.matchAll(/<pre\b[^>]*>([\s\S]*?)<\/pre>/gi)].map((m) => pageText(m[1]));
  return boxes.find(isJson) ?? boxes[0] ?? pageText(start.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ""));
}

/** The text a piece of HTML shows: tags dropped, escapes decoded. */
function pageText(html: string): string {
  return html
    .replace(/<[^>]+>/g, "")
    .replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (match, code: string) => {
      if (code[0] === "#") {
        const n = code[1] === "x" || code[1] === "X" ? Number.parseInt(code.slice(2), 16) : Number.parseInt(code.slice(1), 10);
        return Number.isFinite(n) ? String.fromCodePoint(n) : match;
      }
      return entities[code.toLowerCase()] ?? match;
    })
    .trim();
}

export function isJson(text: string): boolean {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
}
