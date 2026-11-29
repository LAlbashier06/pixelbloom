"use client";

import { useMemo, useState } from "react";
import { Check, Minus, Plus, Search } from "lucide-react";
import { FILLER_CATEGORIES, FILLERS, FLOWERS, RARITIES, SIZE_ORDER, SIZES, VASES, WRAP_CATEGORIES, WRAPS } from "@/lib/catalog";
import { formatPHP } from "@/lib/pricing";
import type { Bouquet, Presentation, RarityTier, SizeTier } from "@/lib/types";
import { MiniBloom } from "@/components/art/MiniBloom";

interface CustomPanelProps {
  bouquet: Bouquet;
  onChange: (next: Bouquet) => void;
  onStemAdd?: (index: number) => void;
}

const PAGE_SIZE = 20;

const RARITY_BADGE: Record<RarityTier, string> = {
  common: "bg-cream-200/80 text-ink-soft",
  rare: "bg-sage-100 text-sage-800",
  epic: "bg-marigold/20 text-ink",
  unique: "bg-tissue/15 text-tissue-dark",
};

export function CustomPanel({ bouquet, onChange, onStemAdd }: CustomPanelProps) {
  const [query, setQuery] = useState("");
  const [rarity, setRarity] = useState<RarityTier | "all">("all");
  const [fillerCat, setFillerCat] = useState<(typeof FILLER_CATEGORIES)[number] | "all">("all");
  const [wrapCat, setWrapCat] = useState<(typeof WRAP_CATEGORIES)[number] | "all">("all");
  const [limit, setLimit] = useState(PAGE_SIZE);

  const filteredFlowers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FLOWERS.filter((f) => {
      if (rarity !== "all" && (f.rarity ?? "common") !== rarity) return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        (f.local?.toLowerCase().includes(q) ?? false) ||
        f.meaning.toLowerCase().includes(q) ||
        f.tones.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [query, rarity]);

  const visibleFlowers = filteredFlowers.slice(0, limit);
  const remaining = Math.max(0, filteredFlowers.length - visibleFlowers.length);
  const tier = SIZES[bouquet.size];
  const atMax = bouquet.stems.length >= tier.max;

  const setPresentation = (presentation: Presentation) => onChange({ ...bouquet, presentation });

  const setSize = (size: SizeTier) => {
    const target = SIZES[size];
    let stems = [...bouquet.stems];
    if (stems.length > target.max) {
      stems = stems.slice(0, target.max);
    } else if (stems.length < target.min) {
      const seed = stems[0] ?? "rose";
      while (stems.length < target.min) stems.push(seed);
    }
    onChange({ ...bouquet, size, stems });
  };

  const countOf = (id: string) => bouquet.stems.filter((s) => s === id).length;

  const addStem = (id: string) => {
    if (atMax) {
      if (bouquet.size === "single") {
        onChange({ ...bouquet, stems: [id] });
        onStemAdd?.(0);
      }
      return;
    }
    const next = [...bouquet.stems, id];
    onChange({ ...bouquet, stems: next });
    onStemAdd?.(next.length - 1);
  };

  const removeStem = (id: string) => {
    const idx = bouquet.stems.lastIndexOf(id);
    if (idx === -1) return;
    const next = bouquet.stems.filter((_, i) => i !== idx);
    onChange({ ...bouquet, stems: next });
  };

  const toggleFiller = (id: string) => {
    const has = bouquet.fillers.includes(id);
    const fillers = has ? bouquet.fillers.filter((f) => f !== id) : [...bouquet.fillers, id];
    onChange({ ...bouquet, fillers });
  };

  return (
    <div className="space-y-7">
      {/* Presentation + Street-Style Sizing */}
      <div className="grid gap-5 sm:grid-cols-2">
        <fieldset className="space-y-2">
          <legend className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-soft">Presentation</legend>
          <div className="grid grid-cols-2 gap-1 rounded-full bg-cream-200/70 p-1">
            {(
              [
                ["bouquet", "Wrapped Bouquet"],
                ["vase", "Digital Vase"],
              ] as const
            ).map(([id, label]) => {
              const active = bouquet.presentation === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPresentation(id)}
                  className={`rounded-full px-2.5 py-2 text-xs font-semibold transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                    active ? "bg-sage-800 text-cream-50 shadow-sm" : "text-ink-soft hover:text-ink"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-soft">Street-style size</legend>
          <div className="grid grid-cols-4 gap-1 rounded-full bg-cream-200/70 p-1">
            {SIZE_ORDER.map((id) => {
              const active = bouquet.size === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSize(id)}
                  className={`rounded-full px-2 py-2 text-xs font-semibold transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                    active ? "bg-sage-800 text-cream-50 shadow-sm" : "text-ink-soft hover:text-ink"
                  }`}
                >
                  {SIZES[id].label}
                </button>
              );
            })}
          </div>
        </fieldset>
      </div>

      {/* Focal Stems — searchable 525+ world catalog */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-2 border-b border-ink/[0.08] pb-2">
          <h2 className="font-serif text-2xl text-ink">Select stems</h2>
          <span className="font-mono text-xs text-ink-soft tabular">
            {bouquet.stems.length}/{tier.max} · {tier.hint}
          </span>
        </div>

        {/* Search + Rarity Filter */}
        <div className="space-y-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-ink-soft" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setLimit(PAGE_SIZE);
              }}
              placeholder={`Search ${FLOWERS.length} flowers by name, color, or meaning...`}
              className="w-full rounded-full bg-cream-50 py-2 pl-9 pr-4 text-xs text-ink ring-1 ring-ink/10 placeholder:text-ink-soft/75 focus:outline-none focus:ring-sage-800"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setRarity("all");
                setLimit(PAGE_SIZE);
              }}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                rarity === "all" ? "bg-sage-800 text-cream-50" : "bg-cream-200/70 text-ink-soft hover:text-ink"
              }`}
            >
              All ({FLOWERS.length})
            </button>
            {RARITIES.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setRarity(r.id);
                  setLimit(PAGE_SIZE);
                }}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                  rarity === r.id ? "bg-sage-800 text-cream-50" : "bg-cream-200/70 text-ink-soft hover:text-ink"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        {visibleFlowers.length === 0 ? (
          <p className="rounded-2xl bg-cream-50/70 px-4 py-6 text-center text-xs text-ink-soft">
            No matching stems found. Try another color, flower name, or switch to AI Florist to invent a custom bloom.
          </p>
        ) : (
          <div className="grid grid-cols-1 divide-y divide-ink/[0.07] xl:grid-cols-2 xl:gap-x-6 xl:divide-y-0">
            {visibleFlowers.map((f) => {
              const qty = countOf(f.id);
              const canAdd = !atMax || bouquet.size === "single";
              const rTier = f.rarity ?? "common";
              const isLightBloom = f.tones.includes("white") || f.color.toLowerCase() === "#f4efe2" || f.color.toLowerCase() === "#f6f3e6";
              return (
                <div
                  key={f.id}
                  className="flex items-center justify-between gap-3 border-b border-ink/[0.07] py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`grid size-11 shrink-0 place-items-center rounded-2xl ring-1 ${
                        isLightBloom ? "bg-sage-900 ring-sage-950/20" : "bg-cream-200/65 ring-ink/[0.08]"
                      }`}
                    >
                      <MiniBloom species={f} style={bouquet.style} className="size-9" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-semibold text-ink">{f.name}</span>
                        <span className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider ${RARITY_BADGE[rTier]}`}>
                          {rTier}
                        </span>
                        <span className="shrink-0 font-mono text-xs font-medium text-tissue-dark tabular">{formatPHP(f.price)}</span>
                      </div>
                      <p className="truncate text-[11px] text-ink-soft">{f.meaning}</p>
                    </div>
                  </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {qty > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={() => removeStem(f.id)}
                        aria-label={`Remove ${f.name}`}
                        className="grid size-7 place-items-center rounded-full bg-cream-50 text-ink ring-1 ring-ink/12 transition-colors hover:bg-cream-200"
                      >
                        <Minus className="size-3.5" strokeWidth={1.7} />
                      </button>
                      <span className="min-w-4 text-center font-mono text-xs font-semibold text-ink tabular">{qty}</span>
                    </>
                  )}
                  <button
                    type="button"
                    disabled={!canAdd}
                    onClick={() => addStem(f.id)}
                    aria-label={bouquet.size === "single" ? `Use ${f.name}` : `Add ${f.name}`}
                    className={`inline-flex h-7 items-center justify-center gap-1 rounded-full px-2.5 text-xs font-semibold transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                      canAdd
                        ? "bg-sage-800 text-cream-50 hover:bg-sage-900 active:scale-95"
                        : "cursor-not-allowed bg-cream-200 text-ink-soft/50"
                    }`}
                  >
                    <Plus className="size-3.5" strokeWidth={1.7} />
                    {qty === 0 && <span>{bouquet.size === "single" ? "Pick" : "Add"}</span>}
                  </button>
                </div>
                </div>
              );
            })}
          </div>
        )}

        {remaining > 0 && (
          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={() => setLimit((n) => n + PAGE_SIZE)}
              className="rounded-full bg-cream-200/80 px-4 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-cream-200"
            >
              Show {Math.min(PAGE_SIZE, remaining)} more ({remaining} left)
            </button>
          </div>
        )}
      </section>

      {/* Free Fillers */}
      <section className="space-y-2.5">
        <div className="flex items-baseline justify-between">
          <h2 className="font-serif text-2xl text-ink">Fillers</h2>
          <span className="font-mono text-xs font-medium text-sage-700">Complimentary · ₱0</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(["all", ...FILLER_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFillerCat(cat)}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                fillerCat === cat ? "bg-sage-800 text-cream-50" : "bg-cream-200/70 text-ink-soft hover:text-ink"
              }`}
            >
              {cat === "all" ? `All (${FILLERS.length})` : cat}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {FILLERS.filter((f) => fillerCat === "all" || f.category === fillerCat).map((f) => {
            const active = bouquet.fillers.includes(f.id);
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => toggleFiller(f.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                  active
                    ? "bg-sage-800 text-cream-50"
                    : "bg-cream-50 text-ink ring-1 ring-ink/10 hover:bg-cream-200/70"
                }`}
              >
                <span className="size-2 rounded-full ring-1 ring-black/10" style={{ background: f.color === "#ffffff" ? f.leaf : f.color }} aria-hidden="true" />
                <span>{f.name}</span>
                {active && <Check className="size-3" strokeWidth={2} />}
              </button>
            );
          })}
        </div>
      </section>

      {/* Wrap Paper or Vase */}
      <section className="space-y-2.5">
        <div className="flex items-baseline justify-between">
          <h2 className="font-serif text-2xl text-ink">
            {bouquet.presentation === "vase" ? "Windowsill vessel" : "Wrapping paper"}
          </h2>
          <span className="font-mono text-xs font-medium text-sage-700">Complimentary · ₱0</span>
        </div>

        {bouquet.presentation === "bouquet" ? (
          <div className="space-y-2.5">
            <div className="flex flex-wrap gap-1.5">
              {(["all", ...WRAP_CATEGORIES] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setWrapCat(cat)}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                    wrapCat === cat ? "bg-sage-800 text-cream-50" : "bg-cream-200/70 text-ink-soft hover:text-ink"
                  }`}
                >
                  {cat === "all" ? `All (${WRAPS.length})` : cat}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              {WRAPS.filter((w) => wrapCat === "all" || w.category === wrapCat).map((w) => {
                const active = bouquet.wrapId === w.id;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => onChange({ ...bouquet, wrapId: w.id })}
                    className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                      active ? "bg-sage-800 text-cream-50" : "bg-cream-50 text-ink ring-1 ring-ink/10 hover:bg-cream-200/70"
                    }`}
                  >
                    <span
                      className="size-3 rounded-full ring-1 ring-black/15"
                      style={{ background: `linear-gradient(135deg, ${w.paper} 55%, ${w.ribbon} 55%)` }}
                      aria-hidden="true"
                    />
                    <span>{w.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {VASES.map((v) => {
              const active = bouquet.vaseId === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => onChange({ ...bouquet, vaseId: v.id })}
                  className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                    active ? "bg-sage-800 text-cream-50" : "bg-cream-50 text-ink ring-1 ring-ink/10 hover:bg-cream-200/70"
                  }`}
                >
                  <span className="size-3 rounded-full ring-1 ring-black/15" style={{ background: v.body }} aria-hidden="true" />
                  <span>{v.name}</span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Personal Gift Note */}
      <section className="space-y-3 border-t border-ink/[0.08] pt-5">
        <h2 className="font-serif text-2xl text-ink">Card note</h2>
        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-soft">To</span>
            <input
              type="text"
              maxLength={40}
              placeholder="e.g. Bea"
              value={bouquet.note.to}
              onChange={(e) => onChange({ ...bouquet, note: { ...bouquet.note, to: e.target.value } })}
              className="w-full rounded-xl bg-cream-50 px-3.5 py-2.5 text-sm text-ink ring-1 ring-ink/10 placeholder:text-ink-soft/45"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-soft">From</span>
            <input
              type="text"
              maxLength={40}
              placeholder="Your name"
              value={bouquet.note.from}
              onChange={(e) => onChange({ ...bouquet, note: { ...bouquet.note, from: e.target.value } })}
              className="w-full rounded-xl bg-cream-50 px-3.5 py-2.5 text-sm text-ink ring-1 ring-ink/10 placeholder:text-ink-soft/45"
            />
          </label>
        </div>
        <label className="block space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-soft">Message</span>
          <textarea
            rows={2}
            maxLength={280}
            placeholder="Write something they will keep on their phone..."
            value={bouquet.note.message}
            onChange={(e) => onChange({ ...bouquet, note: { ...bouquet.note, message: e.target.value } })}
            className="w-full resize-none rounded-xl bg-cream-50 px-3.5 py-2.5 text-sm text-ink ring-1 ring-ink/10 placeholder:text-ink-soft/45"
          />
        </label>
      </section>
    </div>
  );
}
