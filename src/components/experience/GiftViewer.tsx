"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Volume2, VolumeX } from "lucide-react";
import { isMuted, setMuted } from "@/lib/audio";
import type { Bouquet } from "@/lib/types";
import { Wordmark } from "@/components/ui/Wordmark";
import { UnwrapExperience } from "./UnwrapExperience";
import { WindowsillExperience } from "./WindowsillExperience";

interface GiftViewerProps {
  bouquet: Bouquet;
  shareUrl?: string;
  onClosePreview?: () => void;
}

export function GiftViewer({ bouquet, shareUrl, onClosePreview }: GiftViewerProps) {
  const [muted, setMutedState] = useState(() => isMuted());

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    setMutedState(next);
  };

  return (
    <div className="min-h-[100dvh] bg-cream-50 text-ink">
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-ink/[0.08] bg-cream-50/88 px-4 backdrop-blur-2xl sm:px-6">
        <div className="flex items-center gap-3">
          {onClosePreview ? (
            <button
              type="button"
              onClick={onClosePreview}
              className="inline-flex items-center gap-1.5 rounded-full bg-sage-800 px-4 py-2 text-xs font-semibold text-cream-50 transition-colors hover:bg-sage-900"
            >
              <ArrowLeft className="size-3.5" />
              Back to studio
            </button>
          ) : (
            <Wordmark className="text-ink" />
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? "Unmute chimes" : "Mute chimes"}
            className="grid size-9 place-items-center rounded-full bg-cream-100 text-ink-soft ring-1 ring-ink/10 transition-colors hover:bg-cream-200 hover:text-ink"
          >
            {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
          </button>

          {!onClosePreview && (
            <Link
              href="/"
              className="rounded-full bg-sage-800 px-4 py-2 text-xs font-semibold text-cream-50 transition-colors hover:bg-sage-900"
            >
              Send one back
            </Link>
          )}
        </div>
      </header>

      {bouquet.presentation === "vase" ? (
        <WindowsillExperience bouquet={bouquet} shareUrl={shareUrl} isPreview={Boolean(onClosePreview)} />
      ) : (
        <UnwrapExperience bouquet={bouquet} shareUrl={shareUrl} isPreview={Boolean(onClosePreview)} />
      )}
    </div>
  );
}
