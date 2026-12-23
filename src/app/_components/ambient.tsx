/**
 * The animated background (owner's request, 24 December 2026): three soft colour clouds drifting
 * slowly behind a faint dot grid. Pure CSS (see `.ambient-*` in globals.css), decoration only.
 * Put it first inside a box with `relative isolate overflow-hidden`; `dark` suits dark panels.
 */
export function Ambient({ dark = false, className = "" }: { dark?: boolean; className?: string }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-0 -z-10 overflow-hidden ${dark ? "ambient-dark" : ""} ${className}`}>
      <div className="ambient-blob" />
      <div className="ambient-blob" />
      <div className="ambient-blob" />
      <div className="ambient-grid" />
    </div>
  );
}
