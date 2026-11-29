import { FILLERS, FLOWERS, VASES, WRAPS, getFlower, isStyle } from "./catalog";
import type { Bouquet, FlowerSpecies, PaymentMethod, PetalShape, SavedBouquet, SizeTier } from "./types";

const SAVED_KEY = "pixelbloom:bouquets";
export const DRAFT_KEY = "pixelbloom:draft";

/** Persistence seam: swap `localStore` for a Supabase-backed store with the same shape. */
export interface BouquetStore {
  save(b: SavedBouquet): Promise<void>;
  get(id: string): Promise<SavedBouquet | null>;
}

function readAll(): Record<string, SavedBouquet> {
  try {
    return JSON.parse(localStorage.getItem(SAVED_KEY) ?? "{}");
  } catch {
    return {};
  }
}

export const localStore: BouquetStore = {
  async save(b) {
    const all = readAll();
    all[b.id] = b;
    localStorage.setItem(SAVED_KEY, JSON.stringify(all));
  },
  async get(id) {
    return sanitizeSaved(readAll()[id]);
  },
};

export function newId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (b) => (b % 36).toString(36)).join("");
}

const SIZES: SizeTier[] = ["single", "double", "triple", "full"];
const METHODS: PaymentMethod[] = ["gcash", "maya", "card"];
const SHAPES: PetalShape[] = ["round", "pointed", "cup", "star", "ruffle"];
const HEX = /^#[0-9a-fA-F]{6}$/;
const text = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const hex = (v: unknown, fallback: string) => (typeof v === "string" && HEX.test(v) ? v : fallback);
const num = (v: unknown, lo: number, hi: number, fallback: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback;
const knownIds = (v: unknown, list: { id: string }[], max: number) =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && list.some((i) => i.id === x)).slice(0, max) : [];

function sanitizeCustomFlowers(input: unknown): Record<string, FlowerSpecies> | undefined {
  if (!input || typeof input !== "object") return undefined;
  const out: Record<string, FlowerSpecies> = {};
  for (const [key, val] of Object.entries(input as Record<string, unknown>).slice(0, 6)) {
    if (!val || typeof val !== "object" || !key.startsWith("custom-")) continue;
    const f = val as Record<string, unknown>;
    out[key] = {
      id: key.slice(0, 40),
      name: text(f.name, 36) || "Rare Bloom",
      price: Math.round(num(f.price, 25, 450, 135)),
      meaning: text(f.meaning, 120) || "A rare bloom recreated from your photo.",
      petals: Math.round(num(f.petals, 4, 24, 8)),
      layers: Math.round(num(f.layers, 1, 4, 2)),
      shape: SHAPES.includes(f.shape as PetalShape) ? (f.shape as PetalShape) : "round",
      color: hex(f.color, "#7aa2f7"),
      light: hex(f.light, "#c0d6ff"),
      shade: hex(f.shade, "#4363b8"),
      center: hex(f.center, "#f6d36b"),
      centerScale: num(f.centerScale, 0.06, 0.4, 0.16),
      tones: Array.isArray(f.tones) ? f.tones.filter((t): t is string => typeof t === "string").slice(0, 4) : ["rare"],
    };
  }
  return Object.keys(out).length ? out : undefined;
}

/** Untrusted input (URL fragment, storage) becomes a valid Bouquet or null. */
export function sanitizeBouquet(input: unknown): Bouquet | null {
  if (!input || typeof input !== "object") return null;
  const o = input as Record<string, unknown>;
  const customFlowers = sanitizeCustomFlowers(o.customFlowers);
  const stems = Array.isArray(o.stems)
    ? o.stems
        .filter((x): x is string => typeof x === "string" && (FLOWERS.some((i) => i.id === x) || Boolean(customFlowers?.[x])))
        .slice(0, 12)
    : [];
  if (!stems.length || !isStyle(o.style)) return null;
  const note = (o.note ?? {}) as Record<string, unknown>;
  return {
    style: o.style,
    presentation: o.presentation === "vase" ? "vase" : "bouquet",
    size: SIZES.includes(o.size as SizeTier) ? (o.size as SizeTier) : "full",
    stems,
    fillers: knownIds(o.fillers, FILLERS, 4),
    wrapId: WRAPS.some((w) => w.id === o.wrapId) ? (o.wrapId as string) : WRAPS[0].id,
    vaseId: VASES.some((v) => v.id === o.vaseId) ? (o.vaseId as string) : VASES[0].id,
    note: { to: text(note.to, 40), from: text(note.from, 40), message: text(note.message, 280) },
    ...(customFlowers ? { customFlowers } : {}),
  };
}

export function sanitizeSaved(input: unknown): SavedBouquet | null {
  const b = sanitizeBouquet(input);
  if (!b) return null;
  const o = input as Record<string, unknown>;
  return {
    ...b,
    id: text(o.id, 24) || "gift",
    createdAt: text(o.createdAt, 40),
    total: b.stems.reduce((s, id) => s + (getFlower(id, b.customFlowers)?.price ?? 0), 0),
    paidWith: METHODS.includes(o.paidWith as PaymentMethod) ? (o.paidWith as PaymentMethod) : "gcash",
    reference: text(o.reference, 24),
  };
}

function toBase64Url(s: string): string {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(s: string): string {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64 + "===".slice((b64.length + 3) % 4));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

/** The gift travels inside the URL fragment so links open on any device without a backend. */
export function encodeGift(b: SavedBouquet): string {
  return toBase64Url(JSON.stringify(b));
}

export function decodeGift(fragment: string): SavedBouquet | null {
  try {
    const raw = new URLSearchParams(fragment.replace(/^#/, "")).get("g");
    return raw ? sanitizeSaved(JSON.parse(fromBase64Url(raw))) : null;
  } catch {
    return null;
  }
}

export function giftPath(b: SavedBouquet): string {
  return `/bouquet/${b.id}#g=${encodeGift(b)}`;
}
