import { FLOWERS, SIZES, getFlower } from "./catalog";
import type { Bouquet } from "./types";

const php = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP", maximumFractionDigits: 0 });

export const formatPHP = (n: number) => php.format(n);

/** Only focal stems cost money. Fillers, wraps, and vases are free. */
export function bouquetTotal(b: Pick<Bouquet, "stems" | "customFlowers">): number {
  return b.stems.reduce((sum, id) => sum + (getFlower(id, b.customFlowers)?.price ?? 0), 0);
}

export function stemCounts(stems: string[]): { id: string; count: number }[] {
  const counts = new Map<string, number>();
  stems.forEach((id) => counts.set(id, (counts.get(id) ?? 0) + 1));
  return [...counts].map(([id, count]) => ({ id, count }));
}

export function sizeStatus(b: Pick<Bouquet, "stems" | "size">): { ready: boolean; message: string } {
  const { min, max, label } = SIZES[b.size];
  const n = b.stems.length;
  if (n < min) {
    const missing = min - n;
    return { ready: false, message: `Add ${missing} more stem${missing > 1 ? "s" : ""} for a ${label}` };
  }
  if (n > max) return { ready: false, message: `${label} holds ${max}. Remove ${n - max}.` };
  return { ready: true, message: `${n} stem${n > 1 ? "s" : ""} · fillers free` };
}

export const cheapestStem = Math.min(...FLOWERS.map((f) => f.price));
