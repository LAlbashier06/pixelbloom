"use client";

import { useEffect } from "react";

/** Generates a fine paper-fiber grain texture once and mounts it on a fixed pointer-events-none overlay. */
export function Grain() {
  useEffect(() => {
    const size = 180;
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const img = ctx.createImageData(size, size);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 160 + Math.random() * 95;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = Math.random() < 0.5 ? 28 : 12;
    }
    ctx.putImageData(img, 0, 0);
    document.documentElement.style.setProperty("--grain", `url(${c.toDataURL("image/png")})`);
  }, []);
  return <div className="atelier-grain" aria-hidden="true" />;
}
