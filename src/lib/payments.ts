import type { PaymentMethod } from "./types";

export type PaymentDetails =
  | { method: "gcash" | "maya"; mobile: string }
  | { method: "card"; name: string; number: string; expiry: string; cvc: string };

export type PaymentResult = { ok: true; reference: string } | { ok: false; error: string };

export const METHOD_LABEL: Record<PaymentMethod, string> = { gcash: "GCash", maya: "Maya", card: "Card" };

const digits = (s: string) => s.replace(/\D/g, "");

export function luhn(num: string): boolean {
  const d = digits(num);
  if (d.length < 13 || d.length > 19) return false;
  let sum = 0;
  for (let i = 0; i < d.length; i++) {
    let n = Number(d[d.length - 1 - i]);
    if (i % 2) n = n * 2 > 9 ? n * 2 - 9 : n * 2;
    sum += n;
  }
  return sum % 10 === 0;
}

/** Returns a map of field -> error message. Empty map means valid. */
export function validate(p: PaymentDetails, now = new Date()): Record<string, string> {
  const e: Record<string, string> = {};
  if (p.method !== "card") {
    if (!/^09\d{9}$/.test(digits(p.mobile))) e.mobile = "Enter an 11-digit mobile number starting with 09.";
    return e;
  }
  if (p.name.trim().length < 2) e.name = "Enter the name on the card.";
  if (!luhn(p.number)) e.number = "That card number doesn't check out. Try 4242 4242 4242 4242.";
  const [mm, yy] = p.expiry.split("/").map((x) => Number(x));
  const expEnd = new Date(2000 + (yy || 0), mm || 0, 1);
  if (!mm || mm > 12 || !yy || expEnd <= now) e.expiry = "Use a future date as MM/YY.";
  if (!/^\d{3,4}$/.test(p.cvc)) e.cvc = "3 or 4 digits.";
  return e;
}

/**
 * Simulated charge. Swap for a server action that creates a PayMongo Payment Intent
 * (or Checkout Session) and confirms it with the chosen method.
 */
export async function simulatePayment(amount: number, p: PaymentDetails): Promise<PaymentResult> {
  await new Promise((r) => setTimeout(r, 1500));
  if (amount <= 0) return { ok: false, error: "Add at least one stem before paying." };
  if (Object.keys(validate(p)).length) return { ok: false, error: "Check the highlighted fields." };
  const ref = Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => b.toString(16).padStart(2, "0")).join("");
  return { ok: true, reference: `PB-${ref.toUpperCase()}` };
}
