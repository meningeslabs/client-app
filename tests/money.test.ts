import { describe, expect, it } from "vitest";
import { computePricing, formatINR, gstSplit, paiseToRupees, rupeesToPaise } from "../packages/db/src/money";

describe("money", () => {
  it("converts rupees to integer paise without float drift", () => {
    expect(rupeesToPaise(15000)).toBe(1_500_000);
    expect(rupeesToPaise("15,000.505")).toBe(1_500_051);
    expect(rupeesToPaise(-10)).toBe(0);
    expect(paiseToRupees(1_500_000)).toBe(15000);
  });

  it("computes tax on the discounted amount and a consistent advance/balance split", () => {
    const pricing = computePricing({
      amountPaise: 1_500_000,
      discountPaise: 100_000,
      taxRatePercent: 18,
      advancePercent: 50,
    });
    expect(pricing.taxablePaise).toBe(1_400_000);
    expect(pricing.taxPaise).toBe(252_000);
    expect(pricing.totalPaise).toBe(1_652_000);
    expect(pricing.advancePaise).toBe(826_000);
    expect(pricing.balancePaise).toBe(826_000);
    expect(pricing.advancePaise + pricing.balancePaise).toBe(pricing.totalPaise);
  });

  it("never discounts below zero or above the project amount", () => {
    expect(computePricing({ amountPaise: 100_000, discountPaise: 500_000 }).taxablePaise).toBe(0);
    expect(computePricing({ amountPaise: 100_000, discountPaise: -5 }).discountPaise).toBe(0);
  });

  it("splits GST into two integer halves", () => {
    expect(gstSplit(252_001)).toEqual({ cgstPaise: 126_000, sgstPaise: 126_001 });
  });

  it("formats INR from paise", () => {
    expect(formatINR(1_500_000)).toContain("15,000");
    expect(formatINR(null)).toBe("—");
  });
});
