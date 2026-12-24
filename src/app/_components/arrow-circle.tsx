/**
 * The dark round arrow at the end of an orange button (template style, 24 December 2026). Use it
 * inside a `primaryButton` with `buttonSize.arrow`; it nudges right when the button is pointed at,
 * so give the button `group`. Decoration only: the button's words say where it goes.
 */
export function ArrowCircle({ light = false }: { light?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex size-10 shrink-0 items-center justify-center rounded-full transition-transform duration-300 ease-out group-hover:translate-x-0.5 motion-reduce:group-hover:translate-x-0 ${
        light ? "bg-white text-ink" : "bg-ink text-white"
      }`}
    >
      <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M7.5 4.5L13 10l-5.5 5.5" />
      </svg>
    </span>
  );
}
