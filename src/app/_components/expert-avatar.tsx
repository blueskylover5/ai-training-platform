import type { ExpertPlatform } from "@/experts/demo";

/** Tile colours: decoration only, never meaning. Each pair has at least 7:1 contrast. */
const tones = [
  "bg-brand-wash text-brand-ink",
  "bg-accent-wash text-[#7c2d12]",
  "bg-good-wash text-[#14532d]",
  "bg-[#e0f2fe] text-[#0c4a6e]",
  "bg-[#fce7f3] text-[#831843]",
  "bg-[#ede9fe] text-[#4c1d95]",
];
const toneClass = (tone: number) => tones[Math.abs(tone) % tones.length];

/** The first letter or digit of a name, for placeholder icons. */
const firstCharacter = (name: string) => (name.match(/[\p{L}\p{N}]/u)?.[0] ?? "?").toUpperCase();

/**
 * A placeholder icon for an AI training platform (owner's request, 30 November 2026): a chip with
 * the platform's first letter on a coloured tile. Stands in for each expert's picture until real
 * experts and artwork exist. The platform's name always sits next to it, so it is hidden from
 * screen readers.
 */
export function PlatformIcon({ platform, tone, size = "md" }: { platform: ExpertPlatform; tone: number; size?: "sm" | "md" | "lg" }) {
  const box = { sm: "size-10 rounded-xl", md: "size-14 rounded-2xl", lg: "size-16 rounded-2xl" }[size];
  return (
    <span aria-hidden="true" className={`flex shrink-0 items-center justify-center ${box} ${toneClass(tone)}`}>
      <svg viewBox="0 0 48 48" className="size-[78%]" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
        {/* Pins on four sides. */}
        {[18, 24, 30].map((p) => (
          <g key={p}>
            <path d={`M${p} 6v5M${p} 37v5M6 ${p}h5M37 ${p}h5`} />
          </g>
        ))}
        <rect x="11" y="11" width="26" height="26" rx="6" className="fill-white/70" />
        <text
          x="24"
          y="25"
          textAnchor="middle"
          dominantBaseline="central"
          fill="currentColor"
          stroke="none"
          fontSize="15"
          fontWeight="700"
          fontFamily="var(--font-geist-sans), system-ui, sans-serif"
        >
          {firstCharacter(platform.name)}
        </text>
      </svg>
    </span>
  );
}

/** A member's initials in a circle: what experts see next to a member's name. */
export function MemberAvatar({ initials, tone, size = "md" }: { initials: string; tone: number; size?: "sm" | "md" }) {
  const dimensions = { sm: "size-9 text-sm", md: "size-12 text-base" }[size];
  return (
    <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-full font-bold ${dimensions} ${toneClass(tone)}`}>
      {initials}
    </span>
  );
}

/** Says plainly that a profile is a made-up example (EXP-13). */
export function DemoTag({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full bg-tint px-2.5 py-0.5 text-xs font-semibold text-ink-2 ring-1 ring-line ${className}`}
    >
      Demo
    </span>
  );
}
