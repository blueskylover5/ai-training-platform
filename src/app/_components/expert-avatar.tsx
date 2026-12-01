import Image from "next/image";
import type { ExpertPlatform } from "@/experts/demo";

/** Tile colours: decoration only, never meaning. Quiet on purpose (fresh design, 1 December 2026); each pair has at least 7:1 contrast. */
const tones = ["bg-brand-wash text-brand-ink", "bg-tint text-ink", "bg-[#eef2f7] text-[#24364f]"];
const toneClass = (tone: number) => tones[Math.abs(tone) % tones.length];

/** The first letter or digit of a name, for placeholder icons. */
const firstCharacter = (name: string) => (name.match(/[\p{L}\p{N}]/u)?.[0] ?? "?").toUpperCase();

/**
 * An AI training platform's icon, standing in for each expert's picture: the platform's own logo
 * (owner's request, 1 December 2026), or where we have none, a placeholder chip with the platform's
 * first letter on a coloured tile (owner's request, 30 November 2026). The platform's name always
 * sits next to it, so it is hidden from screen readers.
 */
export function PlatformIcon({ platform, tone, size = "md" }: { platform: ExpertPlatform; tone: number; size?: "sm" | "md" | "lg" }) {
  const box = { sm: "size-10 rounded-lg", md: "size-12 rounded-xl", lg: "size-14 rounded-xl" }[size];
  if (platform.logo) {
    const pixels = { sm: 40, md: 48, lg: 56 }[size];
    return (
      <Image
        src={platform.logo}
        alt=""
        aria-hidden="true"
        width={pixels}
        height={pixels}
        className={`shrink-0 bg-white object-contain ring-1 ring-line ${box}`}
      />
    );
  }
  return (
    <span aria-hidden="true" className={`flex shrink-0 items-center justify-center ring-1 ring-line ${box} ${toneClass(tone)}`}>
      <svg viewBox="0 0 48 48" className="size-[78%]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.85">
        {/* Pins on four sides. */}
        {[18, 24, 30].map((p) => (
          <g key={p}>
            <path d={`M${p} 6v5M${p} 37v5M6 ${p}h5M37 ${p}h5`} />
          </g>
        ))}
        <rect x="11" y="11" width="26" height="26" rx="6" className="fill-white" />
        <text
          x="24"
          y="25"
          textAnchor="middle"
          dominantBaseline="central"
          fill="currentColor"
          stroke="none"
          fontSize="17"
          fontWeight="600"
          fontFamily="var(--font-newsreader), Georgia, serif"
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
      className={`inline-flex items-center rounded-md bg-tint px-1.5 py-0.5 text-xs font-medium text-ink-2 ring-1 ring-line ${className}`}
    >
      Demo
    </span>
  );
}
