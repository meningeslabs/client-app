import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { Offer } from "../packages/db/src/types";
import {
  buildContractSnapshot,
  canonicalContractJson,
  contractNumberFor,
  resolveContractConfig,
} from "../packages/db/src/contract";

const offer: Offer = {
  id: "offer-1",
  client_id: "client-1",
  invited_email: null,
  title: "Website & booking system",
  reference: "ML-2026-ABC123",
  description: "A new website with an appointment flow.",
  scope: "Design, build and launch the website.",
  deliverables: ["Website", "Booking flow"],
  features: ["CMS", "Analytics"],
  exclusions: ["Paid advertising"],
  timeline: "4–6 weeks after kick-off",
  project_type: "website",
  amount_paise: 1_500_000,
  discount_paise: 0,
  tax_rate_percent: 18,
  tax_paise: 270_000,
  total_paise: 1_770_000,
  advance_percent: 50,
  advance_paise: 885_000,
  balance_paise: 885_000,
  monthly_fee_paise: 200_000,
  revision_rounds: 2,
  additional_revision_fee_paise: 75_000,
  contract_config: {
    revisionRounds: 2,
    additionalRevisionFeePaise: 75_000,
    specialTerms: "Client will provide brand assets.",
    deliverables: ["Website", "Booking flow"],
  },
  status: "accepted",
  expiry_date: "2027-01-31",
  sent_at: "2026-11-29T00:00:00.000Z",
  viewed_at: "2026-11-29T00:10:00.000Z",
  accepted_at: "2026-11-29T00:20:00.000Z",
  created_at: "2026-11-29T00:00:00.000Z",
  updated_at: "2026-11-29T00:20:00.000Z",
};

const provider = {
  legalName: "Meninges Labs Private Limited",
  address: "Bengaluru, Karnataka",
  gstin: "29XXXXXXXXXXXZ5",
  jurisdiction: "Bengaluru",
  supportEmail: "support@example.com",
  supportPhone: "",
};

describe("contract snapshot", () => {
  it("builds a deterministic, hashable snapshot", () => {
    const date = new Date("2026-11-29T10:00:00.000Z");
    const first = buildContractSnapshot({
      offer,
      client: { businessName: "Acme", authorizedName: "Asha Rao", email: "asha@example.com" },
      provider,
      contractNumber: contractNumberFor(offer.reference, 1),
      version: 1,
      effectiveDate: date,
    });
    const second = buildContractSnapshot({
      offer,
      client: { businessName: "Acme", authorizedName: "Asha Rao", email: "asha@example.com" },
      provider,
      contractNumber: contractNumberFor(offer.reference, 1),
      version: 1,
      effectiveDate: date,
    });
    const hashA = createHash("sha256").update(canonicalContractJson(first)).digest("hex");
    const hashB = createHash("sha256").update(canonicalContractJson(second)).digest("hex");
    expect(hashA).toBe(hashB);
    expect(first.contractNumber).toBe("ML-AGR-ML2026ABC123-v1");
    expect(first.pricing.advancePaise + first.pricing.balancePaise).toBe(first.pricing.totalPaise);
    expect(first.revisions.includedRounds).toBe(2);
    expect(first.revisions.additionalRoundFeePaise).toBe(75_000);
    expect(first.clauses.some((clause) => clause.title === "Special terms")).toBe(true);
  });

  it("changes the hash when any material term changes", () => {
    const base = buildContractSnapshot({
      offer,
      client: { businessName: "Acme", authorizedName: "Asha Rao", email: "asha@example.com" },
      provider,
      contractNumber: "ML-AGR-1-v1",
      version: 1,
      effectiveDate: new Date("2026-11-29T10:00:00.000Z"),
    });
    const changed = buildContractSnapshot({
      offer: { ...offer, amount_paise: offer.amount_paise + 1 },
      client: { businessName: "Acme", authorizedName: "Asha Rao", email: "asha@example.com" },
      provider,
      contractNumber: "ML-AGR-1-v1",
      version: 1,
      effectiveDate: new Date("2026-11-29T10:00:00.000Z"),
    });
    expect(canonicalContractJson(base)).not.toBe(canonicalContractJson(changed));
  });

  it("falls back to reviewable defaults without inventing provider details", () => {
    const config = resolveContractConfig({});
    expect(config.revisionRounds).toBe(2);
    expect(config.additionalRevisionFeePaise).toBe(75_000);
    expect(config.governingLaw).toContain("India");
  });
});
