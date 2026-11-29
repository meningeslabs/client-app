import { cn } from "../cn";

const tones = {
  neutral: "bg-muted text-muted-foreground",
  primary: "bg-primary-soft text-primary",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  error: "bg-error-soft text-error",
  info: "bg-info-soft text-info",
  dark: "bg-secondary text-secondary-foreground",
} as const;

export type BadgeTone = keyof typeof tones;

export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em]",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

const statusMap: Record<string, { label: string; tone: BadgeTone }> = {
  // projects
  offer_pending: { label: "Offer pending", tone: "neutral" },
  contract_pending: { label: "Contract pending", tone: "warning" },
  awaiting_advance: { label: "Awaiting advance", tone: "warning" },
  in_progress: { label: "In progress", tone: "primary" },
  under_review: { label: "Under review", tone: "info" },
  ready_for_handover: { label: "Handover ready", tone: "info" },
  awaiting_balance: { label: "Balance due", tone: "warning" },
  active: { label: "Active", tone: "success" },
  completed: { label: "Completed", tone: "success" },
  paused: { label: "Paused", tone: "neutral" },
  cancelled: { label: "Cancelled", tone: "error" },
  // offers / contracts
  draft: { label: "Draft", tone: "neutral" },
  sent: { label: "Sent", tone: "info" },
  viewed: { label: "Viewed", tone: "info" },
  accepted: { label: "Accepted", tone: "success" },
  expired: { label: "Expired", tone: "neutral" },
  published: { label: "Published", tone: "info" },
  awaiting_signature: { label: "Awaiting signature", tone: "warning" },
  partially_signed: { label: "Partially signed", tone: "warning" },
  executed: { label: "Executed", tone: "success" },
  // payments / subscriptions
  pending: { label: "Pending", tone: "warning" },
  processing: { label: "Processing", tone: "info" },
  successful: { label: "Paid", tone: "success" },
  failed: { label: "Failed", tone: "error" },
  refunded: { label: "Refunded", tone: "neutral" },
  renewal_due: { label: "Renewal due", tone: "warning" },
  grace_period: { label: "Grace period", tone: "warning" },
  // agents / calls
  provisioning: { label: "Provisioning", tone: "info" },
  answered: { label: "Answered", tone: "success" },
  unanswered: { label: "Unanswered", tone: "warning" },
  abandoned: { label: "Abandoned", tone: "warning" },
  voicemail: { label: "Voicemail", tone: "neutral" },
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const entry = statusMap[status] ?? {
    label: status.replaceAll("_", " "),
    tone: "neutral" as const,
  };
  return (
    <Badge tone={entry.tone} className={className}>
      <span className="size-1.5 rounded-full bg-current opacity-70" aria-hidden />
      {entry.label}
    </Badge>
  );
}

export function statusLabel(status: string) {
  return statusMap[status]?.label ?? status.replaceAll("_", " ");
}
