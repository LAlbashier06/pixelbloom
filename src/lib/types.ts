export type ArtStyle = "pixel" | "minimalist" | "aesthetic" | "creative" | "unique" | "innovative";
export type Presentation = "bouquet" | "vase";
export type SizeTier = "single" | "double" | "triple" | "full";
export type RarityTier = "common" | "rare" | "epic" | "unique";
export type PetalShape = "round" | "pointed" | "cup" | "star" | "ruffle";
export type FillerKind = "breath" | "eucalyptus" | "fern" | "statice";
export type VaseShape = "bud" | "jar" | "palayok";
export type PaymentMethod = "gcash" | "maya" | "card";

export interface FlowerSpecies {
  id: string;
  name: string;
  local?: string;
  rarity?: RarityTier;
  /** Price per stem in PHP. Illustrative prototype pricing. */
  price: number;
  meaning: string;
  petals: number;
  layers: number;
  shape: PetalShape;
  color: string;
  light: string;
  shade: string;
  center: string;
  centerScale: number;
  tones: string[];
}

export interface Filler {
  id: string;
  name: string;
  category?: "Delicate Blooms" | "Foliage & Greens";
  kind: FillerKind;
  color: string;
  leaf: string;
  meaning: string;
}

export interface Wrap {
  id: string;
  name: string;
  category?: "Classic Papers" | "Pastel Tissues" | "Sheer & Luxury";
  paper: string;
  shade: string;
  ribbon: string;
}

export interface Vase {
  id: string;
  name: string;
  shape: VaseShape;
  body: string;
  shade: string;
  clear: boolean;
}

export interface GiftNote {
  to: string;
  from: string;
  message: string;
}

/** Everything needed to render and price an arrangement. Mirrors a future `bouquets` table row. */
export interface Bouquet {
  style: ArtStyle;
  presentation: Presentation;
  size: SizeTier;
  /** Focal stem species ids; duplicates allowed. */
  stems: string[];
  fillers: string[];
  wrapId: string;
  vaseId: string;
  note: GiftNote;
  /** Dynamically generated parametric flower recipes (e.g. from Photo-to-Bouquet). */
  customFlowers?: Record<string, FlowerSpecies>;
}

export interface SavedBouquet extends Bouquet {
  id: string;
  createdAt: string;
  total: number;
  paidWith: PaymentMethod;
  reference: string;
}
