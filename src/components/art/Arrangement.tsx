"use client";

import { useId, useMemo, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import type { Bouquet, FillerKind, VaseShape } from "@/lib/types";
import { getFiller, getFlower, getVase, getWrap } from "@/lib/catalog";
import { angleOf, cubic, lathe, leafPts, type Pt } from "./geometry";
import { cleanId, makePainter, type Painter } from "./painters";

export const VIEW_W = 400;
export const VIEW_H = 480;

interface Head {
  index: number;
  x: number;
  y: number;
  rot: number;
  R: number;
}

export function headLayout(n: number): Head[] {
  if (n <= 0) return [];
  if (n === 1) return [{ index: 0, x: 200, y: 168, rot: 0, R: 52 }];
  if (n === 2)
    return [
      { index: 0, x: 158, y: 186, rot: -8, R: 47 },
      { index: 1, x: 242, y: 170, rot: 8, R: 47 },
    ];
  if (n === 3)
    return [
      { index: 0, x: 144, y: 196, rot: -12, R: 43 },
      { index: 1, x: 200, y: 148, rot: 0, R: 45 },
      { index: 2, x: 256, y: 192, rot: 12, R: 43 },
    ];
  const R = Math.max(30, Math.min(42, 46 - (n - 4) * 2.2));
  const heads = Array.from({ length: n }, (_, i) => {
    const r = Math.sqrt((i + 0.5) / n);
    const a = (i * 137.508 * Math.PI) / 180;
    const x = 200 + Math.cos(a) * r * 112;
    return { index: i, x, y: 182 + Math.sin(a) * r * 72 - (1 - r) * 16, rot: (x - 200) * 0.12, R };
  });
  return heads.sort((a, b) => a.y - b.y);
}

const WRAP_BACK: Pt[] = [[102, 196], [146, 106], [200, 128], [254, 106], [298, 196], [236, 400], [164, 400]];
const WRAP_FRONT: Pt[] = [[122, 284], [200, 318], [278, 284], [238, 454], [162, 454]];
export const FLAP_LEFT: Pt[] = [[92, 128], [148, 74], [206, 92], [214, 410], [150, 406]];
export const FLAP_RIGHT: Pt[] = [[308, 128], [252, 74], [194, 92], [186, 410], [250, 406]];
export const BOW: Pt = [200, 398];

export const VASE_PROFILES: Record<VaseShape, { mouth: number; profile: [number, number][] }> = {
  bud: { mouth: 304, profile: [[300, 15], [306, 12], [334, 11], [362, 24], [394, 40], [424, 36], [446, 22]] },
  jar: { mouth: 296, profile: [[290, 50], [298, 46], [306, 54], [318, 56], [436, 56], [446, 48]] },
  palayok: { mouth: 304, profile: [[300, 42], [308, 50], [318, 40], [342, 62], [372, 80], [404, 74], [430, 54], [446, 34]] },
};

export function bowShapes([x, y]: Pt = BOW): Pt[][] {
  return [
    [[x, y], [x - 38, y - 18], [x - 42, y + 12]],
    [[x, y], [x + 38, y - 18], [x + 42, y + 12]],
    [[x - 2, y], [x - 16, y + 44], [x - 5, y + 40]],
    [[x + 2, y], [x + 16, y + 44], [x + 5, y + 40]],
    [[x - 8, y - 7], [x + 8, y - 7], [x + 8, y + 7], [x - 8, y + 7]],
  ];
}

function stemPoints(from: Pt, throat: Pt, end: Pt): Pt[] {
  const [x, y] = from;
  const c1: Pt = [x + (throat[0] - x) * 0.1, y + (throat[1] - y) * 0.45];
  const c2: Pt = [throat[0] + (x - throat[0]) * 0.22, throat[1] - 40];
  return [...cubic(from, c1, c2, throat, 12), end];
}

interface Sprig {
  line: Pt[];
  leaves: Pt[][];
  twigs: Pt[][];
  dots: { x: number; y: number; r: number }[];
  color: string;
  leaf: string;
}

function makeSprig(kind: FillerKind, color: string, leaf: string, angle: number, len: number, throat: Pt, end: Pt): Sprig {
  const a = (angle * Math.PI) / 180;
  const tip: Pt = [200 + Math.sin(a) * len, 208 - Math.cos(a) * len * 0.8];
  const line = stemPoints(tip, throat, end);
  const dir = (j: number) => angleOf(line[j + 1], line[j]);
  const s: Sprig = { line, leaves: [], twigs: [], dots: [], color, leaf };
  if (kind === "breath" || kind === "statice") {
    const count = kind === "breath" ? 11 : 8;
    const branch = line[3];
    for (let j = 0; j < count; j++) {
      const t = (j * 137.5 * Math.PI) / 180;
      const rr = 5 + (j % 4) * 5;
      const p = { x: tip[0] + Math.cos(t) * rr, y: tip[1] + Math.sin(t) * rr * 0.8, r: kind === "breath" ? 2.3 : 2.8 };
      s.dots.push(p);
      if (j % 2 === 0) s.twigs.push([branch, [p.x, p.y]]);
    }
    if (kind === "statice") [5, 7].forEach((j, i) => s.leaves.push(leafPts(line[j], 12, dir(j) + (i ? 60 : -60), 0.22)));
  } else if (kind === "eucalyptus") {
    for (let j = 0; j <= 6; j++) s.leaves.push(leafPts(line[j], 11, dir(j) + (j % 2 ? 72 : -72), 0.5));
  } else {
    for (let j = 0; j <= 7; j++) {
      const l = 6 + j * 1.3;
      s.leaves.push(leafPts(line[j], l, dir(j) - 58, 0.28), leafPts(line[j], l, dir(j) + 58, 0.28));
    }
  }
  return s;
}

function paintSprig(p: Painter, key: string, s: Sprig): ReactNode {
  return (
    <g key={key}>
      {p.line(`${key}l`, s.line, s.leaf, 1.4)}
      {s.twigs.map((t, i) => p.line(`${key}t${i}`, t, s.leaf, 0.8))}
      {s.leaves.map((l, i) => p.shape(`${key}f${i}`, l, s.leaf, mix2(s.leaf)))}
      {s.dots.map((d, i) => p.dot(`${key}d${i}`, d.x, d.y, d.r, s.color))}
    </g>
  );
}

const mix2 = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.round(v * 0.68).toString(16).padStart(2, "0");
  return `#${f((n >> 16) & 255)}${f((n >> 8) & 255)}${f(n & 255)}`;
};

export interface ArrangementProps {
  bouquet: Pick<Bouquet, "style" | "presentation" | "stems" | "fillers" | "wrapId" | "vaseId" | "customFlowers">;
  open?: number;
  className?: string;
  label?: string;
  interactive?: boolean;
  onStemTap?: (index: number) => void;
  pulse?: { index: number; key: number } | null;
}

export function Arrangement({ bouquet, open = 1, className, label, interactive = false, onStemTap, pulse }: ArrangementProps) {
  const uid = cleanId(useId());
  const reduce = useReducedMotion();
  const { style, presentation, stems, fillers, wrapId, vaseId, customFlowers } = bouquet;
  const painter = useMemo(() => makePainter(style, uid), [style, uid]);
  const isVase = presentation === "vase";
  const wrap = getWrap(wrapId);
  const vase = getVase(vaseId);
  const vp = VASE_PROFILES[vase.shape];
  const throat: Pt = isVase ? [200, vp.mouth] : [BOW[0], BOW[1] - 2];
  const heads = useMemo(() => {
    const snap = painter.snap;
    return headLayout(stems.length).map((h) =>
      snap ? { ...h, x: Math.round(h.x / snap) * snap, y: Math.round(h.y / snap) * snap, rot: 0 } : h,
    );
  }, [stems.length, painter.snap]);

  const backdrop = useMemo(() => {
    const endFor = (x: number): Pt => (isVase ? [200 + (x - 200) * 0.12, 434] : [200 + (x - 200) * 0.24, 458]);
    const per = stems.length > 3 ? 3 : 2;
    const kinds = fillers.map((id) => getFiller(id)).filter((f) => !!f);
    const list = Array.from({ length: per }, () => kinds).flat();
    const big = stems.length > 3 ? 18 : 0;
    const sprigs = list.map((f, i) => {
      const angle = -78 + (156 * (i + 0.5)) / list.length;
      return paintSprig(painter, `s${i}`, makeSprig(f.kind, f.color, f.leaf, angle, 118 + (i % 3) * 14 + big, throat, endFor(200 + Math.sin((angle * Math.PI) / 180) * 120)));
    });
    const stemNodes = heads.map((h) => {
      const sp = getFlower(stems[h.index], customFlowers);
      const pts = stemPoints([h.x, h.y], throat, endFor(h.x));
      const j = 6;
      const leaf = leafPts(pts[j], 18, angleOf(pts[j + 1], pts[j]) + (h.x < 200 ? -62 : 62), 0.3);
      return (
        <g key={`st${h.index}`}>
          {painter.line(`st${h.index}l`, pts, sp?.tones.includes("white") ? "#6f9a5e" : "#4f8a4a", 2.6)}
          {painter.shape(`st${h.index}f`, leaf, "#5d9a55", "#3b6d3a")}
        </g>
      );
    });
    return { sprigs, stemNodes };
  }, [painter, heads, stems, fillers, customFlowers, throat[0], throat[1], isVase]); // eslint-disable-line react-hooks/exhaustive-deps

  const front = useMemo(() => {
    if (isVase) {
      const body = lathe(vp.profile);
      const water = vase.clear ? lathe(vp.profile.filter(([y]) => y >= 360).map(([y, w]) => [y, Math.max(4, w - 4)] as [number, number])) : null;
      return (
        <g>
          {water && painter.shape("water", water, "#bfe3ff", "#7fb8e6", 0.4)}
          {painter.shape("vase", body, vase.body, vase.shade, vase.clear ? 0.55 : 1)}
        </g>
      );
    }
    return (
      <g>
        {painter.shape("wf", WRAP_FRONT, wrap.paper, wrap.shade, wrap.id === "cello" ? 0.6 : 1)}
        {bowShapes().map((pts, i) => painter.shape(`bow${i}`, pts, wrap.ribbon, mix2(wrap.ribbon)))}
      </g>
    );
  }, [painter, isVase, vp, vase, wrap]);

  const sway = style === "innovative" && !reduce;
  const tilt3d = style === "pixel" && interactive && !reduce;
  const rawRx = useMotionValue(0);
  const rawRy = useMotionValue(0);
  const rotateX = useSpring(rawRx, { stiffness: 180, damping: 20 });
  const rotateY = useSpring(rawRy, { stiffness: 180, damping: 20 });

  const onTiltMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!tilt3d) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    rawRy.set(nx * 14);
    rawRx.set(-ny * 10);
  };

  const resetTilt = () => {
    rawRx.set(0);
    rawRy.set(0);
  };

  const tapKey = (i: number) => (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onStemTap?.(i);
    }
  };

  const svgNode = (
    <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} className={tilt3d ? "h-full w-full" : className} role={interactive ? "group" : "img"} aria-label={label ?? "Flower arrangement"}>
      <defs>{painter.defs}</defs>
      {!isVase && painter.shape("wb", WRAP_BACK, wrap.paper, wrap.shade, wrap.id === "cello" ? 0.45 : 1)}
      <g>{backdrop.sprigs}</g>
      <g>{backdrop.stemNodes}</g>
      <g>
        {heads.map((h) => {
          const sp = getFlower(stems[h.index], customFlowers);
          if (!sp) return null;
          const k = pulse && pulse.index === h.index ? pulse.key : 0;
          return (
            <g key={h.index} transform={`translate(${h.x} ${h.y}) rotate(${h.rot})`}>
              <motion.g
                key={k}
                initial={k ? { scale: 1.28 } : false}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 260, damping: 11 }}
                style={{ transformBox: "fill-box", transformOrigin: "center" }}
              >
                <motion.g
                  animate={sway ? { rotate: [-5, 5, -5] } : undefined}
                  transition={sway ? { duration: 3.2 + (h.index % 4) * 0.45, repeat: Infinity, ease: "easeInOut" } : undefined}
                  whileHover={interactive && style !== "pixel" ? { scale: 1.07 } : undefined}
                  style={{ transformBox: "fill-box", transformOrigin: "center" }}
                >
                  <g
                    className={interactive ? "pb-head cursor-pointer" : undefined}
                    role={interactive ? "button" : undefined}
                    tabIndex={interactive ? 0 : undefined}
                    aria-label={interactive ? `${sp.name}. ${sp.meaning}` : undefined}
                    onClick={interactive ? () => onStemTap?.(h.index) : undefined}
                    onKeyDown={interactive ? tapKey(h.index) : undefined}
                  >
                    {interactive && <circle r={h.R * 1.05} fill="transparent" />}
                    {painter.head(`h${h.index}`, sp, h.R, open)}
                  </g>
                </motion.g>
              </motion.g>
            </g>
          );
        })}
      </g>
      {front}
    </svg>
  );

  if (!tilt3d) return svgNode;

  return (
    <div
      onPointerMove={onTiltMove}
      onPointerLeave={resetTilt}
      style={{ perspective: 900 }}
      className={className}
    >
      <motion.div
        style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
        className="h-full w-full"
      >
        {svgNode}
      </motion.div>
    </div>
  );
}
