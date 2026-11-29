import type { ReactNode } from "react";
import type { ArtStyle, FlowerSpecies } from "@/lib/types";
import { mix } from "@/lib/color";
import { bloomLayers, bloomPetals, centerRadius, rad, rotate, toPath, type Pt } from "./geometry";
import { pixelBloom, pixelPolygon, rasterLine, type ColorPaths } from "./pixel";

/** One drawing vocabulary per art style. Every arrangement is composed from these four verbs. */
export interface Painter {
  style: ArtStyle;
  /** Grid size positions snap to (0 = free placement). */
  snap: number;
  defs: ReactNode;
  shape(key: string, pts: Pt[], fill: string, shade: string, opacity?: number): ReactNode;
  line(key: string, pts: Pt[], color: string, width?: number): ReactNode;
  dot(key: string, x: number, y: number, r: number, color: string): ReactNode;
  head(key: string, sp: FlowerSpecies, R: number, open: number): ReactNode;
}

const PAPER = "#f3ede1";
const INK = "#2c2a26";
const BOLD = "#1d1a16";
const linePath = (pts: Pt[]) => toPath(pts, false);
const centroid = (pts: Pt[]): Pt => [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];

function pixel(): Painter {
  const C = 2;
  const cells = (key: string, m: ColorPaths, opacity = 1) => (
    <g key={key} shapeRendering="crispEdges" opacity={opacity}>
      {[...m].map(([c, d]) => (
        <path key={c} d={d} fill={c} />
      ))}
    </g>
  );
  return {
    style: "pixel",
    snap: C,
    defs: null,
    shape: (key, pts, fill, shade, opacity) => cells(key, pixelPolygon(pts, C, fill, shade), opacity),
    line: (key, pts, color, width = 2) => (
      <path key={key} d={rasterLine(pts, C, width > 2.5)} fill={color} shapeRendering="crispEdges" />
    ),
    dot: (key, x, y, r, color) => {
      const s = r > 2.6 ? C * 2 : C;
      return <rect key={key} x={Math.round(x / C) * C} y={Math.round(y / C) * C} width={s} height={s} fill={color} shapeRendering="crispEdges" />;
    },
    head: (key, sp, R, open) => cells(key, pixelBloom(sp, R, open, C)),
  };
}

function minimalist(): Painter {
  return {
    style: "minimalist",
    snap: 0,
    defs: null,
    shape: (key, pts, fill, _shade, opacity = 1) => (
      <path key={key} d={toPath(pts)} fill={mix(PAPER, fill, 0.3)} fillOpacity={opacity} stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
    ),
    line: (key, pts, _color, width = 2) => (
      <path key={key} d={linePath(pts)} fill="none" stroke={INK} strokeOpacity={0.85} strokeWidth={Math.max(0.7, width * 0.5)} strokeLinecap="round" />
    ),
    dot: (key, x, y, r, color) => <circle key={key} cx={x} cy={y} r={r * 0.85} fill={mix(PAPER, color, 0.4)} stroke={INK} strokeWidth={0.7} />,
    head: (key, sp, R, open) => {
      const cr = centerRadius(sp, R, open);
      return (
        <g key={key}>
          {bloomPetals(sp, R, open).map((p, i) => (
            <g key={i}>
              <path d={toPath(p.pts)} fill={mix(PAPER, sp.color, 0.14 + p.layer * 0.07)} stroke={INK} strokeWidth={0.95} strokeLinejoin="round" />
              {p.layer === 0 && (
                <path d={linePath([rotate([0, -p.L * 0.18], p.angle), rotate([0, -p.L * 0.62], p.angle)])} stroke={INK} strokeWidth={0.5} opacity={0.5} />
              )}
            </g>
          ))}
          <circle r={cr} fill={mix(PAPER, sp.center, 0.45)} stroke={INK} strokeWidth={0.95} />
          {[0, 72, 144, 216, 288].map((a) => {
            const [x, y] = rotate([0, -cr * 0.5], a);
            return <circle key={a} cx={x} cy={y} r={0.8} fill={INK} />;
          })}
        </g>
      );
    },
  };
}

function aesthetic(uid: string): Painter {
  return {
    style: "aesthetic",
    snap: 0,
    defs: (
      <filter id={`${uid}-soft`} x="-60%" y="-60%" width="220%" height="220%">
        <feGaussianBlur stdDeviation="9" />
      </filter>
    ),
    shape: (key, pts, fill, shade, opacity = 0.82) => (
      <g key={key}>
        <defs>
          <linearGradient id={`${uid}${key}g`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={mix(fill, "#ffffff", 0.35)} />
            <stop offset="100%" stopColor={shade} />
          </linearGradient>
        </defs>
        <path d={toPath(pts)} fill={`url(#${uid}${key}g)`} fillOpacity={opacity} stroke="#ffffff" strokeOpacity={0.7} strokeWidth={1.2} strokeLinejoin="round" />
      </g>
    ),
    line: (key, pts, color, width = 2) => (
      <path key={key} d={linePath(pts)} fill="none" stroke={mix(color, "#ffffff", 0.25)} strokeWidth={width * 1.1} strokeLinecap="round" opacity={0.9} />
    ),
    dot: (key, x, y, r, color) => <circle key={key} cx={x} cy={y} r={r} fill={mix(color, "#ffffff", 0.3)} opacity={0.92} />,
    head: (key, sp, R, open) => {
      const cr = centerRadius(sp, R, open);
      const gid = (k: number) => `${uid}${key}l${k}`;
      return (
        <g key={key}>
          <defs>
            {bloomLayers(sp, R, open).map((l, k) => (
              <radialGradient key={k} id={gid(k)} gradientUnits="userSpaceOnUse" cx="0" cy="0" r={l.L}>
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="35%" stopColor={sp.light} />
                <stop offset="100%" stopColor={l.fill} />
              </radialGradient>
            ))}
          </defs>
          <circle r={R * 1.05} fill={sp.light} opacity={0.38} filter={`url(#${uid}-soft)`} />
          {bloomPetals(sp, R, open).map((p, i) => (
            <path key={i} d={toPath(p.pts)} fill={`url(#${gid(p.layer)})`} fillOpacity={0.9} stroke="#ffffff" strokeOpacity={0.6} strokeWidth={0.8} />
          ))}
          <circle r={cr} fill={sp.center} />
          <circle r={cr * 0.45} cx={-cr * 0.3} cy={-cr * 0.3} fill="#ffffff" opacity={0.45} />
        </g>
      );
    },
  };
}

function creative(uid: string): Painter {
  const cut = `url(#${uid}-cut)`;
  return {
    style: "creative",
    snap: 0,
    defs: (
      <filter id={`${uid}-cut`} x="-25%" y="-25%" width="150%" height="150%">
        <feDropShadow dx="1.5" dy="2.5" stdDeviation="1.4" floodColor={BOLD} floodOpacity="0.35" />
      </filter>
    ),
    shape: (key, pts, fill, _shade, opacity = 1) => (
      <path key={key} d={toPath(pts)} fill={fill} fillOpacity={opacity} stroke={BOLD} strokeWidth={2} strokeLinejoin="round" filter={cut} />
    ),
    line: (key, pts, color, width = 2) => (
      <g key={key}>
        <path d={linePath(pts)} fill="none" stroke={BOLD} strokeWidth={width * 1.6 + 1.6} strokeLinecap="round" />
        <path d={linePath(pts)} fill="none" stroke={color} strokeWidth={width * 1.6} strokeLinecap="round" />
      </g>
    ),
    dot: (key, x, y, r, color) => <circle key={key} cx={x} cy={y} r={r * 1.1} fill={color} stroke={BOLD} strokeWidth={1} />,
    head: (key, sp, R, open) => {
      const cr = centerRadius(sp, R, open);
      return (
        <g key={key} filter={cut}>
          {bloomPetals(sp, R, open).map((p, i) => (
            <path
              key={i}
              d={toPath(p.pts)}
              transform={`rotate(${((i * 37 + p.layer * 11) % 13) - 6})`}
              fill={p.layer === 0 ? sp.color : p.fill}
              stroke={BOLD}
              strokeWidth={1.4}
              strokeLinejoin="round"
            />
          ))}
          <circle r={cr} fill={sp.center} stroke={BOLD} strokeWidth={1.4} />
          {Array.from({ length: 8 }, (_, j) => {
            const [x, y] = rotate([0, -cr * 0.6], j * 45);
            return <circle key={j} cx={x} cy={y} r={Math.max(0.9, cr * 0.12)} fill={sp.light} />;
          })}
        </g>
      );
    },
  };
}

function unique(): Painter {
  // Light arrives from the top-left; each facet's brightness follows its facing angle.
  const facet = (deg: number) => 0.5 + 0.5 * Math.cos(rad(deg - 315));
  return {
    style: "unique",
    snap: 0,
    defs: null,
    shape: (key, pts, fill, shade, opacity = 1) => {
      const c = centroid(pts);
      const lit = mix(fill, "#ffffff", 0.22);
      return (
        <g key={key} fillOpacity={opacity}>
          {pts.map((p, i) => {
            const q = pts[(i + 1) % pts.length];
            const ang = (Math.atan2((p[0] + q[0]) / 2 - c[0], -((p[1] + q[1]) / 2 - c[1])) * 180) / Math.PI;
            return (
              <path key={i} d={toPath([c, p, q])} fill={mix(shade, lit, facet(ang))} stroke={mix(shade, "#000000", 0.2)} strokeOpacity={0.35} strokeWidth={0.5} strokeLinejoin="round" />
            );
          })}
        </g>
      );
    },
    line: (key, pts, color, width = 2) => {
      const mid = pts[Math.floor(pts.length / 2)];
      return <path key={key} d={linePath([pts[0], mid, pts[pts.length - 1]])} fill="none" stroke={mix(color, "#000000", 0.12)} strokeWidth={width * 1.1} strokeLinejoin="miter" />;
    },
    dot: (key, x, y, r, color) => (
      <path key={key} d={toPath([[x, y - r * 1.4], [x + r, y], [x, y + r * 1.4], [x - r, y]])} fill={color} stroke={mix(color, "#000000", 0.3)} strokeWidth={0.4} />
    ),
    head: (key, sp, R, open) => {
      const cr = centerRadius(sp, R, open);
      return (
        <g key={key}>
          {bloomPetals(sp, R, open).map((p, i) => {
            const lit = mix(p.fill, "#ffffff", 0.25);
            const base: Pt = [0, 0];
            const l = rotate([-p.W, -p.L * 0.42], p.angle);
            const r = rotate([p.W, -p.L * 0.42], p.angle);
            const tip = rotate([0, -p.L], p.angle);
            const edge = mix(p.shade, "#000000", 0.25);
            return (
              <g key={i} stroke={edge} strokeOpacity={0.4} strokeWidth={0.5} strokeLinejoin="round">
                <path d={toPath([base, l, tip])} fill={mix(p.shade, lit, facet(p.angle - 40))} />
                <path d={toPath([base, tip, r])} fill={mix(p.shade, lit, facet(p.angle + 40))} />
              </g>
            );
          })}
          {Array.from({ length: 6 }, (_, j) => (
            <path
              key={j}
              d={toPath([[0, 0], rotate([0, -cr], j * 60), rotate([0, -cr], (j + 1) * 60)])}
              fill={mix(mix(sp.center, "#000000", 0.25), mix(sp.center, "#ffffff", 0.3), facet(j * 60 + 30))}
            />
          ))}
        </g>
      );
    },
  };
}

function innovative(uid: string): Painter {
  const glow = `url(#${uid}-glow)`;
  return {
    style: "innovative",
    snap: 0,
    defs: (
      <filter id={`${uid}-glow`} x="-60%" y="-60%" width="220%" height="220%">
        <feGaussianBlur stdDeviation="2.4" result="b" />
        <feMerge>
          <feMergeNode in="b" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    ),
    shape: (key, pts, fill, _shade, opacity = 1) => (
      <path key={key} d={toPath(pts)} fill={fill} fillOpacity={0.14 * opacity} stroke={mix(fill, "#ffffff", 0.45)} strokeWidth={1.3} strokeLinejoin="round" filter={glow} />
    ),
    line: (key, pts, color, width = 2) => (
      <path key={key} d={linePath(pts)} fill="none" stroke={mix(color, "#7ef0d8", 0.6)} strokeWidth={Math.max(1, width * 0.65)} strokeLinecap="round" opacity={0.85} filter={glow} />
    ),
    dot: (key, x, y, r, color) => <circle key={key} cx={x} cy={y} r={r * 0.9} fill={mix(color, "#c8fff4", 0.5)} filter={glow} />,
    head: (key, sp, R, open) => {
      const cr = centerRadius(sp, R, open);
      return (
        <g key={key} filter={glow}>
          {bloomPetals(sp, R, open).map((p, i) => (
            <g key={i}>
              <path d={toPath(p.pts)} fill={p.fill} fillOpacity={0.18} stroke={sp.light} strokeWidth={0.9} />
              {p.layer === 0 &&
                [-0.45, 0, 0.45].map((s) => {
                  const [x, y] = rotate([s * p.W, -p.L * 0.9], p.angle);
                  return (
                    <g key={s}>
                      <path d={`M0 0L${x.toFixed(1)} ${y.toFixed(1)}`} stroke={p.fill} strokeWidth={0.6} opacity={0.85} />
                      <circle cx={x} cy={y} r={1.3} fill={sp.light} />
                    </g>
                  );
                })}
            </g>
          ))}
          <circle r={Math.max(cr, 3)} fill="#ffffff" opacity={0.95} />
          <circle r={Math.max(cr, 3) * 1.7} fill="none" stroke={sp.light} strokeWidth={0.6} opacity={0.7} />
        </g>
      );
    },
  };
}

export function makePainter(style: ArtStyle, uid: string): Painter {
  switch (style) {
    case "pixel":
      return pixel();
    case "minimalist":
      return minimalist();
    case "aesthetic":
      return aesthetic(uid);
    case "creative":
      return creative(uid);
    case "unique":
      return unique();
    case "innovative":
      return innovative(uid);
  }
}

export const cleanId = (id: string) => id.replace(/[^a-zA-Z0-9]/g, "");
