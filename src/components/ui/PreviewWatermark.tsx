"use client";

import { Lock } from "lucide-react";

interface PreviewWatermarkProps {
  dark?: boolean;
  label?: string;
}

/**
 * Subtle repeating diagonal watermark shown over unpaid Studio & preview stages
 * so screenshots or second-phone photos cannot pass as a completed paid gift.
 */
export function PreviewWatermark({ dark = false, label = "Unpaid Preview" }: PreviewWatermarkProps) {
  const stroke = dark ? "rgba(253,251,247,0.16)" : "rgba(31,26,22,0.12)";
  const badgeClass = dark
    ? "bg-sage-950/75 text-cream-50 ring-white/15"
    : "bg-cream-50/88 text-ink ring-ink/10";

  return (
    <div className="pointer-events-none absolute inset-0 z-20 select-none overflow-hidden" aria-hidden="true">
      <svg className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="pb-preview-wm" width="220" height="140" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)">
            <text
              x="12"
              y="62"
              fill={stroke}
              fontSize="12"
              fontWeight="600"
              letterSpacing="0.22em"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            >
              PIXELBLOOM PREVIEW
            </text>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#pb-preview-wm)" />
      </svg>

      <div className="absolute right-3 top-3">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] ring-1 backdrop-blur-md ${badgeClass}`}
        >
          <Lock className="size-3" strokeWidth={2} />
          {label}
        </span>
      </div>
    </div>
  );
}

/**
 * Replaces the Story Share bar during unpaid previews.
 */
export function LockedShareNotice({ dark = false }: { dark?: boolean }) {
  return (
    <div
      className={`flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-center text-xs backdrop-blur-md ${
        dark ? "bg-leaf-950/65 text-leaf-100 ring-1 ring-white/10" : "bg-white/75 text-ink-soft ring-1 ring-ink/10"
      }`}
    >
      <Lock className="size-3.5 shrink-0" strokeWidth={1.8} />
      <span>Wrap &amp; pay in the studio to unlock Story Share and clean 9:16 PNG export.</span>
    </div>
  );
}
