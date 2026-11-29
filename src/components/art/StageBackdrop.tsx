import type { CSSProperties } from "react";
import type { ArtStyle } from "@/lib/types";
import type { ParticleKind } from "@/components/fx/Particles";

export const STAGE: Record<ArtStyle, { style: CSSProperties; particles: ParticleKind; dark: boolean }> = {
  pixel: {
    style: {
      background:
        "linear-gradient(180deg,#1b1640 0 20%,#262056 20% 36%,#352b72 36% 50%,#58388a 50% 61%,#94508f 61% 69%,#d9727a 69% 75%,#f2a46a 75% 79%,#1f4a3b 79% 100%)",
    },
    particles: "pixel",
    dark: true,
  },
  minimalist: {
    style: { backgroundColor: "#f2ece0", backgroundImage: "var(--grain, none)" },
    particles: "none",
    dark: false,
  },
  aesthetic: {
    style: {
      background:
        "radial-gradient(circle at 18% 18%,#ffd3e2 0,transparent 42%),radial-gradient(circle at 84% 26%,#ddd2ff 0,transparent 44%),radial-gradient(circle at 50% 96%,#cdf4e3 0,transparent 52%),#fbeef3",
    },
    particles: "petals",
    dark: false,
  },
  creative: {
    style: { background: "#f2b233" },
    particles: "none",
    dark: false,
  },
  unique: {
    style: {
      background: "linear-gradient(118deg,rgba(255,255,255,0.06) 0 38%,transparent 38%),linear-gradient(135deg,#36427c 0 50%,#2c366a 50% 100%)",
    },
    particles: "dust",
    dark: true,
  },
  innovative: {
    style: { background: "radial-gradient(circle at 50% 38%,#16385a 0,#0a1828 48%,#050b14 100%)" },
    particles: "spores",
    dark: true,
  },
};

/** Style-specific scenery that sits behind the arrangement. */
export function StageBackdrop({ style }: { style: ArtStyle }) {
  return (
    <div className="absolute inset-0" style={STAGE[style].style} aria-hidden="true">
      {style === "pixel" && (
        <svg className="absolute right-[12%] top-[10%] h-[12%] w-auto" viewBox="0 0 7 7" shapeRendering="crispEdges">
          <path d="M2 0h3v1h1v1h1v3h-1v1h-1v1h-3v-1h-1v-1h-1v-3h1v-1h1z" fill="#fff4c9" />
          <path d="M3 2h1v1h-1zM4 4h1v1h-1z" fill="#e6d79c" />
        </svg>
      )}
      {style === "creative" && (
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice">
          <defs>
            <filter id="stage-cut" x="-10%" y="-10%" width="120%" height="120%">
              <feDropShadow dx="2" dy="4" stdDeviation="3" floodColor="#5a3a06" floodOpacity="0.3" />
            </filter>
          </defs>
          <path d="M-20 60 L120 20 L190 90 L150 190 L30 210 L-20 150Z" fill="#1f8a8a" filter="url(#stage-cut)" />
          <path d="M260 -10 L420 -10 L420 170 L330 150 L280 70Z" fill="#e3528a" filter="url(#stage-cut)" />
          <path d="M-10 380 L140 340 L260 400 L420 360 L420 520 L-10 520Z" fill="#fbf3e0" filter="url(#stage-cut)" />
          <path d="M300 250 L370 230 L400 300 L340 330Z" fill="#2b1e14" opacity="0.85" filter="url(#stage-cut)" />
        </svg>
      )}
      {style === "unique" && (
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 400 500" preserveAspectRatio="none">
          <path d="M0 500 L400 330 L400 500Z" fill="#232c58" />
          <path d="M0 0 L140 0 L0 160Z" fill="#3d4a88" />
        </svg>
      )}
      {style === "innovative" && (
        <div className="absolute left-1/2 top-[38%] h-[70%] w-[70%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#7ef0d8]/15 shadow-[0_0_80px_10px_rgba(126,240,216,0.08)_inset]" />
      )}
    </div>
  );
}
