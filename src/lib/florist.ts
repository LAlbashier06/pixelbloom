import { FLOWERS, SIZES, getFlower, styleName } from "./catalog";
import { mix } from "./color";
import { bouquetTotal, formatPHP } from "./pricing";
import type { ArtStyle, Bouquet, FlowerSpecies, Presentation, SizeTier } from "./types";

/**
 * Smart florist engine: exact flower matching, theme/mood/color/Taglish scoring,
 * strict budget fitting, and Photo-to-Bouquet fallback with custom parametric rare blooms.
 * Used directly as fallback by `/api/florist` when `GEMINI_API_KEY` is not set.
 */

export type Mood = "sweet" | "bold" | "calm" | "joyful" | "romantic" | "rare";

export const MOODS: { id: Mood; label: string }[] = [
  { id: "sweet", label: "Sweet" },
  { id: "bold", label: "Bold" },
  { id: "calm", label: "Calm" },
  { id: "joyful", label: "Joyful" },
  { id: "romantic", label: "Romantic" },
  { id: "rare", label: "Rare" },
];

type Look = Pick<Bouquet, "style" | "presentation" | "wrapId" | "vaseId" | "fillers">;

interface Occasion extends Look {
  id: string;
  label: string;
  words: RegExp;
  stems: string[];
}

const OCCASIONS: Occasion[] = [
  { id: "sorry", label: "apology", words: /sorry|apolog|patawad|tampo|forgive|away kami|nag-away/i, stems: ["gerbera", "peony", "tulip"], style: "aesthetic", presentation: "bouquet", wrapId: "tissue", vaseId: "jar", fillers: ["breath"] },
  { id: "birthday", label: "birthday", words: /birthday|bday|b-day|kaarawan|bertdey/i, stems: ["gerbera", "sunflower", "tulip", "peony"], style: "pixel", presentation: "bouquet", wrapId: "tissue", vaseId: "jar", fillers: ["breath"] },
  { id: "grad", label: "graduation or win", words: /grad|toga|diploma|board exam|passed|pasado|congrat|promot|new job|achievement/i, stems: ["sunflower", "lily", "rose", "tulip"], style: "creative", presentation: "bouquet", wrapId: "cello", vaseId: "jar", fillers: ["eucalyptus"] },
  { id: "care", label: "get-well wish", words: /sick|get well|hospital|recover|condolence|sympathy|loss|lamay|pakikiramay|pagaling|magpagaling/i, stems: ["lily", "sampaguita", "carnation"], style: "minimalist", presentation: "vase", wrapId: "newsprint", vaseId: "jar", fillers: ["eucalyptus"] },
  { id: "thanks", label: "thank-you", words: /thank|salamat|grateful|appreciat/i, stems: ["sunflower", "carnation", "tulip"], style: "creative", presentation: "bouquet", wrapId: "kraft", vaseId: "jar", fillers: ["fern"] },
  { id: "love", label: "love note", words: /anniv|love|mahal|jowa|crush|date|valentine|ligaw|i miss you|miss na kita|propose/i, stems: ["rose", "sampaguita", "peony", "waling"], style: "innovative", presentation: "bouquet", wrapId: "kraft", vaseId: "bud", fillers: ["breath"] },
];

const RECIPIENTS: { words: RegExp; phrase: string; stems: string[]; look?: Partial<Look> }[] = [
  { words: /\b(mom|mama|mommy|nanay|inay|mother|ina)\b/i, phrase: "your mom", stems: ["carnation", "peony"], look: { presentation: "vase", vaseId: "palayok" } },
  { words: /\b(lola|grandma|lolo|grandpa)\b/i, phrase: "your lola", stems: ["carnation", "sampaguita", "lily"], look: { presentation: "vase", vaseId: "palayok", style: "unique" } },
  { words: /\b(gf|girlfriend|bf|boyfriend|wife|husband|partner|jowa|asawa|crush|babe)\b/i, phrase: "your person", stems: ["rose", "sampaguita"] },
  { words: /\b(friend|barkada|bestie|bff|tropa|kaibigan)\b/i, phrase: "your friend", stems: ["sunflower", "gerbera"] },
  { words: /\b(teacher|prof|ma'am|sir|boss|mentor)\b/i, phrase: "your teacher", stems: ["lily", "sunflower"] },
  { words: /\b(myself|me|sarili)\b/i, phrase: "you", stems: ["sunflower", "peony"] },
];

const FLOWER_TERMS: { id: string; re: RegExp; why: string }[] = [
  { id: "rose", re: /\broses?\b/i, why: "Requested directly for classic romance" },
  { id: "sampaguita", re: /\b(sampaguita|jasmine)s?\b/i, why: "Requested directly for faithful Philippine jasmine" },
  { id: "sunflower", re: /\bsunflowers?\b/i, why: "Requested directly for bright warmth and loyalty" },
  { id: "tulip", re: /\btulips?\b/i, why: "Requested directly for cheerful, storybook charm" },
  { id: "gerbera", re: /\b(gerberas?|dais(?:y|ies))\b/i, why: "Requested directly for playful, sunny joy" },
  { id: "carnation", re: /\bcarnations?\b/i, why: "Requested directly for warm admiration" },
  { id: "gumamela", re: /\b(gumamela|hibiscus)\b/i, why: "Requested directly for bold tropical color" },
  { id: "lily", re: /\b(lil(?:y|ies))\b/i, why: "Requested directly for serene renewal and elegance" },
  { id: "peony", re: /\b(peon(?:y|ies))\b/i, why: "Requested directly for lush, soft romance" },
  { id: "waling", re: /\b(waling[- ]?waling|orchids?)\b/i, why: "Requested directly for rare heirloom beauty" },
];

interface ThemeMatch {
  id: string;
  label: string;
  re: RegExp;
  stems: string[];
  reason: string;
  look: Partial<Look>;
}

const THEMES: ThemeMatch[] = [
  {
    id: "fairytale",
    label: "fairy-tale",
    re: /thumbelina|fairy[- ]?tale|enchanted|storybook|princess|whimsical|magical/i,
    stems: ["tulip", "peony", "sampaguita"],
    reason: "Matches your fairy-tale theme (Thumbelina blooms inside a tulip, softened with blush peony)",
    look: { style: "aesthetic", presentation: "bouquet", wrapId: "tissue", fillers: ["breath"] },
  },
  {
    id: "coffee",
    label: "calm editorial",
    re: /coffee|calm|minimal|clean|peaceful|study|desk|aesthetic/i,
    stems: ["lily", "sampaguita", "tulip"],
    reason: "Matches a calm, understated desk or coffee-date vibe",
    look: { style: "minimalist", presentation: "vase", vaseId: "bud", wrapId: "newsprint", fillers: ["eucalyptus"] },
  },
  {
    id: "tropical",
    label: "Filipino tropical",
    re: /filipino|pinoy|tropical|manila|island|summer|fiesta/i,
    stems: ["gumamela", "sampaguita", "waling"],
    reason: "Celebrates iconic Philippine blooms with vibrant local character",
    look: { style: "creative", presentation: "bouquet", wrapId: "kraft", fillers: ["fern"] },
  },
  {
    id: "midnight",
    label: "midnight glow",
    re: /midnight|night|neon|galaxy|starry|futuristic|glow/i,
    stems: ["waling", "lily", "rose"],
    reason: "High-contrast blooms that shine under kinetic bioluminescent lighting",
    look: { style: "innovative", presentation: "vase", vaseId: "bud", fillers: ["statice"] },
  },
  {
    id: "retro",
    label: "cozy retro",
    re: /pixel|retro|gamer|game|8-?bit|16-?bit|stardew|cozy/i,
    stems: ["sunflower", "rose", "tulip"],
    reason: "Vibrant pixel-friendly silhouettes with cozy game nostalgia",
    look: { style: "pixel", presentation: "bouquet", wrapId: "kraft", fillers: ["breath"] },
  },
];

const COLORS: [RegExp, string][] = [
  [/pink|rosas|blush/i, "pink"],
  [/\bred\b|pula|crimson/i, "red"],
  [/white|puti|ivory/i, "white"],
  [/yellow|dilaw|gold|sunny/i, "yellow"],
  [/purple|violet|lila|ube|lavender/i, "purple"],
  [/coral|orange|peach/i, "coral"],
];

const STYLE_WORDS: [RegExp, ArtStyle][] = [
  [/pixel|retro|8-?bit|16-?bit|game/i, "pixel"],
  [/minimal|clean|simple line/i, "minimalist"],
  [/aesthetic|pastel|soft|dreamy/i, "aesthetic"],
  [/creative|collage|artsy|bold art/i, "creative"],
  [/unique|origami|geometric/i, "unique"],
  [/innovative|glow|futur|neon|kinetic/i, "innovative"],
];

export interface FloristContext {
  occasion?: string;
  recipient?: string;
  budget?: number;
  size?: SizeTier;
  presentation?: Presentation;
  style?: ArtStyle;
  tones: string[];
  requestedFlowers?: string[];
  theme?: string;
}

export interface DetectedFlower {
  id: string;
  name: string;
  inCatalog: boolean;
  price: number;
  swapToCommonId?: string;
  swapToCommonName?: string;
}

export interface Recommendation {
  reply: string;
  bouquet: Omit<Bouquet, "note"> | null;
  reasons: { id: string; name?: string; why: string }[];
  context: FloristContext;
  source?: "gemini" | "local";
  detected?: DetectedFlower[];
}

export function parse(text: string, prev: FloristContext, lastTotal: number): FloristContext {
  const ctx: FloristContext = {
    ...prev,
    tones: [...prev.tones],
    requestedFlowers: [...(prev.requestedFlowers ?? [])],
  };

  const explicitFlowers = FLOWER_TERMS.filter((f) => f.re.test(text)).map((f) => f.id);
  if (explicitFlowers.length) ctx.requestedFlowers = explicitFlowers;

  const theme = THEMES.find((t) => t.re.test(text));
  if (theme) ctx.theme = theme.id;

  const occ = OCCASIONS.find((o) => o.words.test(text));
  if (occ) ctx.occasion = occ.id;

  const rec = RECIPIENTS.find((r) => r.words.test(text));
  if (rec) ctx.recipient = rec.phrase;

  const money = text.match(/(?:₱|php|p)\s?(\d{2,5})|(\d{2,5})\s?(?:pesos|php|petot)|(?:under|below|budget|max|hanggang)\s?(?:of\s)?(?:₱|php|p)?\s?(\d{2,5})/i);
  if (money) ctx.budget = Number(money[1] ?? money[2] ?? money[3]);
  if (/cheaper|mas mura|tipid|less expensive|lower/i.test(text) && lastTotal) ctx.budget = Math.max(25, Math.floor(lastTotal * 0.7));

  if (/single|one (flower|stem)|isang|just one|quick/i.test(text)) ctx.size = "single";
  else if (/double|two (flowers|stems)|dalawa/i.test(text)) ctx.size = "double";
  else if (/triple|three (flowers|stems)|tatlo/i.test(text)) ctx.size = "triple";
  else if (/big|full|grand|bongga|marami|bigger|more flowers/i.test(text)) ctx.size = "full";

  if (/vase|windowsill|keepsake|palayok/i.test(text)) ctx.presentation = "vase";
  else if (/wrap|bouquet|bunch/i.test(text)) ctx.presentation = "bouquet";

  const st = STYLE_WORDS.find(([re]) => re.test(text));
  if (st) ctx.style = st[1];

  const tones = COLORS.filter(([re]) => re.test(text)).map(([, t]) => t);
  if (tones.length) ctx.tones = tones;

  return ctx;
}

function scoreFlowers(ctx: FloristContext): string[] {
  const occ = OCCASIONS.find((o) => o.id === ctx.occasion);
  const rec = RECIPIENTS.find((r) => r.phrase === ctx.recipient);
  const theme = THEMES.find((t) => t.id === ctx.theme);
  const requested = new Set(ctx.requestedFlowers ?? []);

  const scored = FLOWERS.map((f) => {
    let score = 0;
    if (requested.has(f.id)) score += 120;
    if (theme?.stems.includes(f.id)) score += 45;
    if (ctx.tones.some((t) => f.tones.includes(t))) score += 32;
    if (rec?.stems.includes(f.id)) score += 24;
    if (occ?.stems.includes(f.id)) score += 20;
    if (ctx.budget && f.price <= ctx.budget) score += 6;
    return { id: f.id, score, price: f.price };
  });

  scored.sort((a, b) => b.score - a.score || a.price - b.price);
  return scored.map((s) => s.id);
}

function compose(ctx: FloristContext): Omit<Bouquet, "note"> | null {
  const occ = OCCASIONS.find((o) => o.id === ctx.occasion);
  const rec = RECIPIENTS.find((r) => r.phrase === ctx.recipient);
  const theme = THEMES.find((t) => t.id === ctx.theme);
  const hasExplicit = (ctx.requestedFlowers?.length ?? 0) > 0;
  if (!occ && !rec && !theme && !hasExplicit && !ctx.tones.length) return null;

  const ranked = scoreFlowers(ctx);
  const look: Look = {
    style: "pixel",
    presentation: "bouquet",
    wrapId: "kraft",
    vaseId: "jar",
    fillers: ["breath"],
    ...pickLook(occ),
    ...rec?.look,
    ...theme?.look,
  };

  let size: SizeTier =
    ctx.size ??
    (ctx.budget
      ? ctx.budget >= 280
        ? "full"
        : ctx.budget >= 120
          ? "triple"
          : ctx.budget >= 65
            ? "double"
            : "single"
      : hasExplicit && ctx.requestedFlowers!.length === 1 && !occ
        ? "triple"
        : occ?.id === "love"
          ? "full"
          : "triple");

  const order: SizeTier[] = ["full", "triple", "double", "single"];
  const requested = ctx.requestedFlowers ?? [];

  for (;;) {
    const n = size === "full" ? 6 : SIZES[size].max;
    const pool = requested.length > 0 ? [...new Set([...requested, ...ranked])] : ranked;
    const distinctCount = requested.length > 0 ? Math.min(pool.length, Math.max(requested.length, n > 3 ? 3 : n)) : Math.min(pool.length, n > 3 ? 3 : n);
    let stems = Array.from({ length: n }, (_, i) => pool[i % distinctCount]);

    if (ctx.budget) {
      const byPrice = [...pool].sort((a, b) => (getFlower(a)?.price ?? 0) - (getFlower(b)?.price ?? 0));
      while (bouquetTotal({ stems }) > ctx.budget) {
        // Prefer replacing non-requested stems first so explicit flowers stay in the bouquet
        let exp = -1;
        for (let i = 0; i < stems.length; i++) {
          const isReq = requested.includes(stems[i]) && stems.filter((s) => s === stems[i]).length === 1;
          if (isReq) continue;
          if (exp === -1 || (getFlower(stems[i])?.price ?? 0) > (getFlower(stems[exp])?.price ?? 0)) exp = i;
        }
        if (exp === -1) {
          exp = stems.reduce((m, id, i) => ((getFlower(id)?.price ?? 0) > (getFlower(stems[m])?.price ?? 0) ? i : m), 0);
        }
        const cheaper = byPrice.find((id) => (getFlower(id)?.price ?? 0) < (getFlower(stems[exp])?.price ?? 0));
        if (!cheaper) break;
        stems = stems.map((id, i) => (i === exp ? cheaper : id));
      }
      if (size === "full" && bouquetTotal({ stems }) > ctx.budget) {
        while (stems.length > 5 && bouquetTotal({ stems }) > ctx.budget) stems = stems.slice(0, -1);
      }
      if (bouquetTotal({ stems }) > ctx.budget && size !== "single") {
        size = order[order.indexOf(size) + 1];
        continue;
      }
    }

    return {
      ...look,
      style: ctx.style ?? look.style,
      presentation: ctx.presentation ?? look.presentation,
      size,
      stems,
    };
  }
}

const pickLook = (occ?: Occasion): Partial<Look> =>
  occ ? { style: occ.style, presentation: occ.presentation, wrapId: occ.wrapId, vaseId: occ.vaseId, fillers: occ.fillers } : {};

const list = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`);

export function recommend(text: string, prev: FloristContext, lastTotal = 0): Recommendation {
  const context = parse(text, prev, lastTotal);
  const bouquet = compose(context);
  if (!bouquet) {
    return {
      reply: "Tell me a flower name, mood, theme, recipient, or budget. Try \"tulips and lilies under ₱200\" or \"Thumbelina fairy-tale pink bouquet\".",
      bouquet: null,
      reasons: [],
      context,
      source: "local",
    };
  }

  const unique = [...new Set(bouquet.stems)];
  const theme = THEMES.find((t) => t.id === context.theme);
  const requested = new Set(context.requestedFlowers ?? []);

  const reasons = unique.map((id) => {
    const f = getFlower(id);
    const term = FLOWER_TERMS.find((t) => t.id === id);
    let why = f?.meaning ?? "";
    if (requested.has(id) && term) {
      why = `${term.why}. ${f?.meaning ?? ""}`;
    } else if (theme && theme.stems.includes(id)) {
      why = `${theme.reason}. ${f?.meaning ?? ""}`;
    } else if (context.tones.length && f?.tones.some((t) => context.tones.includes(t))) {
      why = `Matches your ${context.tones.join("/")} palette. ${f.meaning}`;
    }
    return { id, name: f?.name, why };
  });

  const occ = OCCASIONS.find((o) => o.id === context.occasion);
  const who = context.recipient ?? (theme ? `a ${theme.label} mood` : "your request");
  const what = occ ? `${who}'s ${occ.label}` : who;
  const total = bouquetTotal(bouquet);
  const fits = context.budget
    ? total <= context.budget
      ? ` Fits neatly under your ${formatPHP(context.budget)} budget.`
      : ` Closest mix near your ${formatPHP(context.budget)} budget.`
    : "";

  const reply =
    `For ${what}, I picked ${list(unique.map((id) => getFlower(id)?.name ?? id))} ` +
    `in ${styleName(bouquet.style)} (${SIZES[bouquet.size].label.toLowerCase()} ${bouquet.presentation === "vase" ? "digital vase" : "bouquet"}, ${formatPHP(total)}).${fits}`;

  return { reply, bouquet, reasons, context, source: "local" };
}

/** Sample & local fallback Photo-to-Bouquet generator when GEMINI_API_KEY is not configured. */
export interface SamplePhotoPreset {
  id: string;
  label: string;
  caption: string;
  dominantHex: string;
  rareFlower: FlowerSpecies;
  commonPair: string[];
  swapToCommonId: string;
  style: ArtStyle;
  presentation: Presentation;
  wrapId: string;
}

export const SAMPLE_PHOTO_PRESETS: SamplePhotoPreset[] = [
  {
    id: "hydrangea",
    label: "Blue Hydrangea & White Lily",
    caption: "Sample photo: rare dusty-blue hydrangea cluster paired with white lilies",
    dominantHex: "#6f9ce6",
    rareFlower: {
      id: "custom-blue-hydrangea",
      name: "Blue Hydrangea",
      price: 135,
      meaning: "Heartfelt gratitude and quiet understanding (Rare custom bloom).",
      petals: 12,
      layers: 3,
      shape: "round",
      color: "#6f9ce6",
      light: "#c4dcff",
      shade: "#3c67b5",
      center: "#eef5ff",
      centerScale: 0.14,
      tones: ["blue", "calm", "rare"],
    },
    commonPair: ["lily", "sampaguita"],
    swapToCommonId: "lily",
    style: "aesthetic",
    presentation: "bouquet",
    wrapId: "cello",
  },
  {
    id: "lavender",
    label: "French Lavender & Yellow Tulip",
    caption: "Sample photo: fragrant purple lavender sprigs with sunny tulips",
    dominantHex: "#9b72cf",
    rareFlower: {
      id: "custom-french-lavender",
      name: "French Lavender",
      price: 115,
      meaning: "Serenity, devotion, and calm evenings (Rare custom bloom).",
      petals: 8,
      layers: 3,
      shape: "pointed",
      color: "#9b72cf",
      light: "#d9c2f5",
      shade: "#613d96",
      center: "#f4e6ff",
      centerScale: 0.12,
      tones: ["purple", "calm", "rare"],
    },
    commonPair: ["tulip", "sampaguita"],
    swapToCommonId: "waling",
    style: "minimalist",
    presentation: "vase",
    wrapId: "newsprint",
  },
];

export function analyzePhotoFallback(opts: { fileName?: string; dominantHex?: string; samplePreset?: string }): Recommendation {
  const lower = (opts.fileName ?? "").toLowerCase();
  const explicitCatalog = FLOWER_TERMS.filter((f) => f.re.test(lower)).map((f) => f.id);

  if (explicitCatalog.length > 0) {
    const stems = explicitCatalog.length === 1 ? [explicitCatalog[0], explicitCatalog[0], "sampaguita"] : explicitCatalog.slice(0, 3);
    const size: SizeTier = stems.length === 1 ? "single" : stems.length === 2 ? "double" : "triple";
    const bouquet: Omit<Bouquet, "note"> = {
      style: "aesthetic",
      presentation: "bouquet",
      size,
      stems,
      fillers: ["breath", "eucalyptus"],
      wrapId: "kraft",
      vaseId: "jar",
    };
    const detected: DetectedFlower[] = [...new Set(stems)].map((id) => {
      const f = getFlower(id)!;
      return { id, name: f.name, inCatalog: true, price: f.price };
    });
    return {
      reply: `Detected ${list(detected.map((d) => d.name))} from your photo and matched them straight to our catalog (${formatPHP(bouquetTotal(bouquet))}).`,
      bouquet,
      reasons: detected.map((d) => ({ id: d.id, name: d.name, why: getFlower(d.id)?.meaning ?? "" })),
      context: { tones: [] },
      source: "local",
      detected,
    };
  }

  const chosenPreset =
    SAMPLE_PHOTO_PRESETS.find((p) => p.id === opts.samplePreset) ??
    (lower.includes("lavender") || lower.includes("purple") ? SAMPLE_PHOTO_PRESETS[1] : SAMPLE_PHOTO_PRESETS[0]);

  const baseColor = opts.dominantHex && /^#[0-9a-fA-F]{6}$/.test(opts.dominantHex) ? opts.dominantHex : chosenPreset.rareFlower.color;
  const rare: FlowerSpecies =
    opts.dominantHex && !opts.samplePreset
      ? {
          ...chosenPreset.rareFlower,
          id: "custom-photo-bloom",
          name: "Custom Photo Bloom",
          color: baseColor,
          light: mix(baseColor, "#ffffff", 0.48),
          shade: mix(baseColor, "#1a1420", 0.35),
          meaning: "Dynamically generated from your uploaded photo's palette (Rare custom bloom).",
        }
      : chosenPreset.rareFlower;

  const commonSwap = getFlower(chosenPreset.swapToCommonId) ?? FLOWERS[0];
  const stems = [rare.id, chosenPreset.commonPair[0], chosenPreset.commonPair[1]];
  const bouquet: Omit<Bouquet, "note"> = {
    style: chosenPreset.style,
    presentation: chosenPreset.presentation,
    size: "triple",
    stems,
    fillers: ["breath", "eucalyptus"],
    wrapId: chosenPreset.wrapId,
    vaseId: "jar",
    customFlowers: { [rare.id]: rare },
  };

  const detected: DetectedFlower[] = [
    {
      id: rare.id,
      name: rare.name,
      inCatalog: false,
      price: rare.price,
      swapToCommonId: commonSwap.id,
      swapToCommonName: commonSwap.name,
    },
    ...chosenPreset.commonPair.map((id) => {
      const f = getFlower(id)!;
      return { id, name: f.name, inCatalog: true, price: f.price };
    }),
  ];

  return {
    reply: `Photo analyzed! Built a rare custom ${rare.name} (${formatPHP(rare.price)}) paired with ${list(chosenPreset.commonPair.map((id) => getFlower(id)?.name ?? id))}. It renders across all 6 art styles, or you can swap the rare stem for ${commonSwap.name} in one click.`,
    bouquet,
    reasons: [
      { id: rare.id, name: rare.name, why: rare.meaning },
      ...chosenPreset.commonPair.map((id) => ({ id, name: getFlower(id)?.name, why: getFlower(id)?.meaning ?? "" })),
    ],
    context: { tones: [] },
    source: "local",
    detected,
  };
}

const PAIRS: Record<string, [string, string]> = {
  rose: ["sampaguita", "peony"],
  sampaguita: ["waling", "lily"],
  sunflower: ["tulip", "gerbera"],
  tulip: ["sunflower", "sampaguita"],
  gerbera: ["carnation", "tulip"],
  carnation: ["peony", "gerbera"],
  gumamela: ["sunflower", "sampaguita"],
  lily: ["sampaguita", "rose"],
  peony: ["rose", "carnation"],
  waling: ["lily", "sampaguita"],
};

const MOOD_LOOK: Record<Mood, Look & { stems: string[] }> = {
  sweet: { stems: ["peony", "gerbera", "carnation"], style: "aesthetic", presentation: "bouquet", wrapId: "tissue", vaseId: "jar", fillers: ["breath"] },
  bold: { stems: ["sunflower", "gumamela", "rose"], style: "creative", presentation: "bouquet", wrapId: "kraft", vaseId: "jar", fillers: ["fern"] },
  calm: { stems: ["lily", "sampaguita", "tulip"], style: "minimalist", presentation: "vase", wrapId: "newsprint", vaseId: "jar", fillers: ["eucalyptus"] },
  joyful: { stems: ["sunflower", "tulip", "gerbera"], style: "pixel", presentation: "bouquet", wrapId: "cello", vaseId: "jar", fillers: ["breath"] },
  romantic: { stems: ["rose", "waling", "peony"], style: "innovative", presentation: "bouquet", wrapId: "kraft", vaseId: "bud", fillers: ["breath", "statice"] },
  rare: { stems: ["waling", "peony", "lily"], style: "unique", presentation: "vase", wrapId: "sage", vaseId: "palayok", fillers: ["statice"] },
};

const TONE_MOOD: [string, Mood][] = [
  ["rare", "rare"],
  ["romantic", "romantic"],
  ["sweet", "sweet"],
  ["calm", "calm"],
  ["bold", "bold"],
  ["joyful", "joyful"],
];

/** 1-click: one favorite flower or mood in, a complete full arrangement out. */
export function autoBuild(seed: { flower: string } | { mood: Mood }): Omit<Bouquet, "note"> {
  if ("mood" in seed) {
    const m = MOOD_LOOK[seed.mood];
    const [a, b, c] = m.stems;
    return { ...m, size: "full", stems: [a, b, a, c, b] };
  }
  const f = getFlower(seed.flower) ?? FLOWERS[0];
  const mood = TONE_MOOD.find(([t]) => f.tones.includes(t))?.[1] ?? "joyful";
  const [p1, p2] = PAIRS[f.id] ?? ["sampaguita", "lily"];
  const { stems: _ignore, ...look } = MOOD_LOOK[mood];
  void _ignore;
  const wrapId = f.tones.includes("white") ? "newsprint" : f.tones.includes("pink") ? "tissue" : f.tones.includes("purple") ? "sage" : "kraft";
  return { ...look, wrapId, size: "full", stems: [f.id, p1, f.id, p2, f.id] };
}

export const STARTER_PROMPTS = [
  "Thumbelina fairy-tale pink bouquet with tulips",
  "Tulips and lilies under ₱200",
  "Sorry gift for my jowa, something pink",
  "Graduation, bongga, for my brother",
];
