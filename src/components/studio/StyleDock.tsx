"use client";

import { useRef } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from "framer-motion";
import { STYLES } from "@/lib/catalog";
import type { ArtStyle } from "@/lib/types";

interface StyleDockProps {
  value: ArtStyle;
  onChange: (style: ArtStyle) => void;
}

const SWATCH: Record<ArtStyle, string> = {
  pixel: "bg-[#58388a] ring-[#f2a46a]",
  minimalist: "bg-[#f2ece0] ring-[#2c2a26]",
  aesthetic: "bg-[#ffd3e2] ring-[#b83353]",
  creative: "bg-[#f2b233] ring-[#1f8a8a]",
  unique: "bg-[#36427c] ring-[#d99b38]",
  innovative: "bg-[#0a1828] ring-[#7ef0d8]",
};

function DockItem({
  id,
  name,
  selected,
  mouseX,
  onSelect,
}: {
  id: ArtStyle;
  name: string;
  selected: boolean;
  mouseX: MotionValue<number>;
  onSelect: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const reduce = useReducedMotion();

  const distance = useTransform(mouseX, (val) => {
    const bounds = ref.current?.getBoundingClientRect();
    if (!bounds) return 200;
    return val - (bounds.left + bounds.width / 2);
  });

  const scaleRaw = useTransform(distance, [-110, 0, 110], [1, 1.12, 1]);
  const liftRaw = useTransform(distance, [-110, 0, 110], [0, -4, 0]);
  const scale = useSpring(scaleRaw, { stiffness: 360, damping: 24, mass: 0.4 });
  const y = useSpring(liftRaw, { stiffness: 360, damping: 24, mass: 0.4 });

  return (
    <motion.button
      ref={ref}
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      style={reduce ? undefined : { scale, y }}
      whileTap={reduce ? undefined : { scale: 0.96 }}
      className={`relative flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-xs font-medium tracking-[-0.01em] transition-colors duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
        selected
          ? "bg-sage-800 text-cream-50 shadow-[0_6px_16px_-6px_rgba(20,40,32,0.5)]"
          : "text-ink-soft hover:text-ink"
      }`}
    >
      <span className={`relative z-10 size-2.5 rounded-full ring-1 ${SWATCH[id]}`} aria-hidden="true" />
      <span className="relative z-10 whitespace-nowrap">{name}</span>
    </motion.button>
  );
}

/** Magnetic Art Style Dock inspired by componentry.dev magnetic-dock. */
export function StyleDock({ value, onChange }: StyleDockProps) {
  const mouseX = useMotionValue(Infinity);
  const active = STYLES.find((s) => s.id === value) ?? STYLES[0];

  return (
    <div className="space-y-2.5">
      <div
        role="radiogroup"
        aria-label="Art style"
        onMouseMove={(e) => mouseX.set(e.clientX)}
        onMouseLeave={() => mouseX.set(Infinity)}
        className="flex max-w-full flex-wrap items-center justify-center gap-1 rounded-[1.5rem] bg-cream-100/95 p-1.5 ring-1 ring-ink/[0.08] shadow-[0_10px_28px_-16px_rgba(31,26,22,0.18)]"
      >
        {STYLES.map((s) => (
          <DockItem key={s.id} id={s.id} name={s.name} selected={s.id === value} mouseX={mouseX} onSelect={() => onChange(s.id)} />
        ))}
      </div>
      <div className="flex items-baseline justify-between gap-3 px-2 text-xs text-ink-soft">
        <span>
          <span className="font-serif text-base italic text-ink">{active.name}</span> — {active.line}
        </span>
      </div>
    </div>
  );
}
