"use client";

import { useState } from "react";
import { Check, Download, Share2 } from "lucide-react";
import { generateStoryCardPng } from "@/lib/storyCard";
import type { Bouquet } from "@/lib/types";
import type { Daypart } from "@/lib/daypart";

interface StoryShareBarProps {
  bouquet: Bouquet;
  shareUrl?: string;
  daypart?: Daypart;
  darkSurface?: boolean;
}

type Platform = "facebook" | "messenger" | "instagram" | "tiktok";

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function StoryShareBar({ bouquet, shareUrl, daypart, darkSurface = false }: StoryShareBarProps) {
  const [busy, setBusy] = useState<Platform | "download" | null>(null);
  const [status, setStatus] = useState<string>("");

  const resolvedUrl = shareUrl || (typeof window !== "undefined" ? window.location.href : "");

  const copyUrl = async () => {
    if (!resolvedUrl) return;
    try {
      await navigator.clipboard.writeText(resolvedUrl);
    } catch {
      // Clipboard may be unavailable in insecure context
    }
  };

  const buildPngFile = async () => {
    const blob = await generateStoryCardPng(bouquet, undefined, daypart);
    const file = new File([blob], "pixelbloom-story.png", { type: "image/png" });
    return { blob, file };
  };

  const share = async (platform: Platform) => {
    setBusy(platform);
    setStatus("");
    try {
      const text = bouquet.note.to ? `Digital flowers for ${bouquet.note.to} · Made with PixelBloom` : "Made with PixelBloom";

      if (platform === "instagram" || platform === "tiktok") {
        const { blob, file } = await buildPngFile();
        if (typeof navigator !== "undefined" && navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], title: "PixelBloom Story", text, url: resolvedUrl });
          setStatus(`Opened share sheet for ${platform === "instagram" ? "Instagram" : "TikTok"}.`);
        } else {
          downloadBlob(blob, `pixelbloom-${platform}-story.png`);
          await copyUrl();
          setStatus(`Saved 9:16 Story PNG + copied link for ${platform === "instagram" ? "Instagram" : "TikTok"}.`);
        }
        return;
      }

      if (platform === "facebook") {
        const fbUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(resolvedUrl)}`;
        window.open(fbUrl, "_blank", "noopener,noreferrer,width=640,height=560");
        await copyUrl();
        setStatus("Opened Facebook Share + copied link.");
        return;
      }

      if (platform === "messenger") {
        const isMobile = typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
        await copyUrl();
        if (isMobile) {
          window.location.href = `fb-messenger://share/?link=${encodeURIComponent(resolvedUrl)}`;
          setStatus("Opening Messenger...");
        } else {
          window.open("https://www.messenger.com/", "_blank", "noopener,noreferrer");
          setStatus("Copied gift link! Paste it in Messenger.");
        }
      }
    } catch {
      setStatus("Could not share right now. Try Download PNG.");
    } finally {
      setBusy(null);
    }
  };

  const downloadOnly = async () => {
    setBusy("download");
    setStatus("");
    try {
      const { blob } = await buildPngFile();
      downloadBlob(blob, "pixelbloom-story-9x16.png");
      setStatus("Saved 9:16 Story Card PNG.");
    } catch {
      setStatus("Could not generate PNG.");
    } finally {
      setBusy(null);
    }
  };

  const containerClass = darkSurface
    ? "rounded-2xl bg-leaf-950/70 p-3.5 text-leaf-100 backdrop-blur-md"
    : "rounded-2xl border border-kraft-300/80 bg-kraft-50/90 p-3.5 text-ink";

  const btnBase = darkSurface
    ? "bg-white/10 text-leaf-100 hover:bg-white/20"
    : "bg-kraft-200/80 text-ink hover:bg-kraft-200";

  return (
    <div className={containerClass}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold">
          <Share2 className="size-3.5 text-tissue" />
          <span>Share to Story</span>
        </div>
        <button
          type="button"
          disabled={busy !== null}
          onClick={downloadOnly}
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors disabled:opacity-50 ${btnBase}`}
        >
          <Download className="size-3" />
          {busy === "download" ? "Rendering..." : "9:16 PNG"}
        </button>
      </div>

      <div className="mt-2.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {(
          [
            ["facebook", "Facebook", "bg-[#1877F2] text-white hover:bg-[#1465ce]"],
            ["messenger", "Messenger", "bg-[#0084FF] text-white hover:bg-[#0070d9]"],
            ["instagram", "Instagram", "bg-gradient-to-r from-[#f58529] via-[#dd2a7b] to-[#8134af] text-white hover:opacity-90"],
            ["tiktok", "TikTok", "bg-[#161823] text-white hover:bg-black"],
          ] as const
        ).map(([id, label, cls]) => (
          <button
            key={id}
            type="button"
            disabled={busy !== null}
            onClick={() => share(id)}
            className={`rounded-xl px-3 py-2 text-xs font-semibold transition-all disabled:opacity-50 ${cls}`}
          >
            {busy === id ? "Preparing..." : label}
          </button>
        ))}
      </div>

      {status && (
        <p className={`mt-2 flex items-center gap-1.5 text-[11px] font-medium ${darkSurface ? "text-marigold-light" : "text-leaf-800"}`}>
          <Check className="size-3.5 shrink-0" />
          <span>{status}</span>
        </p>
      )}
    </div>
  );
}
