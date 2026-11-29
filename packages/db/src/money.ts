/**
 * All money is stored and calculated in integer paise. No floating-point money.
 */

export const INR = "INR" as const;

export function formatINR(paise: number | null | undefined, options?: { compact?: boolean }) {
  if (paise === null || paise === undefined) return "—";
  const rupees = paise / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: rupees % 1 === 0 ? 0 : 2,
    notation: options?.compact ? "compact" : "standard",
  }).format(rupees);
}

export function rupeesToPaise(rupees: number | string) {
  const value = typeof rupees === "string" ? Number(rupees.replaceAll(",", "").trim()) : rupees;
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.round(value * 100);
}

export function paiseToRupees(paise: number) {
  return Math.round(paise) / 100;
}

export interface PricingInput {
  amountPaise: number;
  discountPaise?: number;
  taxRatePercent?: number;
  advancePercent?: number;
}

export interface PricingTotals {
  projectAmountPaise: number;
  discountPaise: number;
  taxablePaise: number;
  taxRatePercent: number;
  taxPaise: number;
  totalPaise: number;
  advancePercent: number;
  advancePaise: number;
  balancePaise: number;
}

/**
 * Tax is applied to the discounted project amount. Advance/balance are derived
 * from the tax-inclusive total so the two never drift apart.
 */
export function computePricing({
  amountPaise,
  discountPaise = 0,
  taxRatePercent = 0,
  advancePercent = 50,
}: PricingInput): PricingTotals {
  const amount = Math.max(0, Math.round(amountPaise));
  const discount = Math.min(Math.max(0, Math.round(discountPaise)), amount);
  const taxable = amount - discount;
  const tax = Math.round((taxable * Math.max(0, taxRatePercent)) / 100);
  const total = taxable + tax;
  const advance = Math.round((total * Math.min(100, Math.max(0, advancePercent))) / 100);
  return {
    projectAmountPaise: amount,
    discountPaise: discount,
    taxablePaise: taxable,
    taxRatePercent,
    taxPaise: tax,
    totalPaise: total,
    advancePercent,
    advancePaise: advance,
    balancePaise: total - advance,
  };
}

export function gstSplit(taxPaise: number) {
  const cgst = Math.floor(taxPaise / 2);
  return { cgstPaise: cgst, sgstPaise: taxPaise - cgst };
}

export function daysUntil(dateIso: string | null | undefined, now = new Date()) {
  if (!dateIso) return null;
  const target = new Date(dateIso);
  if (Number.isNaN(target.getTime())) return null;
  return Math.ceil((target.getTime() - now.getTime()) / 86_400_000);
}
