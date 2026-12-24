import type { ReactNode } from "react";

/**
 * The small spaced-out orange label over a title, with a short line after it (template style,
 * 24 December 2026). Deep orange on light backgrounds, bright orange on dark ones; `center` for a
 * centred heading. A paragraph by default; `as="h2"` when the label is the section's heading itself.
 */
export function Eyebrow({
  children,
  onDark = false,
  center = false,
  as: Tag = "p",
  id,
  className = "",
}: {
  children: ReactNode;
  onDark?: boolean;
  center?: boolean;
  as?: "p" | "h2";
  id?: string;
  className?: string;
}) {
  return (
    <Tag
      id={id}
      className={`flex items-center gap-3 text-[0.8125rem] leading-5 font-bold tracking-[0.2em] uppercase ${
        onDark ? "text-accent" : "text-brand"
      } ${center ? "justify-center" : ""} ${className}`}
    >
      <span>{children}</span>
      <span aria-hidden="true" className="h-0.5 w-10 shrink-0 rounded-full bg-current" />
    </Tag>
  );
}
