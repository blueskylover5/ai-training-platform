import { trendsConfig } from "@/config";
import { formatDataDate } from "@/trends/present";

/**
 * TRD-04: "Data: AITraining.jobs open data (CC BY 4.0), [date]", with links. Same wording as creditLine().
 * The licence requires it, so it stays everywhere; since 23 December 2026 (owner's request) it is
 * small and grey, with grey links that keep a faint underline so they still read as links.
 */
export function Credit({ dataDate, className = "" }: { dataDate: string; className?: string }) {
  const { name, url, license, licenseUrl } = trendsConfig.credit;
  return (
    <p
      className={`text-xs leading-5 text-ink-3 [&_a]:text-ink-3 [&_a]:underline [&_a]:decoration-line-strong [&_a:hover]:text-ink-2 [&_a:hover]:decoration-ink-3 ${className}`}
    >
      Data: <a href={url}>{name}</a> (<a href={licenseUrl}>{license}</a>), {formatDataDate(dataDate)}
    </p>
  );
}
