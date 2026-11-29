"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Gift, Music, RotateCcw } from "lucide-react";
import { getFlower, getWrap } from "@/lib/catalog";
import { arpeggio, chime } from "@/lib/audio";
import type { Bouquet } from "@/lib/types";
import { Arrangement } from "@/components/art/Arrangement";
import { STAGE, StageBackdrop } from "@/components/art/StageBackdrop";
import { Particles, type ParticlesHandle } from "@/components/fx/Particles";
import { KineticText } from "@/components/fx/KineticText";
import { StoryShareBar } from "@/components/share/StoryShareBar";
import { LockedShareNotice, PreviewWatermark } from "@/components/ui/PreviewWatermark";

interface UnwrapExperienceProps {
  bouquet: Bouquet;
  shareUrl?: string;
  isPreview?: boolean;
}

export function UnwrapExperience({ bouquet, shareUrl, isPreview = false }: UnwrapExperienceProps) {
  const [unwrapped, setUnwrapped] = useState(false);
  const [selectedStem, setSelectedStem] = useState<number | null>(null);
  const [pulse, setPulse] = useState<{ index: number; key: number } | null>(null);
  const particles = useRef<ParticlesHandle>(null);
  const reduce = useReducedMotion();

  const wrap = getWrap(bouquet.wrapId);
  const dark = STAGE[bouquet.style].dark;

  const handleUnwrap = () => {
    setUnwrapped(true);
    arpeggio(0, 6);
    const colors = bouquet.stems.map((id) => getFlower(id, bouquet.customFlowers)?.light ?? "#f7b6c8");
    particles.current?.burst(0.5, 0.42, colors);
  };

  const handleStemTap = (index: number) => {
    chime(index);
    setSelectedStem(index);
    setPulse({ index, key: Date.now() });
  };

  const activeFlower = selectedStem !== null ? getFlower(bouquet.stems[selectedStem], bouquet.customFlowers) : null;
  const noteText = bouquet.note.message.trim() || "Picked these stems just for you. Tap any flower to hear its chime and meaning.";

  return (
    <div className="relative flex min-h-[calc(100svh-4rem)] flex-col items-center justify-center overflow-hidden px-4 py-8">
      <StageBackdrop style={bouquet.style} />
      <Particles ref={particles} kind={STAGE[bouquet.style].particles} />
      {isPreview && <PreviewWatermark dark={dark} />}

      <div className="relative z-10 mx-auto flex w-full max-w-2xl flex-col items-center gap-6">
        {/* Interactive Bouquet Stage */}
        <div className="relative flex w-full max-w-[380px] items-center justify-center">
          <motion.div
            animate={unwrapped ? { scale: 1, opacity: 1 } : { scale: 0.92, opacity: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="w-full"
          >
            <Arrangement
              bouquet={bouquet}
              interactive={unwrapped}
              onStemTap={handleStemTap}
              pulse={pulse}
              className="mx-auto h-auto w-full drop-shadow-[0_24px_38px_rgba(10,31,24,0.35)]"
              label="Your wrapped digital bouquet"
            />
          </motion.div>

          {/* Interactive Wrapping Paper Overlay before unwrap */}
          <AnimatePresence>
            {!unwrapped && (
              <motion.div
                initial={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45 }}
                className="absolute inset-0 flex flex-col items-center justify-center"
              >
                <div className="relative flex h-[340px] w-[260px] items-center justify-center overflow-hidden rounded-[28px] shadow-[0_24px_60px_-15px_rgba(10,31,24,0.6)]">
                  {/* Left paper fold */}
                  <motion.div
                    exit={reduce ? { opacity: 0 } : { x: "-105%", rotate: -14 }}
                    transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute inset-y-0 left-0 w-1/2 border-r border-black/10"
                    style={{ background: `linear-gradient(135deg, ${wrap.paper}, ${wrap.shade})` }}
                  />
                  {/* Right paper fold */}
                  <motion.div
                    exit={reduce ? { opacity: 0 } : { x: "105%", rotate: 14 }}
                    transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute inset-y-0 right-0 w-1/2 border-l border-black/10"
                    style={{ background: `linear-gradient(225deg, ${wrap.paper}, ${wrap.shade})` }}
                  />
                  {/* Horizontal ribbon */}
                  <motion.div
                    exit={{ scaleX: 0, opacity: 0 }}
                    transition={{ duration: 0.35 }}
                    className="absolute inset-x-0 top-1/2 h-5 -translate-y-1/2 shadow-sm"
                    style={{ background: wrap.ribbon }}
                  />
                  {/* Vertical ribbon */}
                  <motion.div
                    exit={{ scaleY: 0, opacity: 0 }}
                    transition={{ duration: 0.35 }}
                    className="absolute inset-y-0 left-1/2 w-5 -translate-x-1/2 shadow-sm"
                    style={{ background: wrap.ribbon }}
                  />

                  {/* Center untie button */}
                  <motion.button
                    type="button"
                    onClick={handleUnwrap}
                    whileHover={reduce ? undefined : { scale: 1.06 }}
                    whileTap={reduce ? undefined : { scale: 0.94 }}
                    className="relative z-10 flex flex-col items-center gap-1.5 rounded-2xl bg-kraft-50 px-5 py-3.5 text-ink shadow-xl ring-2 ring-black/10"
                  >
                    <Gift className="size-5 text-tissue" />
                    <span className="font-display text-sm font-bold">Untie ribbon</span>
                    {bouquet.note.to && <span className="font-hand text-base text-ink-soft">For {bouquet.note.to}</span>}
                  </motion.button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Floriography stem chime card + Personal Note */}
        {unwrapped && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-lg space-y-3"
          >
            <div className="bezel-outer">
              <div className="bezel-inner bg-cream-50/95 p-6">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="font-serif text-3xl italic text-ink">
                    {bouquet.note.to ? `Dear ${bouquet.note.to},` : "For you,"}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setUnwrapped(false);
                      setSelectedStem(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-ink-soft transition-colors hover:bg-cream-200 hover:text-ink"
                  >
                    <RotateCcw className="size-3" />
                    Re-wrap
                  </button>
                </div>
                <p className={`mt-3 font-serif text-2xl leading-snug text-ink ${isPreview ? "select-none blur-[5px]" : ""}`}>
                  <KineticText text={noteText} delay={0.15} />
                </p>
                {isPreview && (
                  <p className="mt-2 text-xs font-medium text-ink-soft">
                    Personal letter is sealed in preview. Wrap &amp; pay to unlock the full message.
                  </p>
                )}
                {bouquet.note.from && !isPreview && (
                  <p className="mt-4 text-right font-hand text-xl font-semibold text-ink-soft">With love, {bouquet.note.from}</p>
                )}
              </div>
            </div>

            <div
              className={`flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs backdrop-blur-md ${
                dark ? "bg-leaf-950/65 text-leaf-100" : "bg-white/75 text-ink"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Music className="size-4 shrink-0 text-tissue" />
                {activeFlower ? (
                  <div>
                    <span className="font-semibold">{activeFlower.name}:</span> {activeFlower.meaning}
                  </div>
                ) : (
                  <span>Tap any flower above to play its music-box chime and reveal its meaning.</span>
                )}
              </div>
            </div>

            {isPreview ? (
              <LockedShareNotice dark={dark} />
            ) : (
              <StoryShareBar bouquet={bouquet} shareUrl={shareUrl} darkSurface={dark} />
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
}
