"use client";

import * as D from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";

interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  wide?: boolean;
}

/** Bottom sheet on phones, centered dialog from `sm` up. Focus-trapped and Escape-closable via Radix. */
export function Sheet({ open, onOpenChange, title, description, children, wide = false }: SheetProps) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="pb-overlay fixed inset-0 z-50 bg-leaf-950/75 backdrop-blur-[3px]" />
        <D.Content
          aria-describedby={description ? undefined : undefined}
          className={`pb-sheet kraft fixed inset-x-0 bottom-0 z-50 max-h-[94svh] overflow-y-auto rounded-t-[22px] shadow-[0_-20px_60px_-20px_rgba(0,0,0,0.6)] sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:max-h-[90svh] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[18px] ${
            wide ? "sm:w-[min(94vw,980px)]" : "sm:w-[min(94vw,540px)]"
          }`}
        >
          <div className="sticky top-0 z-10 flex items-start justify-between gap-4 bg-kraft-100/95 px-5 pb-3 pt-4 backdrop-blur-sm sm:px-6">
            <div>
              <D.Title className="font-display text-xl font-semibold tracking-[-0.02em] text-ink">{title}</D.Title>
              {description ? <D.Description className="mt-0.5 text-sm text-ink-soft">{description}</D.Description> : <D.Description className="sr-only">{title}</D.Description>}
            </div>
            <D.Close className="grid size-9 shrink-0 place-items-center rounded-full text-ink-soft transition-colors hover:bg-kraft-200 hover:text-ink" aria-label="Close">
              <X className="size-5" />
            </D.Close>
          </div>
          <div className="px-5 pb-6 sm:px-6">{children}</div>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
