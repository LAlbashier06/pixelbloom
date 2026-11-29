"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Droplets, Moon, Music, Sun, Sunset } from "lucide-react";
import { getFlower } from "@/lib/catalog";
import { DAYPARTS, daypartFor, type Daypart } from "@/lib/daypart";
import { arpeggio, chime } from "@/lib/audio";
import type { Bouquet } from "@/lib/types";
import { Arrangement } from "@/components/art/Arrangement";
import { Particles, type ParticlesHandle } from "@/components/fx/Particles";
import { KineticText } from "@/components/fx/KineticText";
import { StoryShareBar } from "@/components/share/StoryShareBar";
import { LockedShareNotice, PreviewWatermark } from "@/components/ui/PreviewWatermark";

interface WindowsillExperienceProps {
  bouquet: Bouquet;
  shareUrl?: string;
  isPreview?: boolean;
}

const TIME_OPTIONS: { id: Daypart; label: string; icon: typeof Sun }[] = [
  { id: "morning", label: "Morning", icon: Sun },
  { id: "golden", label: "Golden Hour", icon: Sunset },
  { id: "night", label: "Night", icon: Moon },
];

export function WindowsillExperience({ bouquet, shareUrl, isPreview = false }: WindowsillExperienceProps) {
  const [daypart, setDaypart] = useState<Daypart>(() => daypartFor());
  const [bloom, setBloom] = useState(0.38);
  const [watering, setWatering] = useState(false);
  const [fullCelebrated, setFullCelebrated] = useState(false);
  const [selectedStem, setSelectedStem] = useState<number | null>(null);
  const [pulse, setPulse] = useState<{ index: number; key: number } | null>(null);
  const particles = useRef<ParticlesHandle>(null);
  const reduce = useReducedMotion();

  const dp = DAYPARTS[daypart];
  const night = daypart === "night";

  useEffect(() => {
    if (!watering) return;
    const id = window.setInterval(() => {
      particles.current?.pour(0.5, 0.28);
      setBloom((prev) => {
        const next = Math.min(1, prev + 0.045);
        if (next >= 1 && !fullCelebrated) {
          setFullCelebrated(true);
          arpeggio(2, 5);
          particles.current?.burst(
            0.5,
            0.42,
            bouquet.stems.map((s) => getFlower(s, bouquet.customFlowers)?.light ?? "#f7b6c8"),
          );
        }
        return next;
      });
    }, 65);
    return () => window.clearInterval(id);
  }, [watering, fullCelebrated, bouquet.stems]);

  const handleStemTap = (index: number) => {
    chime(index);
    setSelectedStem(index);
    setPulse({ index, key: Date.now() });
  };

  const activeFlower = selectedStem !== null ? getFlower(bouquet.stems[selectedStem], bouquet.customFlowers) : null;
  const noteText = bouquet.note.message.trim() || "Place these on your windowsill. Hold the watering can to help them bloom, and tap any stem for a chime.";
  const bloomPct = Math.round(bloom * 100);

  return (
    <div
      className="relative flex min-h-[calc(100svh-4rem)] flex-col items-center justify-between overflow-hidden px-4 py-6 transition-all duration-700"
      style={{ background: dp.wall }}
    >
      {isPreview && <PreviewWatermark dark={night} />}
      {/* Window pane + sky behind the vase */}
      <div className="pointer-events-none absolute inset-x-0 top-6 flex justify-center px-4" aria-hidden="true">
        <div
          className="relative h-[370px] w-full max-w-[540px] overflow-hidden rounded-t-[28px] border-[10px] border-[#f4ecd8]/90 shadow-inner transition-all duration-700"
          style={{ background: dp.sky }}
        >
          {/* Window mullions */}
          <div className="absolute inset-y-0 left-1/2 w-2 -translate-x-1/2 bg-[#f4ecd8]/80" />
          <div className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 bg-[#f4ecd8]/80" />
          {/* Night stars */}
          {night && (
            <div className="absolute inset-0 opacity-80">
              {[
                [18, 20],
                [35, 14],
                [68, 24],
                [82, 16],
                [24, 42],
                [76, 38],
              ].map(([x, y], i) => (
                <span
                  key={i}
                  className="absolute size-1 rounded-full bg-[#fff6cf]"
                  style={{ left: `${x}%`, top: `${y}%` }}
                />
              ))}
            </div>
          )}
          {/* Sunbeams */}
          {dp.beamOpacity > 0 && (
            <div
              className="sunbeam absolute -inset-12 rotate-[-18deg]"
              style={{
                ["--beam-o" as string]: dp.beamOpacity,
                background: `linear-gradient(90deg, transparent 10%, ${dp.beam} 35%, transparent 55%, ${dp.beam} 75%, transparent 92%)`,
              }}
            />
          )}
        </div>
      </div>

      {/* Warm desk lamp glow at night */}
      {night && (
        <div
          className="pointer-events-none absolute bottom-20 left-1/2 h-[380px] w-[480px] -translate-x-1/2 rounded-full opacity-55 blur-3xl"
          style={{ background: "radial-gradient(circle, rgba(246,196,112,0.55) 0%, transparent 70%)" }}
          aria-hidden="true"
        />
      )}

      <Particles ref={particles} kind={bouquet.style === "pixel" ? "pixel" : dp.particles} />

      {/* Top Lighting Switcher */}
      <div className="relative z-10 flex items-center gap-1 rounded-full bg-leaf-950/70 p-1 text-xs backdrop-blur-md">
        {TIME_OPTIONS.map(({ id, label, icon: Icon }) => {
          const active = daypart === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setDaypart(id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-semibold transition-colors ${
                active ? "bg-kraft-100 text-ink" : "text-leaf-200 hover:text-white"
              }`}
            >
              <Icon className="size-3.5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Center Vase on Wooden Windowsill */}
      <div className="relative z-10 my-4 flex w-full max-w-xl flex-col items-center">
        <div className="relative w-full max-w-[340px]">
          <Arrangement
            bouquet={bouquet}
            open={bloom}
            interactive
            onStemTap={handleStemTap}
            pulse={pulse}
            className="mx-auto h-auto w-full drop-shadow-[0_18px_28px_rgba(15,20,25,0.35)]"
            label="Your Living Windowsill digital vase"
          />
        </div>

        {/* Wooden windowsill shelf */}
        <div className="-mt-4 h-5 w-full max-w-[560px] rounded-full bg-gradient-to-b from-[#9c693e] to-[#6e4524] shadow-[0_14px_24px_-8px_rgba(0,0,0,0.5)]" />

        {/* Pour-to-Bloom Watering Ritual Bar */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <motion.button
            type="button"
            onPointerDown={() => setWatering(true)}
            onPointerUp={() => setWatering(false)}
            onPointerLeave={() => setWatering(false)}
            onPointerCancel={() => setWatering(false)}
            onKeyDown={(e) => {
              if (e.key === " " || e.key === "Enter") setWatering(true);
            }}
            onKeyUp={() => setWatering(false)}
            animate={watering && !reduce ? { rotate: -18, scale: 1.04 } : { rotate: 0, scale: 1 }}
            className="inline-flex select-none items-center gap-2 rounded-full bg-leaf-900 px-5 py-2.5 text-xs font-semibold text-leaf-100 shadow-lg transition-colors hover:bg-leaf-800"
          >
            <Droplets className={`size-4 ${watering ? "text-[#9ed8ff]" : "text-marigold"}`} />
            <span>{bloom >= 1 ? "Fully bloomed! Hold to mist" : "Hold to water & bloom"}</span>
          </motion.button>

          <div className="flex items-center gap-2 rounded-full bg-leaf-950/65 px-3.5 py-2 text-xs text-leaf-100 backdrop-blur-md">
            <span className="tabular font-semibold">{bloomPct}% bloom</span>
            <div className="h-1.5 w-20 overflow-hidden rounded-full bg-white/20">
              <div className="h-full rounded-full bg-marigold transition-all duration-150" style={{ width: `${bloomPct}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Note Card + Music-Box Stem Hint */}
      <div className="relative z-10 w-full max-w-lg space-y-2.5">
        <div className="bezel-outer">
          <div className="bezel-inner bg-cream-50/95 p-5">
            <p className="font-serif text-2xl italic text-ink">
              {bouquet.note.to ? `For ${bouquet.note.to},` : "For your windowsill,"}
            </p>
            <p className={`mt-1.5 font-serif text-xl leading-snug text-ink ${isPreview ? "select-none blur-[5px]" : ""}`}>
              <KineticText text={noteText} />
            </p>
            {isPreview && (
              <p className="mt-2 text-xs font-medium text-ink-soft">
                Personal letter is sealed in preview. Wrap &amp; pay to unlock the full message.
              </p>
            )}
            {bouquet.note.from && !isPreview && (
              <p className="mt-2.5 text-right font-hand text-lg font-semibold text-ink-soft">From {bouquet.note.from}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 rounded-2xl bg-leaf-950/70 px-4 py-2.5 text-xs text-leaf-100 backdrop-blur-md">
          <Music className="size-4 shrink-0 text-marigold" />
          {activeFlower ? (
            <div>
              <span className="font-semibold">{activeFlower.name}:</span> {activeFlower.meaning}
            </div>
          ) : (
            <span>Tap any flower in the vase to play its music-box chime and read its floriography meaning.</span>
          )}
        </div>

        {isPreview ? (
          <LockedShareNotice dark={night} />
        ) : (
          <StoryShareBar bouquet={bouquet} shareUrl={shareUrl} daypart={daypart} darkSurface={night} />
        )}
      </div>
    </div>
  );
}
