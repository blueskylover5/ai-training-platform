import Image from "next/image";
import type { DemoExpert, ExpertPlatform } from "@/experts/demo";

/** Avatar colours: decoration only, never meaning. Each pair has at least 7:1 contrast. */
const tones = [
  "bg-brand-wash text-brand-ink",
  "bg-accent-wash text-[#7c2d12]",
  "bg-good-wash text-[#14532d]",
  "bg-[#e0f2fe] text-[#0c4a6e]",
  "bg-[#fce7f3] text-[#831843]",
  "bg-[#ede9fe] text-[#4c1d95]",
];

/** Demo experts have no photos, so their initials stand in. The name always sits next to it. */
export function ExpertAvatar({
  expert,
  size = "md",
}: {
  expert: Pick<DemoExpert, "initials" | "tone">;
  size?: "sm" | "md" | "lg";
}) {
  const dimensions = { sm: "size-9 text-sm", md: "size-12 text-base", lg: "size-14 text-lg" }[size];
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full font-bold ${dimensions} ${tones[expert.tone % tones.length]}`}
    >
      {expert.initials}
    </span>
  );
}

/** A platform's icon in a white circle, or its first letter when we have no icon. */
export function PlatformBadge({ platform, eager = false }: { platform: ExpertPlatform; eager?: boolean }) {
  return (
    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-white ring-1 ring-line">
      {platform.logo ? (
        <Image src={platform.logo} alt="" width={16} height={16} loading={eager ? "eager" : "lazy"} className="size-4 object-contain" />
      ) : (
        <span aria-hidden="true" className="text-xs font-bold text-brand-deep">
          {platform.name.charAt(0)}
        </span>
      )}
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
