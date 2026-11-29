import type { FlowerSpecies, PetalShape } from "@/lib/types";
import { mix } from "@/lib/color";

export type Pt = [number, number];
export const rad = (d: number) => (d * Math.PI) / 180;
export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

/** Same convention as SVG rotate(): positive degrees turn clockwise on screen. */
export function rotate([x, y]: Pt, deg: number): Pt {
  const c = Math.cos(rad(deg));
  const s = Math.sin(rad(deg));
  return [x * c - y * s, x * s + y * c];
}

export function toPath(pts: Pt[], close = true): string {
  return pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("") + (close ? "Z" : "");
}

/** Petal half-width profile (0..1) along its length t (0 = base, 1 = tip). */
export function halfWidth(shape: PetalShape, t: number): number {
  const s = Math.max(0, Math.sin(Math.PI * t));
  switch (shape) {
    case "round":
      return Math.pow(s, 0.6) * (0.78 + 0.22 * t);
    case "pointed":
      return Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 0.7))), 1.2);
    case "cup":
      return Math.pow(s, 0.35);
    case "star":
      return 0.55 * Math.pow(s, 1.1);
    case "ruffle":
      return Math.pow(s, 0.5) * (1 + 0.12 * Math.sin(t * Math.PI * 7));
  }
}

export function petalPoints(shape: PetalShape, L: number, W: number, n = 9): Pt[] {
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const h = W * halfWidth(shape, t);
    left.push([-h, -L * t]);
    right.push([h, -L * t]);
  }
  return [...left, ...right.reverse()];
}

export interface LayerGeo {
  L: number;
  W: number;
  offset: number;
  fill: string;
  shade: string;
}

export interface PetalGeo extends LayerGeo {
  angle: number;
  layer: number;
  pts: Pt[];
}

/** Concentric petal rings. `open` 0 = tight bud, 1 = full bloom. */
export function bloomLayers(sp: FlowerSpecies, R: number, open: number): LayerGeo[] {
  const o = clamp(open);
  const n = sp.petals;
  const step = (0.62 / Math.max(sp.layers, 2)) * (0.45 + 0.55 * o);
  return Array.from({ length: sp.layers }, (_, k) => {
    const L = R * (0.42 + 0.58 * o) * (1 - k * step);
    const t = sp.layers > 1 ? k / (sp.layers - 1) : 0;
    return {
      L,
      W: L * Math.min(0.58, 2.3 / n) * (0.55 + 0.45 * o),
      offset: k * (180 / n) + (sp.shape === "cup" ? k * 23 : 0) + (1 - o) * 30 * k,
      fill: mix(sp.color, sp.light, t * 0.75),
      shade: mix(sp.shade, sp.color, t * 0.5),
    };
  });
}

export function bloomPetals(sp: FlowerSpecies, R: number, open: number): PetalGeo[] {
  const out: PetalGeo[] = [];
  bloomLayers(sp, R, open).forEach((ly, layer) => {
    const base = petalPoints(sp.shape, ly.L, ly.W);
    for (let i = 0; i < sp.petals; i++) {
      const angle = ly.offset + (i * 360) / sp.petals;
      out.push({ ...ly, angle, layer, pts: base.map((p) => rotate(p, angle)) });
    }
  });
  return out;
}

export const centerRadius = (sp: FlowerSpecies, R: number, open: number) => R * sp.centerScale * (0.75 + 0.25 * clamp(open));

export function cubic(p0: Pt, p1: Pt, p2: Pt, p3: Pt, steps = 12): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
    out.push([a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]]);
  }
  return out;
}

export function leafPts([x, y]: Pt, len: number, angle: number, width = 0.32): Pt[] {
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    const w = len * width * Math.sin(Math.PI * t);
    left.push([-w, -len * t]);
    right.push([w, -len * t]);
  }
  return [...left, ...right.reverse()].map((p) => {
    const [rx, ry] = rotate(p, angle);
    return [rx + x, ry + y] as Pt;
  });
}

/** Symmetric outline from a [y, halfWidth] profile, like turning a vase on a lathe. */
export function lathe(profile: [number, number][], cx = 200): Pt[] {
  const right = profile.map(([y, w]) => [cx + w, y] as Pt);
  const left = [...profile].reverse().map(([y, w]) => [cx - w, y] as Pt);
  return [...right, ...left];
}

export function pointInPolygon(x: number, y: number, pts: Pt[]): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export const angleOf = (from: Pt, to: Pt) => (Math.atan2(to[0] - from[0], -(to[1] - from[1])) * 180) / Math.PI;
