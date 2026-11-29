"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Check, Copy, CreditCard, ExternalLink, Lock, Smartphone } from "lucide-react";
import { getFiller, getFlower, getVase, getWrap, SIZES, styleName } from "@/lib/catalog";
import { bouquetTotal, formatPHP, stemCounts } from "@/lib/pricing";
import { METHOD_LABEL, simulatePayment, validate, type PaymentDetails } from "@/lib/payments";
import { giftPath, localStore, newId } from "@/lib/storage";
import { arpeggio } from "@/lib/audio";
import type { Bouquet, PaymentMethod, SavedBouquet } from "@/lib/types";
import { Sheet } from "@/components/ui/Sheet";
import { StoryShareBar } from "@/components/share/StoryShareBar";

interface CheckoutSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bouquet: Bouquet;
}

export function CheckoutSheet({ open, onOpenChange, bouquet }: CheckoutSheetProps) {
  const [method, setMethod] = useState<PaymentMethod>("gcash");
  const [mobile, setMobile] = useState("09171234567");
  const [name, setName] = useState("");
  const [number, setNumber] = useState("4242 4242 4242 4242");
  const [expiry, setExpiry] = useState("12/28");
  const [cvc, setCvc] = useState("123");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<SavedBouquet | null>(null);
  const [copied, setCopied] = useState(false);

  const total = bouquetTotal(bouquet);
  const items = stemCounts(bouquet.stems);
  const containerName = bouquet.presentation === "vase" ? getVase(bouquet.vaseId).name : getWrap(bouquet.wrapId).name;

  const details = (): PaymentDetails =>
    method === "card" ? { method: "card", name, number, expiry, cvc } : { method, mobile };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const d = details();
    const v = validate(d);
    setErrors(v);
    if (Object.keys(v).length) return;
    setBusy(true);
    const res = await simulatePayment(total, d);
    setBusy(false);
    if (!res.ok) {
      setErrors({ form: res.error });
      return;
    }
    const record: SavedBouquet = {
      ...bouquet,
      id: newId(),
      createdAt: new Date().toISOString(),
      total,
      paidWith: method,
      reference: res.reference,
    };
    await localStore.save(record);
    arpeggio(0, 5);
    setSaved(record);
  };

  const shareUrl = saved && typeof window !== "undefined" ? `${window.location.origin}${giftPath(saved)}` : saved ? giftPath(saved) : "";

  const copyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setSaved(null);
      setErrors({});
      setCopied(false);
    }
    onOpenChange(next);
  };

  return (
    <Sheet
      open={open}
      onOpenChange={handleOpenChange}
      title={saved ? "Ready to send" : "Wrap & checkout"}
      description={
        saved
          ? "Your shareable gift link is live. Send it in Messenger, TikTok, or any chat."
          : "Simulated PH/SEA checkout (PayMongo-ready). No real charge is made."
      }
    >
      {saved ? (
        <div className="space-y-5">
          <div className="rounded-2xl border border-leaf-800/30 bg-kraft-50 p-4 text-sm">
            <div className="flex items-center justify-between text-xs text-ink-soft">
              <span>Reference {saved.reference}</span>
              <span>Paid via {METHOD_LABEL[saved.paidWith]} (Demo)</span>
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="font-display text-base font-semibold text-ink">
                {SIZES[saved.size].label} {saved.presentation === "vase" ? "Digital Vase" : "Bouquet"} · {styleName(saved.style)}
              </span>
              <span className="tabular font-display text-lg font-bold text-tissue-dark">{formatPHP(saved.total)}</span>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold uppercase tracking-[0.06em] text-ink-soft">Shareable gift link</label>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="flex-1 truncate rounded-xl border border-kraft-300 bg-kraft-50 px-3 py-2.5 font-mono text-xs text-ink"
              />
              <button
                type="button"
                onClick={copyLink}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-leaf-900 px-4 py-2.5 text-xs font-semibold text-leaf-100 transition-colors hover:bg-leaf-800"
              >
                {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
                {copied ? "Copied" : "Copy link"}
              </button>
            </div>
          </div>

          <StoryShareBar bouquet={saved} shareUrl={shareUrl} />

          <div className="flex flex-col gap-2 sm:flex-row">
            <Link
              href={giftPath(saved)}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-tissue px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-tissue-dark"
            >
              <span>Open {saved.presentation === "vase" ? "Living Windowsill" : "Unwrap"}</span>
              <ExternalLink className="size-4" />
            </Link>
            <button
              type="button"
              onClick={() => handleOpenChange(false)}
              className="rounded-full border border-kraft-300 px-5 py-3 text-sm font-semibold text-ink transition-colors hover:bg-kraft-200/70"
            >
              Back to studio
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          {/* Receipt summary */}
          <div className="rounded-2xl border border-kraft-300/80 bg-kraft-50/90 p-4 text-sm">
            <ul className="space-y-1.5">
              {items.map(({ id, count }) => {
                const f = getFlower(id, bouquet.customFlowers);
                if (!f) return null;
                return (
                  <li key={id} className="flex items-center justify-between text-ink">
                    <span>
                      {count} × {f.name}
                    </span>
                    <span className="tabular font-medium">{formatPHP(f.price * count)}</span>
                  </li>
                );
              })}
              <li className="flex items-center justify-between text-xs text-ink-soft">
                <span>
                  {bouquet.fillers.length
                    ? `Fillers (${bouquet.fillers.map((id) => getFiller(id)?.name).filter(Boolean).join(", ")})`
                    : "No fillers"}
                </span>
                <span className="font-semibold text-leaf-800">₱0</span>
              </li>
              <li className="flex items-center justify-between text-xs text-ink-soft">
                <span>{containerName}</span>
                <span className="font-semibold text-leaf-800">₱0</span>
              </li>
            </ul>
            <div className="mt-3 flex items-baseline justify-between border-t border-kraft-300/70 pt-3">
              <span className="font-display font-semibold text-ink">Total</span>
              <span className="tabular font-display text-xl font-bold text-tissue-dark">{formatPHP(total)}</span>
            </div>
          </div>

          {/* Payment method tabs */}
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-kraft-200/80 p-1">
              {(["gcash", "maya", "card"] as PaymentMethod[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setMethod(m);
                    setErrors({});
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition-all ${
                    method === m ? "bg-leaf-900 text-leaf-100 shadow-sm" : "text-ink-soft hover:text-ink"
                  }`}
                >
                  {m === "card" ? <CreditCard className="size-3.5" /> : <Smartphone className="size-3.5" />}
                  {METHOD_LABEL[m]}
                </button>
              ))}
            </div>

            {method !== "card" ? (
              <label className="block space-y-1">
                <span className="text-xs font-medium text-ink-soft">{METHOD_LABEL[method]} mobile number</span>
                <input
                  type="tel"
                  inputMode="numeric"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="0917 123 4567"
                  className="w-full rounded-xl border border-kraft-300 bg-kraft-50 px-3.5 py-2.5 text-sm text-ink"
                />
                {errors.mobile && <p className="text-xs font-medium text-tissue-dark">{errors.mobile}</p>}
              </label>
            ) : (
              <div className="space-y-2.5">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-ink-soft">Name on card</span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Juan Dela Cruz"
                    className="w-full rounded-xl border border-kraft-300 bg-kraft-50 px-3.5 py-2 text-sm text-ink"
                  />
                  {errors.name && <p className="text-xs font-medium text-tissue-dark">{errors.name}</p>}
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-ink-soft">Card number</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={number}
                    onChange={(e) => setNumber(e.target.value)}
                    placeholder="4242 4242 4242 4242"
                    className="w-full rounded-xl border border-kraft-300 bg-kraft-50 px-3.5 py-2 text-sm text-ink"
                  />
                  {errors.number && <p className="text-xs font-medium text-tissue-dark">{errors.number}</p>}
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-ink-soft">Expiry</span>
                    <input
                      type="text"
                      value={expiry}
                      onChange={(e) => setExpiry(e.target.value)}
                      placeholder="12/28"
                      className="w-full rounded-xl border border-kraft-300 bg-kraft-50 px-3.5 py-2 text-sm text-ink"
                    />
                    {errors.expiry && <p className="text-xs font-medium text-tissue-dark">{errors.expiry}</p>}
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-ink-soft">CVC</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={cvc}
                      onChange={(e) => setCvc(e.target.value)}
                      placeholder="123"
                      className="w-full rounded-xl border border-kraft-300 bg-kraft-50 px-3.5 py-2 text-sm text-ink"
                    />
                    {errors.cvc && <p className="text-xs font-medium text-tissue-dark">{errors.cvc}</p>}
                  </label>
                </div>
              </div>
            )}

            {errors.form && <p className="text-xs font-medium text-tissue-dark">{errors.form}</p>}
          </div>

          <button
            type="submit"
            disabled={busy}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-tissue px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-tissue-dark disabled:opacity-60"
          >
            <Lock className="size-4" />
            {busy ? `Confirming ${METHOD_LABEL[method]}...` : `Pay ${formatPHP(total)} with ${METHOD_LABEL[method]}`}
          </button>
        </form>
      )}
    </Sheet>
  );
}
