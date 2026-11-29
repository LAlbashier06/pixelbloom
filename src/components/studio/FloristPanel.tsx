"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Camera, ImagePlus, Loader2, RefreshCw, Send, Sparkles, Wand2 } from "lucide-react";
import { FLOWERS, getFlower } from "@/lib/catalog";
import {
  autoBuild,
  MOODS,
  SAMPLE_PHOTO_PRESETS,
  STARTER_PROMPTS,
  type DetectedFlower,
  type FloristContext,
  type Mood,
  type Recommendation,
} from "@/lib/florist";
import { bouquetTotal, formatPHP } from "@/lib/pricing";
import type { ArtStyle, Bouquet } from "@/lib/types";
import { MiniBloom } from "@/components/art/MiniBloom";

interface FloristPanelProps {
  currentStyle: ArtStyle;
  currentNote: Bouquet["note"];
  onApply: (next: Bouquet) => void;
}

interface ChatTurn {
  id: number;
  role: "user" | "florist";
  text: string;
  imageUrl?: string;
  suggestion?: Omit<Bouquet, "note">;
  reasons?: { id: string; name?: string; why: string }[];
  detected?: DetectedFlower[];
  source?: "gemini" | "local";
}

function readFileData(file: File): Promise<{ dataUrl: string; base64: string; dominantHex: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image"));
    reader.onload = () => {
      const dataUrl = String(reader.result ?? "");
      const base64 = dataUrl.split(",")[1] ?? "";
      const img = new Image();
      img.onload = () => {
        try {
          const c = document.createElement("canvas");
          c.width = c.height = 16;
          const ctx = c.getContext("2d");
          if (!ctx) return resolve({ dataUrl, base64, dominantHex: "#7aa2f7" });
          ctx.drawImage(img, 0, 0, 16, 16);
          const { data } = ctx.getImageData(0, 0, 16, 16);
          let bestR = 122, bestG = 162, bestB = 247, bestSat = -1;
          for (let i = 0; i < data.length; i += 4) {
            const r = data[i], g = data[i + 1], b = data[i + 2];
            const max = Math.max(r, g, b), min = Math.min(r, g, b);
            const sat = max === 0 ? 0 : (max - min) / max;
            if (sat > bestSat && max > 50 && min < 230) {
              bestSat = sat;
              bestR = r;
              bestG = g;
              bestB = b;
            }
          }
          const hex = `#${[bestR, bestG, bestB].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
          resolve({ dataUrl, base64, dominantHex: hex });
        } catch {
          resolve({ dataUrl, base64, dominantHex: "#7aa2f7" });
        }
      };
      img.onerror = () => resolve({ dataUrl, base64, dominantHex: "#7aa2f7" });
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function FloristPanel({ currentStyle, currentNote, onApply }: FloristPanelProps) {
  const [tab, setTab] = useState<"chat" | "auto">("chat");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [ctx, setCtx] = useState<FloristContext>({ tones: [] });
  const [lastTotal, setLastTotal] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      id: 0,
      role: "florist",
      text: "Ask for exact flowers, a mood, theme, or budget (e.g. \"tulips and lilies under ₱200\" or \"Thumbelina fairy-tale pink\"), or upload a flower photo to recreate it in any art style.",
    },
  ]);

  const callFloristApi = async (payload: Record<string, unknown>, userLabel: string, imageUrl?: string) => {
    setLoading(true);
    const userTurnId = Date.now();
    setTurns((prev) => [...prev, { id: userTurnId, role: "user", text: userLabel, imageUrl }]);
    try {
      const res = await fetch("/api/florist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const rec = (await res.json()) as Recommendation;
      if (rec.context) setCtx(rec.context);
      if (rec.bouquet) setLastTotal(bouquetTotal(rec.bouquet));
      setTurns((prev) => [
        ...prev,
        {
          id: userTurnId + 1,
          role: "florist",
          text: rec.reply,
          suggestion: rec.bouquet ?? undefined,
          reasons: rec.reasons,
          detected: rec.detected,
          source: rec.source,
        },
      ]);
    } catch {
      setTurns((prev) => [
        ...prev,
        {
          id: userTurnId + 1,
          role: "florist",
          text: "Something hiccuped while checking the stems. Try asking again or use 1-Click Auto-Build.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const ask = (prompt: string) => {
    const clean = prompt.trim();
    if (!clean || loading) return;
    setInput("");
    void callFloristApi({ prompt: clean, context: ctx, lastTotal }, clean);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    ask(input);
  };

  const handlePhotoChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || loading) return;
    try {
      const { dataUrl, base64, dominantHex } = await readFileData(file);
      void callFloristApi(
        {
          imageBase64: base64,
          mimeType: file.type || "image/jpeg",
          fileName: file.name,
          dominantHex,
          prompt: input.trim() || undefined,
        },
        `Uploaded photo: ${file.name}`,
        dataUrl,
      );
      setInput("");
    } catch {
      // Ignore unreadable file
    }
  };

  const runSamplePhoto = (presetId: string) => {
    const preset = SAMPLE_PHOTO_PRESETS.find((p) => p.id === presetId);
    if (!preset || loading) return;
    void callFloristApi({ samplePreset: preset.id }, `Sample photo: ${preset.label}`);
  };

  const swapRareForCommon = (turnId: number, rareId: string, commonId: string) => {
    let swappedBouquet: Omit<Bouquet, "note"> | null = null;
    setTurns((prev) =>
      prev.map((t) => {
        if (t.id !== turnId || !t.suggestion) return t;
        const nextStems = t.suggestion.stems.map((s) => (s === rareId ? commonId : s));
        const nextCustom = t.suggestion.customFlowers ? { ...t.suggestion.customFlowers } : undefined;
        if (nextCustom) delete nextCustom[rareId];
        const nextSuggestion: Omit<Bouquet, "note"> = {
          ...t.suggestion,
          stems: nextStems,
          ...(nextCustom && Object.keys(nextCustom).length ? { customFlowers: nextCustom } : { customFlowers: undefined }),
        };
        swappedBouquet = nextSuggestion;
        const common = getFlower(commonId);
        return {
          ...t,
          suggestion: nextSuggestion,
          detected: t.detected?.map((d) =>
            d.id === rareId && common ? { id: common.id, name: common.name, inCatalog: true, price: common.price } : d,
          ),
        };
      }),
    );
    if (swappedBouquet) {
      onApply({ ...(swappedBouquet as Omit<Bouquet, "note">), note: currentNote });
    }
  };

  const runAuto = (seed: { flower: string } | { mood: Mood }) => {
    const built = autoBuild(seed);
    onApply({ ...built, note: currentNote });
  };

  return (
    <div className="space-y-4">
      {/* Sub-mode switcher: Guided Chat & Photo vs 1-Click Auto-Build */}
      <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-kraft-200/75 p-1">
        <button
          type="button"
          onClick={() => setTab("chat")}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all ${
            tab === "chat" ? "bg-leaf-900 text-leaf-100 shadow-sm" : "text-ink-soft hover:text-ink"
          }`}
        >
          <Sparkles className="size-3.5" />
          Guided Chat & Photo
        </button>
        <button
          type="button"
          onClick={() => setTab("auto")}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all ${
            tab === "auto" ? "bg-leaf-900 text-leaf-100 shadow-sm" : "text-ink-soft hover:text-ink"
          }`}
        >
          <Wand2 className="size-3.5" />
          1-Click Auto-Build
        </button>
      </div>

      {tab === "chat" ? (
        <div className="space-y-3">
          {/* Photo-to-Bouquet Upload + Built-in Sample Demo */}
          <div className="rounded-2xl border border-kraft-300/80 bg-kraft-50/80 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                <Camera className="size-4 text-tissue" />
                <span>Photo-to-Bouquet</span>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="hidden"
                aria-label="Upload flower or bouquet photo"
              />
              <button
                type="button"
                disabled={loading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-full bg-leaf-900 px-3 py-1.5 text-xs font-semibold text-leaf-100 transition-colors hover:bg-leaf-800 disabled:opacity-50"
              >
                <ImagePlus className="size-3.5" />
                Upload Flower / Bouquet Photo
              </button>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-ink-soft">
              <span>Or try a sample photo:</span>
              {SAMPLE_PHOTO_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  disabled={loading}
                  onClick={() => runSamplePhoto(p.id)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-kraft-300 bg-kraft-100 px-2.5 py-0.5 font-semibold text-ink transition-colors hover:bg-kraft-200 disabled:opacity-50"
                >
                  <span className="size-2 rounded-full" style={{ background: p.dominantHex }} aria-hidden="true" />
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Starter prompts */}
          <div className="flex flex-wrap gap-1.5">
            {STARTER_PROMPTS.map((p) => (
              <button
                key={p}
                type="button"
                disabled={loading}
                onClick={() => ask(p)}
                className="rounded-full border border-kraft-300 bg-kraft-50/75 px-2.5 py-1 text-[11px] font-medium text-ink transition-colors hover:bg-kraft-50 disabled:opacity-50"
              >
                {p}
              </button>
            ))}
          </div>

          {/* Conversation log */}
          <div className="max-h-72 space-y-2.5 overflow-y-auto rounded-2xl border border-kraft-300/70 bg-kraft-50/60 p-3">
            {turns.map((t) => (
              <div key={t.id} className={`flex flex-col ${t.role === "user" ? "items-end" : "items-start"}`}>
                <div
                  className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    t.role === "user" ? "bg-leaf-900 text-leaf-100" : "bg-kraft-100 text-ink"
                  }`}
                >
                  {t.imageUrl && (
                    <img
                      src={t.imageUrl}
                      alt="Uploaded flower reference"
                      className="mb-2 max-h-28 w-auto rounded-xl border border-white/20 object-cover"
                    />
                  )}
                  <p>{t.text}</p>

                  {t.detected && t.detected.length > 0 && (
                    <div className="mt-2 space-y-1.5 border-t border-kraft-300/70 pt-2">
                      {t.detected.map((d) => (
                        <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-ink">{d.name}</span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                d.inCatalog ? "bg-leaf-900/10 text-leaf-800" : "bg-tissue/15 text-tissue-dark"
                              }`}
                            >
                              {d.inCatalog ? "In Catalog" : "Rare Custom"} · {formatPHP(d.price)}
                            </span>
                          </div>
                          {!d.inCatalog && d.swapToCommonId && (
                            <button
                              type="button"
                              onClick={() => swapRareForCommon(t.id, d.id, d.swapToCommonId!)}
                              className="inline-flex items-center gap-1 rounded-full border border-kraft-300 bg-kraft-50 px-2.5 py-0.5 text-[11px] font-semibold text-ink transition-colors hover:bg-kraft-200"
                            >
                              <RefreshCw className="size-3" />
                              Swap for {d.swapToCommonName ?? "Common stem"}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {t.reasons && t.reasons.length > 0 && !t.detected?.length && (
                    <ul className="mt-2 space-y-1 border-t border-kraft-300/70 pt-2 text-xs text-ink-soft">
                      {t.reasons.map((r) => (
                        <li key={r.id}>
                          <span className="font-semibold text-ink">{r.name ?? getFlower(r.id, t.suggestion?.customFlowers)?.name}:</span> {r.why}
                        </li>
                      ))}
                    </ul>
                  )}

                  {t.suggestion && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onApply({ ...t.suggestion!, note: currentNote })}
                        className="inline-flex items-center gap-1.5 rounded-full bg-tissue px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-tissue-dark"
                      >
                        Apply to stage · {formatPHP(bouquetTotal(t.suggestion))}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 px-2 py-1 text-xs font-medium text-ink-soft">
                <Loader2 className="size-3.5 animate-spin text-tissue" />
                <span>Florist is picking stems...</span>
              </div>
            )}
          </div>

          {/* Chat input */}
          <form onSubmit={onSubmit} className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="e.g. Tulips and lilies under ₱200, or Thumbelina fairy-tale"
              className="flex-1 rounded-xl border border-kraft-300 bg-kraft-50 px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-soft/55"
            />
            <button
              type="submit"
              disabled={loading}
              aria-label="Ask florist"
              className="grid size-10 shrink-0 place-items-center rounded-xl bg-leaf-900 text-leaf-100 transition-colors hover:bg-leaf-800 disabled:opacity-50"
            >
              <Send className="size-4" />
            </button>
          </form>
        </div>
      ) : (
        <div className="space-y-5">
          <p className="text-sm text-ink-soft">
            Short on time? Tap one favorite flower or one mood and we will compose a balanced arrangement immediately.
          </p>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-soft">Start from a mood</h3>
            <div className="grid grid-cols-3 gap-2">
              {MOODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => runAuto({ mood: m.id })}
                  className="rounded-xl border border-kraft-300 bg-kraft-50/80 px-3 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-leaf-900 hover:bg-leaf-900 hover:text-leaf-100"
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-soft">Or pick one anchor flower</h3>
            <div className="grid grid-cols-2 gap-2">
              {FLOWERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => runAuto({ flower: f.id })}
                  className="flex items-center gap-2.5 rounded-xl border border-kraft-300/80 bg-kraft-50/80 p-2 text-left transition-colors hover:border-leaf-900 hover:bg-kraft-50"
                >
                  <MiniBloom species={f} style={currentStyle} className="size-9 shrink-0" />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-ink">{f.name}</div>
                    <div className="text-[11px] text-ink-soft">Auto-build around this</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
