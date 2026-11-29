import type { ArtStyle, Filler, FlowerSpecies, RarityTier, SizeTier, Vase, Wrap } from "./types";
import flowersData from "./flowers500.json";

export const FLOWERS: FlowerSpecies[] = flowersData as FlowerSpecies[];

export const RARITIES: { id: RarityTier; label: string }[] = [
  { id: "common", label: "Common" },
  { id: "rare", label: "Rare" },
  { id: "epic", label: "Epic" },
  { id: "unique", label: "Unique" },
];

export const FILLER_CATEGORIES = ["Delicate Blooms", "Foliage & Greens"] as const;
export const WRAP_CATEGORIES = ["Classic Papers", "Pastel Tissues", "Sheer & Luxury"] as const;

export const FILLERS: Filler[] = [
  // Delicate Blooms
  { id: "breath", name: "Baby's breath", category: "Delicate Blooms", kind: "breath", color: "#ffffff", leaf: "#7fa07a", meaning: "Everlasting care" },
  { id: "waxflower", name: "Blush waxflower", category: "Delicate Blooms", kind: "breath", color: "#f9c6d4", leaf: "#6b9166", meaning: "Lasting fondness" },
  { id: "chamomile", name: "Chamomile sprigs", category: "Delicate Blooms", kind: "breath", color: "#fbe38c", leaf: "#759c67", meaning: "Calm in busy days" },
  { id: "statice", name: "Statice", category: "Delicate Blooms", kind: "statice", color: "#9a7fd1", leaf: "#6f8f63", meaning: "Remembrance" },
  { id: "limonium", name: "Sky limonium", category: "Delicate Blooms", kind: "statice", color: "#82b4e8", leaf: "#6a8e6e", meaning: "Sweet thoughts" },
  { id: "queen-anne", name: "Queen Anne's lace", category: "Delicate Blooms", kind: "breath", color: "#f6f3e8", leaf: "#5f8c5b", meaning: "Quiet sanctuary" },

  // Foliage & Greens
  { id: "eucalyptus", name: "Eucalyptus", category: "Foliage & Greens", kind: "eucalyptus", color: "#8fb0a0", leaf: "#8fb0a0", meaning: "Calm and protection" },
  { id: "fern", name: "Leatherleaf fern", category: "Foliage & Greens", kind: "fern", color: "#3f7d4f", leaf: "#3f7d4f", meaning: "Sincerity" },
  { id: "olive", name: "Olive branch", category: "Foliage & Greens", kind: "eucalyptus", color: "#7d9164", leaf: "#7d9164", meaning: "Peace and steady grace" },
  { id: "ruscus", name: "Italian ruscus", category: "Foliage & Greens", kind: "eucalyptus", color: "#2d6a4f", leaf: "#2d6a4f", meaning: "Thoughtful devotion" },
  { id: "dusty-miller", name: "Dusty miller", category: "Foliage & Greens", kind: "fern", color: "#b5c7be", leaf: "#9db3a8", meaning: "Gentle delicacy" },
  { id: "willow", name: "Willow leaves", category: "Foliage & Greens", kind: "fern", color: "#588157", leaf: "#588157", meaning: "Resilience and grace" },
];

export const WRAPS: Wrap[] = [
  // Classic Papers
  { id: "kraft", name: "Kraft paper", category: "Classic Papers", paper: "#c99a62", shade: "#94683a", ribbon: "#d6336c" },
  { id: "newsprint", name: "Newsprint", category: "Classic Papers", paper: "#e9e4d6", shade: "#a9a291", ribbon: "#2b1e14" },
  { id: "cream-linen", name: "Cream linen", category: "Classic Papers", paper: "#f3ece0", shade: "#c9bca4", ribbon: "#8c5230" },
  { id: "espresso-kraft", name: "Espresso kraft", category: "Classic Papers", paper: "#7a583b", shade: "#4d3420", ribbon: "#e8c87a" },

  // Pastel Tissues
  { id: "tissue", name: "Magenta tissue", category: "Pastel Tissues", paper: "#e3528a", shade: "#a82a5c", ribbon: "#f0b43c" },
  { id: "blush-silk", name: "Blush silk", category: "Pastel Tissues", paper: "#f6c2d0", shade: "#cf8398", ribbon: "#a82a5c" },
  { id: "lavender-mist", name: "Lavender mist", category: "Pastel Tissues", paper: "#cbb8eb", shade: "#8c72bd", ribbon: "#5d3f94" },
  { id: "matcha-tissue", name: "Matcha tissue", category: "Pastel Tissues", paper: "#b6cfa8", shade: "#759465", ribbon: "#3c5934" },

  // Sheer & Luxury
  { id: "cello", name: "Clear cellophane", category: "Sheer & Luxury", paper: "#d9eef0", shade: "#8fbcc2", ribbon: "#c8243b" },
  { id: "frosted-vellum", name: "Frosted vellum", category: "Sheer & Luxury", paper: "#eef2f3", shade: "#bac4c7", ribbon: "#2b1e14" },
  { id: "sage", name: "Sage washi", category: "Sheer & Luxury", paper: "#9fb89a", shade: "#5f7d5a", ribbon: "#fbfaf3" },
  { id: "midnight-velvet", name: "Midnight velvet", category: "Sheer & Luxury", paper: "#28222e", shade: "#141018", ribbon: "#e8c87a" },
];

export const VASES: Vase[] = [
  { id: "bud", name: "Glass bud vase", shape: "bud", body: "#cfe9ea", shade: "#7fb3b6", clear: true },
  { id: "jar", name: "Mason jar", shape: "jar", body: "#d7ebe0", shade: "#86ad99", clear: true },
  { id: "palayok", name: "Clay palayok", shape: "palayok", body: "#b8643a", shade: "#7a3a1e", clear: false },
];

export const SIZES: Record<SizeTier, { label: string; min: number; max: number; hint: string }> = {
  single: { label: "Single", min: 1, max: 1, hint: "One stem, street-stall quick" },
  double: { label: "Double", min: 2, max: 2, hint: "Two stems with filler" },
  triple: { label: "Triple", min: 3, max: 3, hint: "Three stems with filler" },
  full: { label: "Full", min: 5, max: 12, hint: "5 to 12 stems" },
};

export const SIZE_ORDER: SizeTier[] = ["single", "double", "triple", "full"];

export const STYLES: { id: ArtStyle; name: string; line: string }[] = [
  { id: "pixel", name: "Pixel Art", line: "32-bit HD sprites, 2.5D shading, 3D tilt" },
  { id: "minimalist", name: "Minimalist", line: "Fine botanical line on paper grain" },
  { id: "aesthetic", name: "Aesthetic", line: "Pastel gradients, glass, drifting petals" },
  { id: "creative", name: "Creative", line: "Bold cut-paper collage" },
  { id: "unique", name: "Unique", line: "Folded origami facets" },
  { id: "innovative", name: "Innovative", line: "Kinetic blooms that pulse with sound" },
];

const byId = <T extends { id: string }>(list: T[]) => new Map(list.map((x) => [x.id, x]));
const flowerMap = byId(FLOWERS);
const fillerMap = byId(FILLERS);
const wrapMap = byId(WRAPS);
const vaseMap = byId(VASES);

export const getFlower = (id: string, custom?: Record<string, FlowerSpecies>) => custom?.[id] ?? flowerMap.get(id);
export const getFiller = (id: string) => fillerMap.get(id);
export const getWrap = (id: string) => wrapMap.get(id) ?? WRAPS[0];
export const getVase = (id: string) => vaseMap.get(id) ?? VASES[0];
export const styleName = (id: ArtStyle) => STYLES.find((s) => s.id === id)?.name ?? id;
export const isStyle = (v: unknown): v is ArtStyle => STYLES.some((s) => s.id === v);
