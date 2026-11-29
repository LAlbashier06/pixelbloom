import { SIZES, styleName } from "./catalog";
import type { ArtStyle, Bouquet } from "./types";
import type { Daypart } from "./daypart";

const STYLE_BG: Record<ArtStyle, [string, string, boolean]> = {
  pixel: ["#1b1640", "#58388a", true],
  minimalist: ["#f4eee2", "#e6dcc8", false],
  aesthetic: ["#ffe2ec", "#dcd3ff", false],
  creative: ["#f2b233", "#e3528a", false],
  unique: ["#36427c", "#232c58", true],
  innovative: ["#16385a", "#050b14", true],
};

const DAYPART_BG: Record<Daypart, [string, string, boolean]> = {
  morning: ["#efe3c8", "#c8e3ec", false],
  golden: ["#e7b37f", "#c97458", false],
  night: ["#1c2436", "#0b1224", true],
};

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
      if (lines.length === maxLines - 1) break;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, maxLines);
}

function loadSvgImage(svg: SVGSVGElement): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.setAttribute("width", "800");
    clone.setAttribute("height", "960");
    const serialized = new XMLSerializer().serializeToString(clone);
    const blob = new Blob([serialized], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

/**
 * Generates a crisp 1080x1920 (9:16 vertical) Story Card PNG Blob with the current
 * arrangement, style/title, optional note excerpt, and a subtle "Made with PixelBloom" watermark.
 */
export async function generateStoryCardPng(
  bouquet: Bouquet,
  svgElement?: SVGSVGElement | null,
  daypart?: Daypart,
): Promise<Blob> {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");

  const [c1, c2, dark] =
    bouquet.presentation === "vase" && daypart ? DAYPART_BG[daypart] : STYLE_BG[bouquet.style];

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, c1);
  grad.addColorStop(1, c2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Soft framing border
  ctx.strokeStyle = dark ? "rgba(255,255,255,0.16)" : "rgba(43,30,20,0.12)";
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 48, W - 96, H - 96);

  // Header badge
  const fg = dark ? "#f3f7f4" : "#2b1e14";
  const muted = dark ? "rgba(243,247,244,0.72)" : "rgba(43,30,20,0.68)";
  const title =
    bouquet.presentation === "vase"
      ? `Living Windowsill · ${styleName(bouquet.style)}`
      : `${SIZES[bouquet.size].label} Bouquet · ${styleName(bouquet.style)}`;

  ctx.textAlign = "center";
  ctx.fillStyle = fg;
  ctx.font = "700 44px system-ui, -apple-system, sans-serif";
  ctx.fillText(title, W / 2, 185);

  if (bouquet.note.to.trim()) {
    ctx.fillStyle = muted;
    ctx.font = "500 34px system-ui, -apple-system, sans-serif";
    ctx.fillText(`For ${bouquet.note.to.trim()}`, W / 2, 245);
  }

  // Center arrangement SVG
  const targetSvg = svgElement ?? (document.querySelector('svg[viewBox="0 0 400 480"]') as SVGSVGElement | null);
  if (targetSvg) {
    try {
      const img = await loadSvgImage(targetSvg);
      const drawW = 860;
      const drawH = 1032;
      ctx.drawImage(img, (W - drawW) / 2, 290, drawW, drawH);
    } catch {
      // Fallback: continue without SVG image
    }
  }

  // Note card excerpt
  const msg = bouquet.note.message.trim();
  if (msg) {
    const cardX = 110;
    const cardY = 1380;
    const cardW = W - 220;
    const cardH = 270;
    ctx.fillStyle = "rgba(246, 236, 219, 0.94)";
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 32);
    ctx.fill();

    ctx.fillStyle = "#2b1e14";
    ctx.font = "italic 36px Georgia, serif";
    const lines = wrapLines(ctx, `"${msg}"`, cardW - 96, 3);
    lines.forEach((ln, i) => {
      ctx.fillText(ln, W / 2, cardY + 95 + i * 52);
    });

    if (bouquet.note.from.trim()) {
      ctx.fillStyle = "#5e4733";
      ctx.font = "600 28px system-ui, -apple-system, sans-serif";
      ctx.fillText(`— ${bouquet.note.from.trim()}`, W / 2, cardY + cardH - 36);
    }
  }

  // Subtle bottom watermark: "Made with PixelBloom"
  const wmY = H - 110;
  ctx.fillStyle = dark ? "rgba(255,255,255,0.68)" : "rgba(43,30,20,0.62)";
  ctx.font = "600 28px system-ui, -apple-system, sans-serif";
  ctx.fillText("Made with PixelBloom", W / 2 + 16, wmY);

  // Tiny 5x5 pixel bloom mark beside watermark
  const markX = W / 2 - 176;
  const markY = wmY - 24;
  const px = 5;
  ctx.fillStyle = "#d6336c";
  ctx.fillRect(markX + px, markY, px, px);
  ctx.fillRect(markX + px * 3, markY, px, px);
  ctx.fillRect(markX, markY + px, px * 5, px);
  ctx.fillRect(markX + px, markY + px * 2, px * 3, px);
  ctx.fillStyle = "#f0b43c";
  ctx.fillRect(markX + px * 2, markY + px, px, px);
  ctx.fillStyle = "#5d9a55";
  ctx.fillRect(markX + px * 2, markY + px * 3, px, px * 2);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("PNG export failed"))), "image/png");
  });
}
