"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { decodeGift, localStore } from "@/lib/storage";
import type { SavedBouquet } from "@/lib/types";
import { GiftViewer } from "@/components/experience/GiftViewer";
import { Wordmark } from "@/components/ui/Wordmark";

export default function BouquetPage() {
  const params = useParams<{ id: string }>();
  const [gift, setGift] = useState<SavedBouquet | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      const fromHash = decodeGift(window.location.hash);
      if (fromHash) {
        if (active) {
          setGift(fromHash);
          setChecked(true);
        }
        return;
      }
      const id = typeof params?.id === "string" ? params.id : "";
      const stored = id ? await localStore.get(id) : null;
      if (active) {
        setGift(stored);
        setChecked(true);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [params?.id]);

  if (!checked) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-leaf-950 text-sm text-leaf-200">
        Opening your flowers...
      </div>
    );
  }

  if (!gift) {
    return (
      <div className="flex min-h-svh flex-col items-center justify-center gap-5 bg-leaf-900 px-4 text-center text-leaf-100">
        <Wordmark />
        <div className="max-w-sm space-y-2">
          <h1 className="font-display text-2xl font-bold">This bouquet link is missing its stems</h1>
          <p className="text-sm text-leaf-200/80">
            The link may have been cut short when copied. Ask the sender for the full URL, or wrap a fresh one now.
          </p>
        </div>
        <Link
          href="/"
          className="rounded-full bg-tissue px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-tissue-dark"
        >
          Build a bouquet
        </Link>
      </div>
    );
  }

  return <GiftViewer bouquet={gift} />;
}
