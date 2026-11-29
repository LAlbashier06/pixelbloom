"use client";

import { useId, useMemo } from "react";
import type { ArtStyle, FlowerSpecies } from "@/lib/types";
import { cleanId, makePainter } from "./painters";

/** A single bloom drawn in the given art style, for pickers and chips. */
export function MiniBloom({ species, style, className, open = 1 }: { species: FlowerSpecies; style: ArtStyle; className?: string; open?: number }) {
  const uid = cleanId(useId());
  const painter = useMemo(() => makePainter(style, uid), [style, uid]);
  const R = 40;
  return (
    <svg viewBox="-48 -48 96 96" className={className} aria-hidden="true">
      <defs>{painter.defs}</defs>
      {painter.head("m", species, R, open)}
    </svg>
  );
}
