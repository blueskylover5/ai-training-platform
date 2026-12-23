import type { ReactNode } from "react";
import { Credit } from "./credit";
import { panelTitle } from "./typography";

/**
 * A chart with what it counts and its sample size (TRD-06), a data table (TRD-10)
 * and the credit line (TRD-04).
 */
export function ChartCard({
  id,
  title,
  description,
  dataDate,
  table,
  moreLabel,
  children,
  headingLevel = "h2",
}: {
  id: string;
  title: string;
  description: ReactNode;
  dataDate: string;
  table: ReactNode;
  /** The words on the button that opens the table, for example "View all 62 platforms". */
  moreLabel?: string;
  children: ReactNode;
  /** h3 when the card sits inside a page section that has its own h2. */
  headingLevel?: "h2" | "h3";
}) {
  const Heading = headingLevel;
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="scroll-mt-8 rounded-2xl border border-line bg-surface p-5 shadow-[0_24px_60px_-48px_rgba(17,22,20,0.35)] sm:p-8 lg:p-10"
    >
      <Heading id={`${id}-title`} className={panelTitle}>
        <a href={`#${id}`} className="text-ink hover:no-underline">
          {title}
        </a>
      </Heading>
      <p className="mt-3 max-w-3xl text-base leading-7 text-ink-2 sm:text-lg sm:leading-8">{description}</p>
      <div className="mt-8 sm:mt-10">{children}</div>
      <DataExtras dataDate={dataDate} table={table} moreLabel={moreLabel} />
    </section>
  );
}

/**
 * The data table behind a chart (TRD-10) and the credit line (TRD-04); also for charts outside a
 * ChartCard. The table stays closed behind a "View more" button (owner's request, 23 November 2026),
 * so each section shows its summary first.
 */
export function DataExtras({
  dataDate,
  table,
  moreLabel = "View the full table",
  className = "",
}: {
  dataDate: string;
  table: ReactNode;
  moreLabel?: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <details className="group mt-8 text-base">
        <summary className="inline-flex h-11 cursor-pointer list-none items-center gap-2 rounded-lg border border-line-strong bg-surface px-5 font-semibold text-ink select-none hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand [&::-webkit-details-marker]:hidden">
          <span className="group-open:hidden">{moreLabel}</span>
          <span className="hidden group-open:inline">Show less</span>
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 text-ink-2 transition-transform group-open:rotate-180">
            <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </summary>
        <div className="mt-5 overflow-x-auto">{table}</div>
      </details>
      <Credit dataDate={dataDate} className="mt-5" />
    </div>
  );
}

/** A plain data table: first column is the name, the rest are right-aligned numbers. */
export function DataTable({
  caption,
  columns,
  rows,
}: {
  caption: string;
  columns: string[];
  rows: Array<{ key: string; cells: ReactNode[] }>;
}) {
  return (
    <table className="w-full min-w-[30rem] border-collapse text-left text-base">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr className="border-b border-line text-ink-2">
          {columns.map((c, i) => (
            <th key={c} scope="col" className={`py-3 pr-5 font-medium ${i > 0 ? "text-right" : ""}`}>
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.key} className="border-b border-line last:border-0">
            {row.cells.map((cell, i) =>
              i === 0 ? (
                <th key={i} scope="row" className="py-3 pr-5 font-normal text-ink">
                  {cell}
                </th>
              ) : (
                <td key={i} className="py-3 pr-5 text-right tabular-nums text-ink">
                  {cell}
                </td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
