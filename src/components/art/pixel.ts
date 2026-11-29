import type { FlowerSpecies } from "@/lib/types";
import { mix } from "@/lib/color";
import { bloomLayers, centerRadius, halfWidth, pointInPolygon, rad, type Pt } from "./geometry";

/** color -> SVG path data made of square cells. One <path> per color keeps the DOM small. */
export type ColorPaths = Map<string, string>;

const cellPath = (x: number, y: number, c: number) => `M${x} ${y}h${c}v${c}h-${c}z`;
const add = (m: ColorPaths, color: string, x: number, y: number, c: number) => m.set(color, (m.get(color) ?? "") + cellPath(x, y, c));
const OUTLINE = "#1b1020";

/**
 * 32-bit HD pixel bloom rasterizer:
 * - Multi-tone color ramp with 2x2 checkerboard dithering
 * - 2.5D volumetric ambient occlusion near the flower center & layer overlaps
 * - Selective outlining (sel-out): sunlit top-left rim vs deep shadow bottom-right
 */
export function pixelBloom(sp: FlowerSpecies, R: number, open: number, cell: number): ColorPaths {
  const layers = bloomLayers(sp, R, open);
  const cR = centerRadius(sp, R, open);
  const half = Math.ceil((R * 1.04) / cell) + 1;
  const size = half * 2;
  const grid: (string | null)[] = new Array(size * size).fill(null);
  const step = 360 / sp.petals;
  const centerHi = mix(sp.center, "#ffffff", 0.45);
  const centerMid = mix(sp.center, "#ffffff", 0.16);
  const centerDark = mix(sp.center, OUTLINE, 0.42);

  for (let gy = 0; gy < size; gy++) {
    for (let gx = 0; gx < size; gx++) {
      const x = (gx - half + 0.5) * cell;
      const y = (gy - half + 0.5) * cell;
      const r = Math.hypot(x, y);
      const dither = ((gx + gy) & 1) === 0;
      let color: string | null = null;

      if (r <= cR) {
        const nr = r / Math.max(1, cR);
        const lit = (-x - y) / Math.max(1, cR * 1.4);
        if (lit > 0.35 && nr > 0.25 && nr < 0.8) color = centerHi;
        else if (nr > 0.78 && lit < 0) color = centerDark;
        else if (dither && lit > 0.1) color = centerMid;
        else color = sp.center;
      } else {
        const theta = (Math.atan2(x, -y) * 180) / Math.PI;
        for (let k = layers.length - 1; k >= 0; k--) {
          const ly = layers[k];
          const rel = theta - ly.offset;
          const d = rad(rel - Math.round(rel / step) * step);
          const along = r * Math.cos(d);
          const across = Math.abs(r * Math.sin(d));
          if (along <= 0 || along >= ly.L) continue;

          const hw = ly.W * halfWidth(sp.shape, along / ly.L);
          if (across <= hw + cell * 0.3) {
            const tAlong = along / ly.L;
            const tAcross = across / Math.max(1, hw);
            const sunlit = x * 0.65 + y * 0.8 < 0;

            const hi = mix(ly.fill, "#ffffff", 0.36);
            const midLight = mix(ly.fill, "#ffffff", 0.16);
            const deepShade = mix(ly.shade, OUTLINE, 0.28);

            // Ambient occlusion near center + layer depth
            if (tAlong < 0.24 || (k === 0 && layers.length > 1 && tAlong < 0.42)) {
              color = dither ? ly.shade : deepShade;
            } else if (tAcross > 0.72) {
              color = sunlit ? ly.fill : dither ? ly.shade : deepShade;
            } else if (tAcross > 0.48) {
              color = sunlit ? (dither ? ly.fill : midLight) : ly.shade;
            } else if (tAlong > 0.68 && sunlit) {
              color = tAlong > 0.82 && tAcross < 0.35 ? hi : dither ? hi : midLight;
            } else if (tAlong > 0.5 && sunlit && dither) {
              color = midLight;
            } else {
              color = ly.fill;
            }
            break;
          }
        }
      }
      grid[gy * size + gx] = color;
    }
  }

  const out: ColorPaths = new Map();
  const outLight = mix(sp.shade, OUTLINE, 0.28);
  const outDark = mix(sp.shade, OUTLINE, 0.72);
  const filled = (gx: number, gy: number) => gx >= 0 && gy >= 0 && gx < size && gy < size && grid[gy * size + gx] !== null;

  for (let gy = 0; gy < size; gy++) {
    for (let gx = 0; gx < size; gx++) {
      const c = grid[gy * size + gx];
      const px = (gx - half) * cell;
      const py = (gy - half) * cell;
      if (c) add(out, c, px, py, cell);
      else if (filled(gx - 1, gy) || filled(gx + 1, gy) || filled(gx, gy - 1) || filled(gx, gy + 1)) {
        const topLeft = gx + gy < size;
        add(out, topLeft ? outLight : outDark, px, py, cell);
      }
    }
  }
  return out;
}

/**
 * 32-bit 2.5D cylindrical polygon rasterizer for wraps, vases, leaves, and ribbon bows.
 */
export function pixelPolygon(pts: Pt[], cell: number, fill: string, shade: string): ColorPaths {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const x0 = Math.floor(Math.min(...xs) / cell) - 1;
  const x1 = Math.ceil(Math.max(...xs) / cell) + 1;
  const y0 = Math.floor(Math.min(...ys) / cell) - 1;
  const y1 = Math.ceil(Math.max(...ys) / cell) + 1;
  const inside = new Set<string>();
  for (let gy = y0; gy <= y1; gy++)
    for (let gx = x0; gx <= x1; gx++) if (pointInPolygon((gx + 0.5) * cell, (gy + 0.5) * cell, pts)) inside.add(`${gx},${gy}`);

  const out: ColorPaths = new Map();
  const span = Math.max(1, x1 - x0);
  const hi = mix(fill, "#ffffff", 0.32);
  const midLight = mix(fill, "#ffffff", 0.14);
  const deepShade = mix(shade, OUTLINE, 0.26);
  const outLight = mix(shade, OUTLINE, 0.34);
  const outDark = mix(shade, OUTLINE, 0.68);
  const has = (gx: number, gy: number) => inside.has(`${gx},${gy}`);

  for (let gy = y0; gy <= y1; gy++) {
    for (let gx = x0; gx <= x1; gx++) {
      if (has(gx, gy)) {
        const u = (gx - x0) / span;
        const dither = ((gx + gy) & 1) === 0;
        const topRim = !has(gx, gy - 1) || !has(gx, gy - 2);
        let c = fill;
        if (topRim && u < 0.72) c = hi;
        else if (u < 0.22) c = dither ? hi : midLight;
        else if (u < 0.38) c = dither ? midLight : fill;
        else if (u > 0.78) c = dither ? shade : deepShade;
        else if (u > 0.6) c = dither ? fill : shade;
        add(out, c, gx * cell, gy * cell, cell);
      } else if (has(gx - 1, gy) || has(gx + 1, gy) || has(gx, gy - 1) || has(gx, gy + 1)) {
        const topLeft = gx - x0 < span * 0.55 && gy - y0 < (y1 - y0) * 0.55;
        add(out, topLeft ? outLight : outDark, gx * cell, gy * cell, cell);
      }
    }
  }
  return out;
}

export function rasterLine(pts: Pt[], cell: number, thick = false): string {
  const seen = new Set<string>();
  let d = "";
  const put = (x: number, y: number) => {
    const gx = Math.floor(x / cell) * cell;
    const gy = Math.floor(y / cell) * cell;
    const k = `${gx},${gy}`;
    if (seen.has(k)) return;
    seen.add(k);
    d += cellPath(gx, gy, cell);
  };
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / (cell * 0.5)));
    for (let s = 0; s <= steps; s++) {
      const x = ax + ((bx - ax) * s) / steps;
      const y = ay + ((by - ay) * s) / steps;
      put(x, y);
      if (thick) put(x + cell, y);
    }
  }
  return d;
}
