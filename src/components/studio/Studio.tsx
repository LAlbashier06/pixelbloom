"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Eye, LayoutGrid, SlidersHorizontal, Sparkles, Volume2, VolumeX } from "lucide-react";
import { getFlower, SIZES, styleName } from "@/lib/catalog";
import { bouquetTotal, formatPHP, sizeStatus } from "@/lib/pricing";
import { DRAFT_KEY, sanitizeBouquet } from "@/lib/storage";
import { arpeggio, chime, isMuted, setMuted } from "@/lib/audio";
import type { Bouquet } from "@/lib/types";
import { Arrangement } from "@/components/art/Arrangement";
import { STAGE, StageBackdrop } from "@/components/art/StageBackdrop";
import { Particles, type ParticlesHandle } from "@/components/fx/Particles";
import { PreviewWatermark } from "@/components/ui/PreviewWatermark";
import { Wordmark } from "@/components/ui/Wordmark";
import { StyleDock } from "./StyleDock";
import { CustomPanel } from "./CustomPanel";
import { TemplatesPanel } from "./TemplatesPanel";
import { FloristPanel } from "./FloristPanel";
import { CheckoutSheet } from "@/components/checkout/CheckoutSheet";
import { GiftViewer } from "@/components/experience/GiftViewer";

const INITIAL_BOUQUET: Bouquet = {
  style: "pixel",
  presentation: "bouquet",
  size: "triple",
  stems: ["rose", "sunflower", "sampaguita"],
  fillers: ["breath", "eucalyptus"],
  wrapId: "kraft",
  vaseId: "jar",
  note: { to: "", from: "", message: "" },
};

type Mode = "custom" | "templates" | "florist";

export function Studio() {
  const [bouquet, setBouquet] = useState<Bouquet>(INITIAL_BOUQUET);
  const [hydrated, setHydrated] = useState(false);
  const [mode, setMode] = useState<Mode>("custom");
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [muted, setMutedState] = useState(() => isMuted());
  const [activeStem, setActiveStem] = useState<number | null>(null);
  const [pulse, setPulse] = useState<{ index: number; key: number } | null>(null);
  const particles = useRef<ParticlesHandle>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const parsed = sanitizeBouquet(JSON.parse(raw));
        if (parsed) setBouquet(parsed);
      }
    } catch {
      // Ignore invalid local draft
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(bouquet));
    } catch {
      // Ignore storage quota errors
    }
  }, [bouquet, hydrated]);

  if (previewing) {
    return <GiftViewer bouquet={bouquet} onClosePreview={() => setPreviewing(false)} />;
  }

  const total = bouquetTotal(bouquet);
  const status = sizeStatus(bouquet);
  const darkStage = STAGE[bouquet.style].dark;
  const tappedFlower = activeStem !== null ? getFlower(bouquet.stems[activeStem], bouquet.customFlowers) : null;

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    setMutedState(next);
  };

  const handleStemTap = (index: number) => {
    chime(index);
    setActiveStem(index);
    setPulse({ index, key: Date.now() });
  };

  const handleApplyPreset = (next: Bouquet) => {
    setBouquet(next);
    setActiveStem(null);
    arpeggio(1, 4);
    particles.current?.burst(
      0.5,
      0.42,
      next.stems.map((id) => getFlower(id, next.customFlowers)?.light ?? "#f7b6c8"),
    );
  };

  const bouquetTitle =
    bouquet.presentation === "vase"
      ? `${SIZES[bouquet.size].label} Living Windowsill`
      : `${SIZES[bouquet.size].label} Wrapped Bouquet`;

  return (
    <div className="min-h-[100dvh] overflow-x-clip bg-cream-50 text-ink">
      {/* Floating Editorial Island Header */}
      <div className="sticky top-0 z-30 px-4 pt-3 sm:px-6 sm:pt-4">
        <header className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 rounded-full bg-cream-50/88 px-4 ring-1 ring-ink/[0.08] shadow-[0_12px_34px_-18px_rgba(31,26,22,0.18)] backdrop-blur-2xl sm:px-5">
          <Wordmark className="text-ink" />

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? "Unmute chimes" : "Mute chimes"}
              className="grid size-9 place-items-center rounded-full bg-cream-100 text-ink-soft transition-colors duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-cream-200 hover:text-ink"
            >
              {muted ? <VolumeX className="size-4" strokeWidth={1.6} /> : <Volume2 className="size-4" strokeWidth={1.6} />}
            </button>

            <button
              type="button"
              onClick={() => setPreviewing(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-sage-50 px-3.5 py-2 text-xs font-semibold text-sage-800 ring-1 ring-sage-800/12 transition-colors duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-sage-100"
            >
              <Eye className="size-3.5" strokeWidth={1.7} />
              <span className="hidden sm:inline">Preview {bouquet.presentation === "vase" ? "Windowsill" : "Unwrap"}</span>
              <span className="sm:hidden">Preview</span>
            </button>

            <span className="rounded-full bg-sage-800 px-3.5 py-2 font-mono text-xs font-semibold text-cream-50 tabular">
              {formatPHP(total)}
            </span>
          </div>
        </header>
      </div>

      {/* Main Split Atelier */}
      <main className="mx-auto grid max-w-7xl gap-8 px-4 pb-16 pt-6 sm:px-6 lg:grid-cols-12 lg:items-start lg:gap-10 lg:pt-8">
        {/* Left: Double-Bezel Stage + Magnetic Art Style Dock */}
        <section className="min-w-0 space-y-4 lg:sticky lg:top-24 lg:col-span-6">
          <div className="flex items-baseline justify-between gap-4 px-1">
            <h1 className="font-serif text-3xl tracking-[-0.02em] text-ink sm:text-4xl">{bouquetTitle}</h1>
            <span className="text-xs font-medium uppercase tracking-[0.12em] text-ink-soft">{styleName(bouquet.style)}</span>
          </div>

          {/* Double-Bezel Stage */}
          <div className="bezel-outer">
            <div className="bezel-inner relative aspect-[4/4.5] max-h-[540px] w-full overflow-hidden">
              <StageBackdrop style={bouquet.style} />
              <Particles ref={particles} kind={STAGE[bouquet.style].particles} />
              <PreviewWatermark dark={darkStage} label="Draft Preview" />

              <div className="relative z-10 flex h-full w-full items-center justify-center p-4">
                <Arrangement
                  bouquet={bouquet}
                  interactive
                  onStemTap={handleStemTap}
                  pulse={pulse}
                  className="h-full max-h-[460px] w-auto drop-shadow-[0_18px_28px_rgba(15,24,20,0.26)]"
                  label="Live flower arrangement preview"
                />
              </div>

              {/* Minimal floriography whisper bar */}
              <div className="pointer-events-none absolute inset-x-4 bottom-4 z-10 flex justify-center">
                <div
                  className={`max-w-md rounded-full px-4 py-1.5 text-center text-xs backdrop-blur-md ${
                    darkStage ? "bg-sage-950/65 text-cream-50" : "bg-cream-50/85 text-ink"
                  }`}
                >
                  {tappedFlower ? (
                    <span>
                      <strong className="font-semibold">{tappedFlower.name}:</strong> {tappedFlower.meaning}
                    </span>
                  ) : (
                    <span>Tap any bloom to hear its chime and meaning</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <StyleDock value={bouquet.style} onChange={(style) => setBouquet({ ...bouquet, style })} />
        </section>

        {/* Right: Editorial Atelier Counter (no nested cards-inside-cards) */}
        <section className="flex min-w-0 flex-col rounded-[2rem] bg-cream-100/75 ring-1 ring-ink/[0.07] lg:col-span-6">
          {/* Creation Mode Bar */}
          <div className="border-b border-ink/[0.08] px-5 py-4 sm:px-7">
            <div className="grid grid-cols-3 gap-1 rounded-full bg-cream-200/70 p-1">
              {(
                [
                  ["custom", "Custom", SlidersHorizontal],
                  ["templates", "Lookbook", LayoutGrid],
                  ["florist", "AI Florist", Sparkles],
                ] as const
              ).map(([id, label, Icon]) => {
                const active = mode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setMode(id)}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] sm:text-sm ${
                      active ? "bg-sage-800 text-cream-50 shadow-sm" : "text-ink-soft hover:text-ink"
                    }`}
                  >
                    <Icon className="size-3.5" strokeWidth={1.7} />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Mode Body */}
          <div className="px-5 py-6 sm:px-7">
            {mode === "custom" && (
              <CustomPanel
                bouquet={bouquet}
                onChange={setBouquet}
                onStemAdd={(idx) => {
                  chime(idx);
                  setPulse({ index: idx, key: Date.now() });
                }}
              />
            )}
            {mode === "templates" && <TemplatesPanel currentNote={bouquet.note} onSelect={handleApplyPreset} />}
            {mode === "florist" && (
              <FloristPanel currentStyle={bouquet.style} currentNote={bouquet.note} onApply={handleApplyPreset} />
            )}
          </div>

          {/* Sticky Checkout Bar with Button-in-Button CTA */}
          <div className="sticky bottom-0 z-20 flex items-center justify-between gap-4 rounded-b-[2rem] border-t border-ink/[0.08] bg-cream-50/92 px-5 py-4 backdrop-blur-xl sm:px-7">
            <div>
              <div className="font-mono text-xl font-semibold tracking-[-0.02em] text-ink tabular">{formatPHP(total)}</div>
              <p className={`text-xs font-medium ${status.ready ? "text-ink-soft" : "text-tissue-dark"}`}>{status.message}</p>
            </div>
            <button
              type="button"
              disabled={!status.ready}
              onClick={() => setCheckoutOpen(true)}
              className="group inline-flex items-center gap-3 rounded-full bg-sage-800 py-2 pl-6 pr-2 text-sm font-semibold text-cream-50 transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-sage-900 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-cream-200 disabled:text-ink-soft"
            >
              <span>Wrap & pay</span>
              <span className="grid size-8 place-items-center rounded-full bg-white/15 transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:scale-105">
                <ArrowUpRight className="size-4" strokeWidth={1.8} />
              </span>
            </button>
          </div>
        </section>
      </main>

      <CheckoutSheet open={checkoutOpen} onOpenChange={setCheckoutOpen} bouquet={bouquet} />
    </div>
  );
}
