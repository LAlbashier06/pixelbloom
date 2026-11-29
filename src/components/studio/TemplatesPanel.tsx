"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion, type PanInfo } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { TEMPLATES } from "@/lib/templates";
import { SIZES, styleName } from "@/lib/catalog";
import { bouquetTotal, formatPHP } from "@/lib/pricing";
import type { Bouquet } from "@/lib/types";
import { Arrangement } from "@/components/art/Arrangement";
import { STAGE } from "@/components/art/StageBackdrop";

interface TemplatesPanelProps {
  currentNote: Bouquet["note"];
  onSelect: (next: Bouquet) => void;
}

/** Physical lookbook Card Stack for browsing curated arrangements. */
export function TemplatesPanel({ currentNote, onSelect }: TemplatesPanelProps) {
  const [index, setIndex] = useState(0);
  const reduce = useReducedMotion();
  const totalCards = TEMPLATES.length;

  const step = (dir: 1 | -1) => setIndex((prev) => (prev + dir + totalCards) % totalCards);

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x < -60) step(1);
    else if (info.offset.x > 60) step(-1);
  };

  // Top 3 visible cards in stack order (back -> front)
  const visibleOffsets = [2, 1, 0];
  const activeTemplate = TEMPLATES[index];

  return (
    <div className="space-y-5">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-sm text-ink-soft">
          Flip through curated lookbook cards or drag a card aside to browse.
        </p>
        <span className="font-mono text-xs text-ink-soft tabular">
          {String(index + 1).padStart(2, "0")} / {String(totalCards).padStart(2, "0")}
        </span>
      </div>

      {/* Physical Z-Axis Card Stack */}
      <div className="relative mx-auto h-[370px] w-full max-w-[380px] select-none pt-3">
        <AnimatePresence initial={false} mode="popLayout">
          {visibleOffsets.map((offset) => {
            const cardIdx = (index + offset) % totalCards;
            const t = TEMPLATES[cardIdx];
            const isFront = offset === 0;
            const total = bouquetTotal(t.bouquet);

            return (
              <motion.div
                key={t.id}
                drag={isFront && !reduce ? "x" : false}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.45}
                onDragEnd={isFront ? handleDragEnd : undefined}
                initial={reduce ? false : { scale: 0.92, y: 24, opacity: 0 }}
                animate={{
                  scale: 1 - offset * 0.045,
                  y: offset * 12,
                  rotate: reduce ? 0 : offset === 0 ? 0 : offset === 1 ? 1.8 : -2.2,
                  opacity: isFront ? 1 : 0.72 - offset * 0.14,
                  zIndex: 10 - offset,
                }}
                exit={reduce ? { opacity: 0 } : { x: -220, rotate: -10, opacity: 0 }}
                transition={{ duration: 0.45, ease: [0.32, 0.72, 0, 1] }}
                className={`bezel-outer absolute inset-x-0 top-0 ${isFront ? "cursor-grab active:cursor-grabbing" : "pointer-events-none"}`}
              >
                <div className="bezel-inner flex flex-col overflow-hidden bg-cream-50">
                  <div className="relative flex h-48 items-center justify-center overflow-hidden" style={STAGE[t.bouquet.style].style}>
                    <Arrangement bouquet={t.bouquet} className="h-44 w-auto drop-shadow-[0_12px_20px_rgba(0,0,0,0.22)]" />
                    <span className="absolute right-3 top-3 rounded-full bg-cream-50/90 px-2.5 py-1 font-mono text-[11px] font-semibold text-ink">
                      {formatPHP(total)}
                    </span>
                  </div>

                  <div className="flex flex-col gap-3 p-4">
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-serif text-2xl leading-tight text-ink">{t.name}</h3>
                        <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-ink-soft">
                          {SIZES[t.bouquet.size].label} · {t.bouquet.presentation === "vase" ? "Vase" : "Bouquet"}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-ink-soft">{t.blurb}</p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] font-medium text-sage-700">{styleName(t.bouquet.style)}</span>
                      <button
                        type="button"
                        onClick={() => onSelect({ ...t.bouquet, note: currentNote })}
                        className="group inline-flex items-center gap-2 rounded-full bg-sage-800 py-1.5 pl-4 pr-1.5 text-xs font-semibold text-cream-50 transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-sage-900 active:scale-[0.98]"
                      >
                        <span>Use arrangement</span>
                        <span className="grid size-6 place-items-center rounded-full bg-white/15 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                          <ArrowUpRight className="size-3.5" />
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Stack navigation controls + quick lookbook index */}
      <div className="flex items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={() => step(-1)}
          aria-label="Previous lookbook card"
          className="inline-flex items-center gap-1.5 rounded-full bg-cream-100 px-3.5 py-2 text-xs font-semibold text-ink ring-1 ring-ink/10 transition-colors hover:bg-cream-200"
        >
          <ArrowLeft className="size-3.5" />
          Prev
        </button>

        <div className="flex items-center gap-1.5" role="tablist" aria-label="Lookbook templates">
          {TEMPLATES.map((t, i) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={t.name}
              onClick={() => setIndex(i)}
              className={`h-1.5 rounded-full transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                i === index ? "w-6 bg-sage-800" : "w-1.5 bg-ink/20 hover:bg-ink/40"
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => step(1)}
          aria-label="Next lookbook card"
          className="inline-flex items-center gap-1.5 rounded-full bg-cream-100 px-3.5 py-2 text-xs font-semibold text-ink ring-1 ring-ink/10 transition-colors hover:bg-cream-200"
        >
          Next
          <ArrowRight className="size-3.5" />
        </button>
      </div>

      {/* Subtle quick-pick caption */}
      <p className="text-center text-[11px] text-ink-soft">
        Showing <span className="font-semibold text-ink">{activeTemplate.name}</span> — tap Use arrangement to load it onto the stage.
      </p>
    </div>
  );
}
