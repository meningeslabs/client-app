"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CreditCard, RefreshCw } from "lucide-react";
import { Alert, Button, Spinner } from "@meninges/ui";
import { createRechargePayment } from "@/app/(app)/offers/actions";

interface RazorpayResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayInstance {
  open: () => void;
  on: (event: string, handler: (response: { error?: { description?: string } }) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

let scriptPromise: Promise<boolean> | null = null;

function loadRazorpay(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  const pending = new Promise<boolean>((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  }).then((ok) => {
    // Never cache a failed load: the next click retries instead of dying.
    if (!ok) scriptPromise = null;
    return ok;
  });
  scriptPromise = pending;
  return pending;
}

async function beginCheckout(paymentId: string) {
  const response = await fetch("/api/payments/create", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ paymentId }),
    signal: AbortSignal.timeout(20_000),
  });
  const payload = (await response.json().catch(() => ({}))) as {
    error?: string;
    orderId?: string;
    keyId?: string;
    amount?: number;
    currency?: string;
    description?: string;
    name?: string;
    email?: string;
    alreadyPaid?: boolean;
  };
  if (!response.ok) throw new Error(payload.error ?? "Payment could not be started.");
  return payload;
}

async function verifyCheckout(response: RazorpayResponse) {
  const verify = await fetch("/api/payments/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      razorpay_order_id: response.razorpay_order_id,
      razorpay_payment_id: response.razorpay_payment_id,
      razorpay_signature: response.razorpay_signature,
    }),
  });
  const result = (await verify.json().catch(() => ({}))) as {
    ok?: boolean;
    pending?: boolean;
    error?: string;
  };
  return { httpOk: verify.ok, ...result };
}

function useCheckout() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function pay(paymentId: string) {
    setBusy(true);
    setError(null);
    try {
      const config = await beginCheckout(paymentId);
      if (config.alreadyPaid) {
        setSuccess(true);
        router.refresh();
        return;
      }
      const loaded = await loadRazorpay();
      if (!loaded || !window.Razorpay) {
        throw new Error("Secure checkout could not load. Check your connection and try again.");
      }
      const checkout = new window.Razorpay({
        key: config.keyId,
        amount: config.amount,
        currency: config.currency ?? "INR",
        name: "Meninges Labs",
        description: config.description ?? "Payment",
        order_id: config.orderId,
        prefill: { email: config.email },
        theme: { color: "#B84B19" },
        modal: {
          ondismiss: () => setBusy(false),
        },
        handler: async (response: RazorpayResponse) => {
          const result = await verifyCheckout(response);
          if (result.ok) {
            setSuccess(true);
            router.refresh();
            return;
          }
          setBusy(false);
          setError(
            result.pending
              ? "Payment received. Verification is still processing — refresh in a moment."
              : result.error ?? "We could not verify this payment. If money was debited, contact support.",
          );
        },
      });
      checkout.on("payment.failed", (response) => {
        setBusy(false);
        setError(response.error?.description ?? "The payment did not complete.");
      });
      checkout.open();
    } catch (cause) {
      setBusy(false);
      setError(cause instanceof Error ? cause.message : "Payment could not be started.");
    }
  }

  return { busy, error, success, pay };
}

export function PayButton({
  paymentId,
  label = "Pay now",
  disabledReason,
  variant = "primary",
  className,
}: {
  paymentId: string;
  label?: string;
  disabledReason?: string;
  variant?: "primary" | "outline";
  className?: string;
}) {
  const { busy, error, success, pay } = useCheckout();

  if (success) {
    return (
      <Alert tone="success" title="Payment verified" className={className}>
        Thank you. Your payment has been verified by our server.
      </Alert>
    );
  }

  return (
    <div className={className}>
      <Button
        type="button"
        variant={variant}
        className="w-full"
        disabled={busy || Boolean(disabledReason)}
        onClick={() => pay(paymentId)}
      >
        {busy ? <Spinner label="Opening secure checkout" /> : <CreditCard className="size-4" aria-hidden />}
        {busy ? "Opening checkout…" : label}
      </Button>
      {disabledReason ? (
        <p className="mt-2 text-center text-[11px] leading-relaxed text-muted-foreground">{disabledReason}</p>
      ) : null}
      {error ? (
        <Alert tone="error" className="mt-2.5">
          {error}
        </Alert>
      ) : null}
    </div>
  );
}

export function RechargeButton({ subscriptionId }: { subscriptionId: string }) {
  const { busy, error, success, pay } = useCheckout();
  const [creating, setCreating] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  async function recharge() {
    setCreating(true);
    setLocalError(null);
    const result = await createRechargePayment(subscriptionId);
    setCreating(false);
    if (!result.ok || !result.paymentId) {
      setLocalError(result.error ?? "Could not start the recharge.");
      return;
    }
    await pay(result.paymentId);
  }

  if (success) {
    return <Alert tone="success">Recharge verified. Your subscription has been extended.</Alert>;
  }

  return (
    <div>
      <Button type="button" size="sm" variant="outline" onClick={recharge} disabled={busy || creating}>
        {busy || creating ? <Spinner label="Starting recharge" /> : <RefreshCw className="size-3.5" aria-hidden />}
        {busy || creating ? "Starting…" : "Recharge"}
      </Button>
      {localError || error ? (
        <p className="mt-1.5 text-[11px] text-error">{localError ?? error}</p>
      ) : null}
    </div>
  );
}
