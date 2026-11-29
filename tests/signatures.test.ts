import { createHmac } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import {
  verifyCheckoutSignature,
  verifyWebhookSignature,
} from "../packages/db/src/signatures";

const originalKey = process.env.RAZORPAY_KEY_SECRET;
const originalWebhook = process.env.RAZORPAY_WEBHOOK_SECRET;

afterEach(() => {
  if (originalKey === undefined) delete process.env.RAZORPAY_KEY_SECRET;
  else process.env.RAZORPAY_KEY_SECRET = originalKey;
  if (originalWebhook === undefined) delete process.env.RAZORPAY_WEBHOOK_SECRET;
  else process.env.RAZORPAY_WEBHOOK_SECRET = originalWebhook;
});

describe("Razorpay signature verification", () => {
  it("accepts a valid checkout signature and rejects tampering", () => {
    process.env.RAZORPAY_KEY_SECRET = "test_secret";
    const orderId = "order_123";
    const paymentId = "pay_456";
    const signature = createHmac("sha256", "test_secret")
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    expect(verifyCheckoutSignature({ orderId, paymentId, signature })).toBe(true);
    expect(verifyCheckoutSignature({ orderId, paymentId, signature: `${signature.slice(0, -1)}0` })).toBe(false);
    expect(verifyCheckoutSignature({ orderId: "order_other", paymentId, signature })).toBe(false);
  });

  it("rejects everything when no secret is configured", () => {
    delete process.env.RAZORPAY_KEY_SECRET;
    expect(verifyCheckoutSignature({ orderId: "a", paymentId: "b", signature: "c" })).toBe(false);
  });

  it("verifies the raw webhook body and rejects a modified body", () => {
    process.env.RAZORPAY_WEBHOOK_SECRET = "hook_secret";
    const body = JSON.stringify({ event: "payment.captured", id: "evt_1" });
    const signature = createHmac("sha256", "hook_secret").update(body).digest("hex");

    expect(verifyWebhookSignature(body, signature)).toBe(true);
    expect(verifyWebhookSignature(body.replace("evt_1", "evt_2"), signature)).toBe(false);
    expect(verifyWebhookSignature(body, null)).toBe(false);
  });
});
