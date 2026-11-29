"use client";

import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import { useReducedMotion } from "framer-motion";

export type ParticleKind = "none" | "dust" | "fireflies" | "petals" | "pixel" | "spores";

export interface ParticlesHandle {
  /** Water droplets falling from a point (fractions of the canvas box). */
  pour(xFrac: number, yFrac: number): void;
  /** A celebratory burst of petals from a point. */
  burst(xFrac: number, yFrac: number, colors?: string[]): void;
}

interface P {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  rot: number;
  vr: number;
  life: number;
  max: number;
  color: string;
  type: "ambient" | "drop" | "burst";
}

const AMBIENT: Record<ParticleKind, number> = { none: 0, dust: 38, fireflies: 20, petals: 14, pixel: 16, spores: 28 };
const PETAL_COLORS = ["#f7b6c8", "#fbd3de", "#e9c6f2", "#ffe1ea"];

export function Particles({ kind, className, ref }: { kind: ParticleKind; className?: string; ref?: Ref<ParticlesHandle> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const list = useRef<P[]>([]);
  const size = useRef({ w: 0, h: 0, dpr: 1 });
  const reduce = useReducedMotion();

  useImperativeHandle(ref, () => ({
    pour(xf, yf) {
      const { w, h, dpr } = size.current;
      for (let i = 0; i < 2; i++)
        list.current.push({
          x: xf * w + (Math.random() - 0.5) * 14 * dpr,
          y: yf * h,
          vx: (Math.random() - 0.6) * 0.5 * dpr,
          vy: (1.2 + Math.random()) * dpr,
          size: (2 + Math.random() * 1.6) * dpr,
          phase: 0,
          rot: 0,
          vr: 0,
          life: 0,
          max: 60,
          color: "#cfeaff",
          type: "drop",
        });
    },
    burst(xf, yf, colors = PETAL_COLORS) {
      const { w, h, dpr } = size.current;
      const n = reduce ? 8 : 36;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = (1.5 + Math.random() * 3.5) * dpr;
        list.current.push({
          x: xf * w,
          y: yf * h,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 2.5 * dpr,
          size: (3 + Math.random() * 3) * dpr,
          phase: 0,
          rot: Math.random() * 6,
          vr: (Math.random() - 0.5) * 0.3,
          life: 0,
          max: 110,
          color: colors[i % colors.length],
          type: "burst",
        });
      }
    },
  }));

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;

    const spawn = (anywhere: boolean): P => {
      const { w, h, dpr } = size.current;
      const base = { x: Math.random() * w, y: anywhere ? Math.random() * h : -10, phase: Math.random() * 6.28, rot: Math.random() * 6, life: 0, max: Infinity, type: "ambient" as const };
      switch (kind) {
        case "petals":
          return { ...base, vx: (0.2 + Math.random() * 0.3) * dpr, vy: (0.35 + Math.random() * 0.35) * dpr, size: (4 + Math.random() * 3) * dpr, vr: (Math.random() - 0.5) * 0.04, color: PETAL_COLORS[Math.floor(Math.random() * 4)] };
        case "fireflies":
          return { ...base, y: Math.random() * h, vx: 0, vy: 0, size: (1.6 + Math.random() * 1.4) * dpr, vr: 0, color: "#e8ff9a" };
        case "pixel":
          return { ...base, y: Math.random() * h, vx: 0, vy: 0, size: 4 * dpr, vr: 0, color: Math.random() > 0.5 ? "#fff3a3" : "#b8ff9e" };
        case "spores":
          return { ...base, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.15 * dpr, vy: -(0.1 + Math.random() * 0.25) * dpr, size: (1 + Math.random() * 1.8) * dpr, vr: 0, color: Math.random() > 0.4 ? "#7ef0d8" : "#d6a8ff" };
        default:
          return { ...base, y: Math.random() * h, vx: (0.05 + Math.random() * 0.12) * dpr, vy: -(0.04 + Math.random() * 0.1) * dpr, size: (0.8 + Math.random() * 1.6) * dpr, vr: 0, color: "#fff1c4" };
      }
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = el.clientWidth * dpr;
      const h = el.clientHeight * dpr;
      el.width = w;
      el.height = h;
      size.current = { w, h, dpr };
      list.current = list.current.filter((p) => p.type !== "ambient");
      const n = reduce ? 0 : AMBIENT[kind];
      for (let i = 0; i < n; i++) list.current.push(spawn(true));
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    let raf = 0;
    let t = 0;
    const draw = () => {
      t++;
      const { w, h, dpr } = size.current;
      ctx.clearRect(0, 0, w, h);
      const next: P[] = [];
      for (const p of list.current) {
        p.life++;
        p.phase += 0.03;
        if (p.type === "drop") {
          p.vy += 0.12 * dpr;
          p.x += p.vx;
          p.y += p.vy;
          ctx.globalAlpha = Math.max(0, 1 - p.life / p.max);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, p.size * 0.7, p.size * 1.3, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.type === "burst") {
          p.vy += 0.06 * dpr;
          p.vx *= 0.985;
          p.x += p.vx;
          p.y += p.vy;
          p.rot += p.vr;
          ctx.globalAlpha = Math.max(0, 1 - p.life / p.max);
          ctx.fillStyle = p.color;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          if (kind === "petals") {
            p.x += p.vx + Math.sin(p.phase) * 0.4 * dpr;
            p.y += p.vy;
            p.rot += p.vr;
            ctx.globalAlpha = 0.75;
            ctx.fillStyle = p.color;
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.beginPath();
            ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          } else if (kind === "pixel") {
            const on = Math.sin(p.phase * 1.6) > -0.2;
            if (t % 90 === 0) {
              p.x += (Math.random() - 0.5) * 24 * dpr;
              p.y += (Math.random() - 0.5) * 16 * dpr;
            }
            if (on) {
              const g = 4 * dpr;
              ctx.globalAlpha = 0.9;
              ctx.fillStyle = p.color;
              ctx.fillRect(Math.round(p.x / g) * g, Math.round(p.y / g) * g, p.size, p.size);
            }
          } else {
            const glow = kind === "fireflies" || kind === "spores";
            if (kind === "fireflies") {
              p.x += Math.sin(p.phase * 0.7) * 0.35 * dpr;
              p.y += Math.cos(p.phase * 0.5) * 0.25 * dpr;
            } else {
              p.x += p.vx;
              p.y += p.vy;
            }
            ctx.globalAlpha = glow ? 0.35 + 0.55 * Math.max(0, Math.sin(p.phase)) : 0.25 + 0.3 * Math.max(0, Math.sin(p.phase));
            ctx.fillStyle = p.color;
            ctx.shadowColor = p.color;
            ctx.shadowBlur = glow ? 10 * dpr : 0;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
          }
          if (p.y > h + 20 || p.x > w + 20 || p.y < -30 || p.x < -30) {
            const fresh = spawn(false);
            if (kind !== "petals") fresh.y = kind === "dust" || kind === "spores" ? h + 5 : Math.random() * h;
            next.push(fresh);
            continue;
          }
        }
        if (p.life < p.max && p.y < h + 40) next.push(p);
      }
      ctx.globalAlpha = 1;
      list.current = next;
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [kind, reduce]);

  return <canvas ref={canvas} className={`pointer-events-none absolute inset-0 h-full w-full ${className ?? ""}`} aria-hidden="true" />;
}
