"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  FileSignature,
  Lock,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  Spinner,
  buttonStyles,
} from "@meninges/ui";
import type { ContractSnapshot } from "@meninges/db";
import { formatINR } from "@meninges/db";
import { acceptOffer, markContractViewed, markOfferViewed, signContract } from "@/app/(app)/offers/actions";
import { SignaturePhoto } from "@/components/signature-photo";
import { PayButton } from "@/components/payment-actions";
import { formatDateTime } from "@/lib/format";

export interface JourneyContract {
  id: string;
  status: string;
  version: number;
  contentHash: string;
  snapshot: ContractSnapshot;
  executedAt: string | null;
}

export function ContractJourney({
  offer,
  contract,
  payment,
  paymentsConfigured,
  providerSignatoryName,
  defaultSignerName,
}: {
  offer: { id: string; status: string; title: string; reference: string; advancePaise: number };
  contract: JourneyContract | null;
  payment: { id: string; status: string } | null;
  paymentsConfigured: boolean;
  providerSignatoryName: string;
  defaultSignerName: string;
}) {
  const router = useRouter();
  const [accepting, startAccept] = useTransition();
  const [acceptError, setAcceptError] = useState<string | null>(null);
  const [readerOpen, setReaderOpen] = useState(false);

  useEffect(() => {
    if (offer.status === "sent") void markOfferViewed(offer.id);
  }, [offer.id, offer.status]);

  function accept() {
    setAcceptError(null);
    startAccept(async () => {
      const result = await acceptOffer(offer.id);
      if (!result.ok) setAcceptError(result.error ?? "Could not accept the offer.");
      router.refresh();
    });
  }

  const executed = contract?.status === "executed";
  const canSign = ["published", "viewed", "awaiting_signature", "partially_signed"].includes(
    contract?.status ?? "",
  );

  return (
    <div className="space-y-4">
      <Card className="overflow-hidden">
        <div className="flex items-center gap-2.5 border-b border-border bg-surface-muted px-5 py-3">
          <FileSignature className="size-4 text-primary" aria-hidden />
          <h2 className="font-sans text-[13px] font-semibold">Project agreement</h2>
          {contract ? (
            <Badge tone={executed ? "success" : "warning"} className="ml-auto">
              {contract.status.replaceAll("_", " ")}
            </Badge>
          ) : null}
        </div>
        <CardBody>
          {offer.status !== "accepted" ? (
            <>
              <p className="text-[13px] leading-relaxed text-muted-foreground">
                Accept this offer to unlock the project agreement and advance payment. Accepting
                records your decision with a server-side timestamp.
              </p>
              <Button className="mt-4 w-full sm:w-auto" onClick={accept} disabled={accepting || !["sent", "viewed"].includes(offer.status)}>
                {accepting ? <Spinner label="Accepting offer" /> : <Check className="size-4" aria-hidden />}
                {accepting ? "Accepting…" : "Accept offer"}
              </Button>
              {acceptError ? <Alert tone="error" className="mt-3">{acceptError}</Alert> : null}
            </>
          ) : !contract ? (
            <Alert tone="info" title="Agreement being prepared">
              Your offer is accepted. Meninges Labs is preparing the project agreement. Payment opens
              after the agreement is published and signed.
            </Alert>
          ) : executed ? (
            <div>
              <div className="flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-success-soft text-success">
                  <CheckCircle2 className="size-[18px]" aria-hidden />
                </span>
                <div>
                  <p className="text-[13.5px] font-semibold text-foreground">Agreement signed successfully.</p>
                  <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
                    Your agreement is complete. You can now proceed with your advance payment.
                    Executed {formatDateTime(contract.executedAt)}.
                  </p>
                </div>
              </div>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setReaderOpen(true)}
                  className={buttonStyles({ variant: "outline", size: "sm" })}
                >
                  View executed agreement
                </button>
                <Link
                  href={`/api/contracts/${contract.id}/pdf`}
                  className={buttonStyles({ variant: "ghost", size: "sm" })}
                  prefetch={false}
                >
                  <Download className="size-3.5" aria-hidden />
                  Download PDF
                </Link>
              </div>

              {payment ? (
                <div className="mt-5 rounded-[13px] border border-border bg-surface-muted p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                        Advance payment
                      </p>
                      <p className="mt-1 font-display text-[24px]">{formatINR(offer.advancePaise)}</p>
                    </div>
                    <Badge tone={payment.status === "successful" ? "success" : "warning"}>
                      {payment.status === "successful" ? "Paid" : "Due now"}
                    </Badge>
                  </div>
                  {payment.status === "successful" ? (
                    <Alert tone="success" className="mt-3">Advance payment verified. Your project is now in progress.</Alert>
                  ) : paymentsConfigured ? (
                    <PayButton paymentId={payment.id} label="Pay advance" className="mt-3" />
                  ) : (
                    <Alert tone="warning" className="mt-3" title="Payments not configured">
                      Advance payment will open once Razorpay credentials are configured.
                    </Alert>
                  )}
                  <p className="mt-2.5 flex items-start gap-1.5 text-[10.5px] leading-relaxed text-muted-foreground">
                    <Lock className="mt-0.5 size-3 shrink-0" aria-hidden />
                    Payments are verified server-side. Your project starts only after the verified
                    advance payment.
                  </p>
                </div>
              ) : null}
            </div>
          ) : (
            <div>
              <p className="text-[13px] leading-relaxed text-muted-foreground">
                Before proceeding, please review and electronically sign the agreement governing
                this project. The advance payment unlocks only after signing.
              </p>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                <span>Version {contract.version}</span>
                <span className="font-mono">Hash {contract.contentHash.slice(0, 12)}…</span>
                <span>{contract.snapshot.clauses.length} clauses</span>
              </div>
              <Button className="mt-4 w-full sm:w-auto" onClick={() => setReaderOpen(true)}>
                <FileSignature className="size-4" aria-hidden />
                Review and sign agreement
              </Button>
              <p className="mt-3 flex items-center gap-1.5 text-[11px] text-warning">
                <Lock className="size-3" aria-hidden />
                Review and sign the agreement to continue.
              </p>
            </div>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardBody className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-secondary text-secondary-foreground">
            <ShieldCheck className="size-4" aria-hidden />
          </span>
          <div>
            <p className="text-[12.5px] font-medium">A verifiable record</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
              Every signature is bound to the agreement version and a SHA-256 content hash, with a
              server-timestamped audit trail. Signed agreements cannot be edited.
            </p>
          </div>
        </CardBody>
      </Card>

      {contract ? (
        <ContractReader
          open={readerOpen}
          onClose={() => setReaderOpen(false)}
          contract={contract}
          offerTitle={offer.title}
          providerSignatoryName={providerSignatoryName}
          defaultSignerName={defaultSignerName}
          canSign={canSign}
          onSigned={() => {
            setReaderOpen(false);
            router.refresh();
          }}
        />
      ) : null}
    </div>
  );
}

function ContractReader({
  open,
  onClose,
  contract,
  offerTitle,
  providerSignatoryName,
  defaultSignerName,
  canSign,
  onSigned,
}: {
  open: boolean;
  onClose: () => void;
  contract: JourneyContract;
  offerTitle: string;
  providerSignatoryName: string;
  defaultSignerName: string;
  canSign: boolean;
  onSigned: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [readToEnd, setReadToEnd] = useState(false);
  const [agreementConsent, setAgreementConsent] = useState(false);
  const [electronicConsent, setElectronicConsent] = useState(false);
  const [signerName, setSignerName] = useState(defaultSignerName);
  const [signing, setSigning] = useState(false);
  const [signaturePhoto, setSignaturePhoto] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const snapshot = contract.snapshot;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      void markContractViewed(contract.id);
    }
    if (!open && dialog.open) dialog.close();
  }, [open, contract.id]);

  useEffect(() => {
    if (!open) return;
    setProgress(0);
    setReadToEnd(false);
    setError(null);
  }, [open]);

  function handleScroll() {
    const element = scrollRef.current;
    if (!element) return;
    const total = element.scrollHeight - element.clientHeight;
    const percent = total <= 0 ? 100 : Math.min(100, Math.max(0, (element.scrollTop / total) * 100));
    setProgress(percent);
    if (percent > 94) setReadToEnd(true);
  }

  async function sign() {
    setError(null);
    if (!agreementConsent || !electronicConsent) {
      setError("Confirm both consent statements before signing.");
      return;
    }
    setSigning(true);
    const result = await signContract({
      contractId: contract.id,
      signerName,
      consentAgreement: agreementConsent,
      consentElectronic: electronicConsent,
      signaturePhoto,
    });
    setSigning(false);
    if (!result.ok) {
      setError(result.error ?? "Signing failed. Please try again.");
      return;
    }
    onSigned();
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onCancel={onClose}
      aria-labelledby="contract-title"
      className="m-0 h-dvh max-h-none w-full max-w-none border-0 bg-background p-0 backdrop:bg-black/50 sm:m-auto sm:h-[92dvh] sm:max-w-4xl sm:rounded-[20px] sm:border sm:border-border"
    >
      <div className="flex h-full flex-col">
        <header className="safe-top sticky top-0 z-10 border-b border-border bg-surface/95 backdrop-blur">
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-primary">
                Project agreement · v{contract.version}
              </p>
              <h2 id="contract-title" className="truncate font-sans text-[14px] font-semibold">
                {offerTitle}
              </h2>
            </div>
            <div className="flex items-center gap-1">
              <a
                href={`/api/contracts/${contract.id}/pdf`}
                className="flex size-9 items-center justify-center rounded-[9px] text-muted-foreground transition-colors hover:bg-black/[0.05] hover:text-foreground"
                aria-label="Download agreement PDF"
                download
              >
                <Download className="size-4" aria-hidden />
              </a>
              <button
                type="button"
                onClick={onClose}
                className="flex size-9 items-center justify-center rounded-[9px] text-muted-foreground transition-colors hover:bg-black/[0.05] hover:text-foreground"
                aria-label="Close agreement"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>
          </div>
          <div className="h-0.5 bg-muted" aria-hidden>
            <div className="h-full bg-primary transition-[width] duration-150" style={{ width: `${progress}%` }} />
          </div>
        </header>

        <div ref={scrollRef} onScroll={handleScroll} className="flex-1 overflow-y-auto scrollbar-slim bg-[#f2ede5] px-3 py-4 sm:px-6 sm:py-6">
          <article className="mx-auto max-w-[760px] rounded-[4px] bg-white px-5 py-7 text-[#222] shadow-[0_10px_40px_-24px_rgba(0,0,0,0.35)] sm:px-10 sm:py-12">
            <div className="border-b border-black/10 pb-6 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#b84b19]">Meninges Labs</p>
              <h3 className="mt-3 font-display text-[24px] leading-tight text-black sm:text-[30px]">
                Services Agreement
              </h3>
              <p className="mt-2 font-mono text-[10.5px] text-black/55">
                {snapshot.contractNumber} · Version {snapshot.version}
              </p>
              <p className="mt-1 text-[11px] text-black/55">
                Effective {formatDateTime(snapshot.effectiveDate)}
              </p>
              {contract.status !== "executed" ? (
                <p className="mt-3 inline-block rounded border border-amber-500/40 bg-amber-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-amber-800">
                  Preview — not yet executed
                </p>
              ) : null}
            </div>

            <div className="mt-6 grid gap-4 border-b border-black/10 pb-6 text-[12px] leading-relaxed sm:grid-cols-2">
              <div>
                <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-black/45">Meninges Labs</p>
                <p className="mt-1 font-medium text-black">{snapshot.provider.legalName || "[Company legal name not configured]"}</p>
                <p className="text-black/65">{snapshot.provider.address || "[Registered address not configured]"}</p>
                {snapshot.provider.gstin ? <p className="text-black/65">GSTIN: {snapshot.provider.gstin}</p> : null}
                <p className="text-black/65">{snapshot.provider.supportEmail}</p>
              </div>
              <div>
                <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-black/45">Client</p>
                <p className="mt-1 font-medium text-black">{snapshot.client.businessName}</p>
                <p className="text-black/65">{snapshot.client.authorizedName}</p>
                <p className="text-black/65">{snapshot.client.email}</p>
                <p className="text-black/65">Offer {snapshot.offer.reference}</p>
              </div>
            </div>

            <nav aria-label="Agreement contents" className="mt-6 rounded-[6px] border border-black/10 bg-black/[0.02] p-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-black/50">Contents</p>
              <ol className="mt-2 grid gap-x-6 gap-y-1 text-[11.5px] text-black/70 sm:grid-cols-2">
                {snapshot.clauses.map((clause) => (
                  <li key={clause.number}>
                    <a href={`#clause-${clause.number}`} className="hover:text-[#b84b19] hover:underline">
                      {clause.number}. {clause.title}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>

            <div className="mt-7 space-y-6">
              {snapshot.clauses.map((clause) => (
                <section key={clause.number} id={`clause-${clause.number}`} className="scroll-mt-24">
                  <h4 className="font-sans text-[13px] font-semibold text-black">
                    {clause.number}. {clause.title}
                  </h4>
                  <div className="mt-1.5 space-y-1.5 text-[12.5px] leading-[1.7] text-black/75">
                    {clause.body.map((paragraph, index) => (
                      <p key={index}>{paragraph}</p>
                    ))}
                  </div>
                </section>
              ))}
            </div>

            <div className="mt-9 border-t border-black/10 pt-7">
              <h4 className="font-sans text-[13px] font-semibold text-black">Pricing summary</h4>
              <dl className="mt-3 divide-y divide-black/10 text-[12px]">
                {[
                  ["Project amount", snapshot.pricing.projectAmountPaise],
                  ...(snapshot.pricing.discountPaise ? [["Discount", -snapshot.pricing.discountPaise] as const] : []),
                  [`GST (${snapshot.pricing.taxRatePercent}%)`, snapshot.pricing.taxPaise],
                  ["Total contract value", snapshot.pricing.totalPaise],
                  [`Advance (${snapshot.pricing.advancePercent}%)`, snapshot.pricing.advancePaise],
                  ["Remaining balance", snapshot.pricing.balancePaise],
                  ...(snapshot.pricing.monthlyFeePaise ? [["Monthly service", snapshot.pricing.monthlyFeePaise] as const] : []),
                ].map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between py-2">
                    <dt className="text-black/65">{label}</dt>
                    <dd className="font-mono text-black">{formatINR(Number(value))}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-2 text-[10.5px] text-black/50">
                Revision rounds included: {snapshot.revisions.includedRounds}. Additional round:{" "}
                {formatINR(snapshot.revisions.additionalRoundFeePaise)}.
              </p>
            </div>

            <div className="mt-9 border-t border-black/10 pt-7">
              <h4 className="font-sans text-[13px] font-semibold text-black">Signatures</h4>
              <div className="mt-4 grid gap-6 sm:grid-cols-2">
                <div>
                  <p className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-black/45">For Meninges Labs</p>
                  <img
                    src="/assets/meninges-signature.png"
                    alt="Meninges Labs representative signature"
                    className="mt-2 h-16 w-auto max-w-full object-contain mix-blend-multiply"
                  />
                  <div className="mt-1 border-t border-black/25 pt-1.5">
                    <p className="text-[11.5px] font-medium text-black">{providerSignatoryName}</p>
                    <p className="text-[10.5px] text-black/55">Authorised representative · Meninges Labs</p>
                    <p className="mt-0.5 text-[10px] text-black/45">Signature image inserted by Meninges Labs</p>
                  </div>
                </div>
                <div>
                  <p className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-black/45">For the Client</p>
                  {contract.status === "executed" ? (
                    <div className="mt-2 flex h-16 items-end">
                      <p className="font-display text-[22px] italic text-black/80">{signerName}</p>
                    </div>
                  ) : (
                    <div className="mt-2 flex h-16 items-center">
                      <p className="text-[11px] italic text-black/35">Signed electronically by the authorised client representative</p>
                    </div>
                  )}
                  <div className="mt-1 border-t border-black/25 pt-1.5">
                    <p className="text-[11.5px] font-medium text-black">
                      {contract.status === "executed" ? signerName : defaultSignerName || "[Client signatory]"}
                    </p>
                    <p className="text-[10.5px] text-black/55">Authorised client representative</p>
                    {contract.status === "executed" ? (
                      <p className="mt-0.5 text-[10px] text-black/45">Electronically signed · {formatDateTime(contract.executedAt)}</p>
                    ) : null}
                  </div>
                </div>
              </div>
              <p className="mt-5 font-mono text-[9.5px] leading-relaxed text-black/40">
                Document hash: {contract.contentHash}
                <br />
                Template: {snapshot.template} v{snapshot.templateVersion} · Generated {formatDateTime(snapshot.generatedAt)}
              </p>
            </div>
          </article>
        </div>

        {canSign ? (
          <footer className="border-t border-border bg-surface px-4 py-4 sm:px-6">
            <div className="mx-auto max-w-[760px]">
              {error ? <Alert tone="error" className="mb-3">{error}</Alert> : null}
              <div className="space-y-2.5">
                <label className="flex cursor-pointer items-start gap-2.5 text-[11.5px] leading-relaxed text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={agreementConsent}
                    onChange={(event) => setAgreementConsent(event.target.checked)}
                    className="mt-0.5 size-4 shrink-0 accent-[#b84b19]"
                  />
                  <span>I have read and agree to the terms of this agreement.</span>
                </label>
                <label className="flex cursor-pointer items-start gap-2.5 text-[11.5px] leading-relaxed text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={electronicConsent}
                    onChange={(event) => setElectronicConsent(event.target.checked)}
                    className="mt-0.5 size-4 shrink-0 accent-[#b84b19]"
                  />
                  <span>I consent to signing and receiving this agreement electronically.</span>
                </label>
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end">
                  <div className="flex-1">
                    <label htmlFor="signer-name" className="text-[10.5px] font-medium text-foreground">
                      Authorised signatory name
                    </label>
                    <input
                      id="signer-name"
                      value={signerName}
                      onChange={(event) => setSignerName(event.target.value)}
                      className="mt-1 w-full rounded-[8px] border border-input bg-surface px-3 py-2 text-[12.5px] focus:border-primary focus:outline-none"
                      placeholder="Full name"
                    />
                  </div>
                  <Button
                    onClick={sign}
                    disabled={signing || !readToEnd}
                    className="shrink-0"
                  >
                    {signing ? <Spinner label="Signing agreement" /> : <FileSignature className="size-4" aria-hidden />}
                    {signing ? "Signing…" : "Sign agreement"}
                  </Button>
                </div>
                <SignaturePhoto value={signaturePhoto} onChange={setSignaturePhoto} disabled={signing} />
                {!readToEnd ? (
                  <p className="text-[10.5px] text-muted-foreground">
                    Scroll to the end of the agreement to enable signing ({Math.round(progress)}% reviewed).
                  </p>
                ) : (
                  <p className="flex items-center gap-1.5 text-[10.5px] text-success">
                    <CheckCircle2 className="size-3" aria-hidden /> Agreement reviewed. Ready to sign.
                  </p>
                )}
              </div>
            </div>
          </footer>
        ) : null}
      </div>
    </dialog>
  );
}
