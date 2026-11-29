import { NextResponse } from "next/server";
import { FILLERS, FLOWERS, VASES, WRAPS, getFlower, isStyle } from "@/lib/catalog";
import { analyzePhotoFallback, recommend, type DetectedFlower, type FloristContext, type Recommendation } from "@/lib/florist";
import { mix } from "@/lib/color";
import type { ArtStyle, Bouquet, FlowerSpecies, PetalShape, SizeTier } from "@/lib/types";

interface FloristRequest {
  prompt?: string;
  context?: FloristContext;
  lastTotal?: number;
  imageBase64?: string;
  mimeType?: string;
  fileName?: string;
  dominantHex?: string;
  samplePreset?: string;
}

const CATALOG_SUMMARY = FLOWERS.slice(0, 60)
  .map((f) => `${f.id} (${f.name}, ${f.rarity ?? "common"}, ₱${f.price}, ${f.tones.join("/")})`)
  .join("\n");
const SHAPES: PetalShape[] = ["round", "pointed", "cup", "star", "ruffle"];
const HEX = /^#[0-9a-fA-F]{6}$/;

function buildSystemPrompt(hasImage: boolean): string {
  return `You are PixelBloom's expert Filipino digital florist. Return ONLY valid JSON matching this schema:
{
  "reply": "Warm 2-3 sentence response explaining WHY each flower fits the user's exact prompt or uploaded photo.",
  "style": "pixel" | "minimalist" | "aesthetic" | "creative" | "unique" | "innovative",
  "presentation": "bouquet" | "vase",
  "size": "single" | "double" | "triple" | "full",
  "stems": ["catalog_id_or_custom-slug"],
  "fillers": ["breath" | "eucalyptus" | "fern" | "statice"],
  "wrapId": "kraft" | "newsprint" | "tissue" | "cello" | "sage",
  "vaseId": "bud" | "jar" | "palayok",
  "reasons": [{ "id": "stem_id", "name": "Flower Name", "why": "Direct tie to prompt/photo + floriography meaning" }],
  "customFlowers": {
    "custom-slug": {
      "id": "custom-slug",
      "name": "Rare Flower Name",
      "price": 135,
      "meaning": "Short floriography meaning",
      "petals": 8,
      "layers": 2,
      "shape": "round" | "pointed" | "cup" | "star" | "ruffle",
      "color": "#hex6",
      "light": "#hex6",
      "shade": "#hex6",
      "center": "#hex6",
      "centerScale": 0.16,
      "tones": ["rare"]
    }
  },
  "detected": [{ "id": "stem_id", "name": "Flower Name", "inCatalog": true, "price": 60, "swapToCommonId": "optional_catalog_id_if_rare", "swapToCommonName": "Optional Common Name" }]
}

Catalog stems:
${CATALOG_SUMMARY}

Rules:
- ALWAYS honor explicit flower names (e.g. "tulips" -> "tulip", "lilies" -> "lily") and respect max PHP budgets.
- Fillers and wraps/vases are free (₱0).
- Stem count must match size: single=1, double=2, triple=3, full=5..8.
${hasImage ? "- Inspect the uploaded photo (plus any OCR text labels inside screenshots). Match visible flowers to catalog IDs when possible. For rare/missing flowers, create a custom parametric flower in customFlowers with id starting with 'custom-', rare-tier price (₱110-₱180), extracted hex colors, and include swapToCommonId in detected." : "- Keep customFlowers empty unless the user asks for a flower not in the catalog."}`;
}

function normalizeGeminiOutput(raw: Record<string, unknown>, prevCtx: FloristContext): Recommendation | null {
  const customFlowers: Record<string, FlowerSpecies> = {};
  if (raw.customFlowers && typeof raw.customFlowers === "object") {
    for (const [k, v] of Object.entries(raw.customFlowers as Record<string, unknown>).slice(0, 4)) {
      if (!v || typeof v !== "object") continue;
      const f = v as Record<string, unknown>;
      const id = k.startsWith("custom-") ? k : `custom-${k}`;
      const color = typeof f.color === "string" && HEX.test(f.color) ? f.color : "#7aa2f7";
      customFlowers[id] = {
        id,
        name: typeof f.name === "string" ? f.name.slice(0, 36) : "Rare Bloom",
        price: typeof f.price === "number" ? Math.min(350, Math.max(85, Math.round(f.price))) : 135,
        meaning: typeof f.meaning === "string" ? f.meaning.slice(0, 120) : "Rare custom bloom.",
        petals: typeof f.petals === "number" ? Math.min(22, Math.max(4, Math.round(f.petals))) : 8,
        layers: typeof f.layers === "number" ? Math.min(4, Math.max(1, Math.round(f.layers))) : 2,
        shape: SHAPES.includes(f.shape as PetalShape) ? (f.shape as PetalShape) : "round",
        color,
        light: typeof f.light === "string" && HEX.test(f.light) ? f.light : mix(color, "#ffffff", 0.45),
        shade: typeof f.shade === "string" && HEX.test(f.shade) ? f.shade : mix(color, "#1a1420", 0.35),
        center: typeof f.center === "string" && HEX.test(f.center) ? f.center : "#f6d36b",
        centerScale: typeof f.centerScale === "number" ? Math.min(0.38, Math.max(0.08, f.centerScale)) : 0.16,
        tones: ["rare"],
      };
    }
  }

  const rawStems = Array.isArray(raw.stems) ? raw.stems : [];
  const stems = rawStems
    .filter((s): s is string => typeof s === "string" && (Boolean(getFlower(s)) || Boolean(customFlowers[s])))
    .slice(0, 12);
  if (!stems.length) return null;

  const size: SizeTier = stems.length === 1 ? "single" : stems.length === 2 ? "double" : stems.length === 3 ? "triple" : "full";
  const style: ArtStyle = isStyle(raw.style) ? raw.style : "aesthetic";
  const presentation = raw.presentation === "vase" ? "vase" : "bouquet";
  const fillers = Array.isArray(raw.fillers)
    ? raw.fillers.filter((f): f is string => typeof f === "string" && FILLERS.some((x) => x.id === f))
    : ["breath"];
  const wrapId = typeof raw.wrapId === "string" && WRAPS.some((w) => w.id === raw.wrapId) ? raw.wrapId : "kraft";
  const vaseId = typeof raw.vaseId === "string" && VASES.some((v) => v.id === raw.vaseId) ? raw.vaseId : "jar";

  const bouquet: Omit<Bouquet, "note"> = {
    style,
    presentation,
    size,
    stems,
    fillers: fillers.length ? fillers : ["breath"],
    wrapId,
    vaseId,
    ...(Object.keys(customFlowers).length ? { customFlowers } : {}),
  };

  const reasons = Array.isArray(raw.reasons)
    ? raw.reasons
        .filter((r): r is { id: string; name?: string; why: string } => Boolean(r && typeof r === "object" && typeof (r as { why?: unknown }).why === "string"))
        .map((r) => ({ id: r.id, name: r.name ?? getFlower(r.id, customFlowers)?.name, why: r.why }))
    : [...new Set(stems)].map((id) => ({ id, name: getFlower(id, customFlowers)?.name, why: getFlower(id, customFlowers)?.meaning ?? "" }));

  const detected: DetectedFlower[] | undefined = Array.isArray(raw.detected)
    ? raw.detected
        .filter((d): d is DetectedFlower => Boolean(d && typeof d === "object" && typeof (d as { id?: unknown }).id === "string"))
        .map((d) => {
          const sp = getFlower(d.id, customFlowers);
          const swap = d.swapToCommonId ? getFlower(d.swapToCommonId) : undefined;
          return {
            id: d.id,
            name: d.name || sp?.name || d.id,
            inCatalog: Boolean(getFlower(d.id)),
            price: sp?.price ?? d.price ?? 135,
            ...(swap ? { swapToCommonId: swap.id, swapToCommonName: swap.name } : {}),
          };
        })
    : undefined;

  return {
    reply: typeof raw.reply === "string" && raw.reply.trim() ? raw.reply.trim() : "Here is an arrangement matched to your request.",
    bouquet,
    reasons,
    context: prevCtx,
    source: "gemini",
    ...(detected?.length ? { detected } : {}),
  };
}

export async function POST(req: Request) {
  let body: FloristRequest = {};
  try {
    body = (await req.json()) as FloristRequest;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const prompt = (body.prompt ?? "").trim();
  const prevCtx: FloristContext = body.context ?? { tones: [] };
  const hasImage = Boolean(body.imageBase64);
  const apiKey = process.env.GEMINI_API_KEY;

  if (apiKey && (prompt || hasImage)) {
    try {
      const parts: Record<string, unknown>[] = [];
      if (hasImage && body.imageBase64) {
        parts.push({
          inline_data: {
            mime_type: body.mimeType || "image/jpeg",
            data: body.imageBase64,
          },
        });
      }
      parts.push({
        text: prompt || "Analyze this flower or bouquet photo (including any text labels), match catalog flowers, and generate custom parametric recipes for any rare flowers.",
      });

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: buildSystemPrompt(hasImage) }] },
            contents: [{ role: "user", parts }],
            generationConfig: { responseMimeType: "application/json", temperature: 0.4 },
          }),
        },
      );

      if (res.ok) {
        const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          const parsed = JSON.parse(text) as Record<string, unknown>;
          const normalized = normalizeGeminiOutput(parsed, prevCtx);
          if (normalized) return NextResponse.json(normalized);
        }
      }
    } catch {
      // Fall through to local matcher cleanly
    }
  }

  if (hasImage || body.samplePreset) {
    return NextResponse.json(
      analyzePhotoFallback({
        fileName: body.fileName,
        dominantHex: body.dominantHex,
        samplePreset: body.samplePreset,
      }),
    );
  }

  return NextResponse.json(recommend(prompt, prevCtx, body.lastTotal ?? 0));
}
