import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Clock3,
  FileText,
  LifeBuoy,
  PhoneCall,
  PhoneIncoming,
  ReceiptText,
  RefreshCw,
  Sparkles,
  Timer,
  TrendingUp,
  UserX,
} from "lucide-react";
import {
  Alert,
  Badge,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  PageHeader,
  Progress,
  StatusBadge,
  buttonStyles,
  cn,
  projectTypeMeta,
} from "@meninges/ui";
import { getSupabaseServer } from "@meninges/db/server";
import { formatINR } from "@meninges/db";
import type {
  Agent,
  CallLog,
  Contract,
  Offer,
  Payment,
  Project,
  ProjectUpdate,
  Subscription,
} from "@meninges/db";
import { requireWorkspace } from "@/lib/session";
import { formatDate, formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  return { title: "Project" };
}

function formatDuration(seconds: number | null | undefined) {
  if (!seconds || seconds <= 0) return "—";
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return minutes > 0 ? `${minutes}m ${rest}s` : `${rest}s`;
}

export default async function ProjectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const workspace = await requireWorkspace();
  const supabase = await getSupabaseServer();
  if (!supabase) throw new Error("Database unavailable");

  const { data: project } = await supabase
    .from("projects")
    .select("*")
    .eq("id", id)
    .eq("client_id", workspace.client.id)
    .maybeSingle<Project>();

  if (!project) notFound();

  const [offerResult, paymentsResult, updatesResult, agentsResult] = await Promise.all([
    project.offer_id
      ? supabase.from("offers").select("*").eq("id", project.offer_id).maybeSingle<Offer>()
      : Promise.resolve({ data: null }),
    supabase
      .from("payments")
      .select("*")
      .eq("project_id", project.id)
      .order("created_at", { ascending: false })
      .returns<Payment[]>(),
    supabase
      .from("project_updates")
      .select("*")
      .eq("project_id", project.id)
      .eq("visible_to_client", true)
      .order("created_at", { ascending: false })
      .limit(20)
      .returns<ProjectUpdate[]>(),
    supabase.from("agents").select("*").eq("project_id", project.id).returns<Agent[]>(),
  ]);

  const offer = offerResult.data ?? null;
  const payments = paymentsResult.data ?? [];
  const updates = updatesResult.data ?? [];
  const agents = agentsResult.data ?? [];

  const agentIds = agents.map((agent) => agent.id);
  const [subscriptionsResult, callsResult, contractResult] = await Promise.all([
    agentIds.length
      ? supabase.from("subscriptions").select("*").in("agent_id", agentIds).returns<Subscription[]>()
      : Promise.resolve({ data: [] as Subscription[] }),
    agentIds.length
      ? supabase
          .from("call_logs")
          .select("*")
          .in("agent_id", agentIds)
          .order("start_time", { ascending: false })
          .limit(50)
          .returns<CallLog[]>()
      : Promise.resolve({ data: [] as CallLog[] }),
    project.offer_id
      ? supabase
          .from("contracts")
          .select("*")
          .eq("offer_id", project.offer_id)
          .order("version", { ascending: false })
          .limit(1)
          .maybeSingle<Contract>()
      : Promise.resolve({ data: null }),
  ]);

  const subscriptions = subscriptionsResult.data ?? [];
  const calls = callsResult.data ?? [];
  const contract = contractResult.data ?? null;

  const meta = projectTypeMeta[project.type] ?? projectTypeMeta.other!!;
  const Icon = meta.icon;
  const subscription = subscriptions[0] ?? null;
  const agent = agents[0] ?? null;
  const isAgent = project.type === "ai_agent";
  const paidTotal = payments
    .filter((payment) => payment.status === "successful")
    .reduce((total, payment) => total + payment.amount_paise, 0);
  const pendingTotal = payments
    .filter((payment) => ["pending", "processing"].includes(payment.status))
    .reduce((total, payment) => total + payment.amount_paise, 0);

  const answered = calls.filter((call) => call.status === "answered");
  const unanswered = calls.filter((call) => call.status === "unanswered");
  const failed = calls.filter((call) => call.status === "failed");
  const talkSeconds = answered.reduce((total, call) => total + (call.duration_seconds ?? 0), 0);

  return (
    <div className="animate-fade-up">
      <PageHeader
        back={
          <Link href="/projects" className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground transition-colors hover:text-foreground">
            <ArrowLeft className="size-3.5" aria-hidden />
            All projects
          </Link>
        }
        eyebrow={meta.label}
        title={project.title}
        description={project.description ?? meta.blurb}
        actions={<StatusBadge status={project.status} />}
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <Card>
            <CardBody>
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-[11px] bg-primary-soft text-primary">
                    <Icon className="size-[18px]" aria-hidden />
                  </span>
                  <div>
                    <p className="text-[13px] font-semibold">{meta.label} project</p>
                    <p className="text-[11px] text-muted-foreground">
                      Started {formatDate(project.start_date ?? project.created_at)}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[12px] text-muted-foreground">{project.progress}%</span>
              </div>
              <Progress value={project.progress} className="mt-4" />
              <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-border pt-4 text-[12px] sm:grid-cols-3">
                <div>
                  <dt className="text-muted-foreground">Last updated</dt>
                  <dd className="mt-0.5 font-medium">{formatDate(project.updated_at)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Target</dt>
                  <dd className="mt-0.5 font-medium">{formatDate(project.target_date, "Not set")}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Payments</dt>
                  <dd className="mt-0.5 font-medium">
                    {paidTotal > 0 ? `${formatINR(paidTotal)} paid` : "None yet"}
                    {pendingTotal > 0 ? ` · ${formatINR(pendingTotal)} due` : ""}
                  </dd>
                </div>
              </dl>
            </CardBody>
          </Card>

          {isAgent ? (
            <section aria-labelledby="agent-metrics">
              <h2 id="agent-metrics" className="mb-3 font-sans text-[13px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                Agent performance
              </h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: "Total calls", value: String(calls.length), icon: PhoneCall },
                  { label: "Answered", value: String(answered.length), icon: PhoneIncoming },
                  { label: "Unanswered", value: String(unanswered.length), icon: UserX },
                  { label: "Talk time", value: formatDuration(talkSeconds), icon: Timer },
                ].map(({ label, value, icon: MetricIcon }) => (
                  <div key={label} className="rounded-[13px] border border-border bg-surface p-3.5 shadow-card">
                    <MetricIcon className="size-4 text-muted-foreground/70" aria-hidden />
                    <p className="mt-2.5 font-display text-[24px] leading-none tracking-tight">{value}</p>
                    <p className="mt-1.5 text-[10.5px] uppercase tracking-[0.08em] text-muted-foreground">{label}</p>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-[10.5px] leading-relaxed text-muted-foreground">
                Based on the last {calls.length} recorded calls. Failed calls ({failed.length}) are
                reported separately from unanswered calls. Talk time counts answered calls only.
              </p>
            </section>
          ) : null}

          {isAgent ? (
            <Card>
              <CardHeader
                title="Call history"
                description="Most recent activity from your voice agent."
                action={
                  calls.length > 0 ? <Badge tone="neutral">{calls.length} shown</Badge> : null
                }
              />
              <CardBody className="pt-4">
                {calls.length === 0 ? (
                  <EmptyState
                    compact
                    icon={<PhoneCall className="size-5" aria-hidden />}
                    title="No calls recorded yet"
                    description="Call activity will appear once your agent starts receiving calls."
                  />
                ) : (
                  <div>
                    <div className="hidden grid-cols-[1.2fr_0.8fr_0.8fr_0.7fr] gap-3 border-b border-border pb-2 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground sm:grid">
                      <span>Date</span>
                      <span>Duration</span>
                      <span>Outcome</span>
                      <span className="text-right">Status</span>
                    </div>
                    <ul className="divide-y divide-border">
                      {calls.map((call) => (
                        <li key={call.id} className="grid grid-cols-2 gap-2 py-3 sm:grid-cols-[1.2fr_0.8fr_0.8fr_0.7fr] sm:items-center sm:gap-3">
                          <div>
                            <p className="text-[12px] font-medium">{formatDate(call.start_time)}</p>
                            <p className="text-[10.5px] text-muted-foreground">
                              {formatDateTime(call.start_time).split(",")[1]?.trim() ?? ""}
                            </p>
                          </div>
                          <p className="font-mono text-[11.5px] text-muted-foreground">{formatDuration(call.duration_seconds)}</p>
                          <p className="text-[11.5px] capitalize text-muted-foreground">{call.outcome ?? "—"}</p>
                          <div className="justify-self-start sm:justify-self-end">
                            <StatusBadge status={call.status} />
                          </div>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-3 text-[10px] leading-relaxed text-muted-foreground">
                      Recordings and transcripts are not exposed by default. They are available only
                      where consent, permissions and retention settings allow.
                    </p>
                  </div>
                )}
              </CardBody>
            </Card>
          ) : null}

          <Card>
            <CardHeader title="Project updates" description="Progress shared by your Meninges Labs team." />
            <CardBody className="pt-4">
              {updates.length === 0 ? (
                <EmptyState
                  compact
                  icon={<Sparkles className="size-5" aria-hidden />}
                  title="No updates yet"
                  description="Project updates will appear here as work progresses."
                />
              ) : (
                <ol className="relative space-y-4 border-l border-border pl-4">
                  {updates.map((update) => (
                    <li key={update.id} className="relative">
                      <span aria-hidden className="absolute -left-[21px] top-1 size-2 rounded-full border-2 border-background bg-primary" />
                      <p className="text-[12px] leading-relaxed text-foreground">{update.content}</p>
                      <p className="mt-1 text-[10.5px] text-muted-foreground">{formatDateTime(update.created_at)}</p>
                    </li>
                  ))}
                </ol>
              )}
            </CardBody>
          </Card>
        </div>

        <aside className="space-y-4">
          {isAgent ? (
            <Card>
              <CardHeader title="Agent & subscription" />
              <CardBody className="space-y-3 pt-4 text-[12px]">
                {agent ? (
                  <>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-muted-foreground">Agent</span>
                      <span className="font-medium">{agent.agent_name}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-muted-foreground">Status</span>
                      <StatusBadge status={agent.status} />
                    </div>
                  </>
                ) : (
                  <p className="text-muted-foreground">Agent details will appear here once provisioned.</p>
                )}
                {subscription ? (
                  <>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-muted-foreground">Plan</span>
                      <span className="font-medium">{subscription.plan_name ?? "Monthly"}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-muted-foreground">Amount</span>
                      <span className="font-mono">{formatINR(subscription.amount_paise)}/mo</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-muted-foreground">Renewal</span>
                      <span className="font-medium">{formatDate(subscription.expiry_date)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-muted-foreground">Status</span>
                      <StatusBadge status={subscription.status} />
                    </div>
                    {["renewal_due", "grace_period", "expired"].includes(subscription.status) ? (
                      <Link href="/billing" className={buttonStyles({ size: "sm", className: "mt-1 w-full" })}>
                        <RefreshCw className="size-3.5" aria-hidden />
                        Recharge subscription
                      </Link>
                    ) : null}
                  </>
                ) : null}
              </CardBody>
            </Card>
          ) : null}

          {offer ? (
            <Card>
              <CardHeader title="Offer & agreement" />
              <CardBody className="space-y-2.5 pt-4 text-[12px]">
                <Link href={`/offers/${offer.id}`} className="flex items-center justify-between gap-3 rounded-[9px] border border-border px-3 py-2.5 transition-colors hover:border-border-strong hover:bg-surface-muted">
                  <span className="flex items-center gap-2">
                    <FileText className="size-3.5 text-muted-foreground" aria-hidden />
                    <span className="font-medium">Offer {offer.reference}</span>
                  </span>
                  <ArrowRight className="size-3.5 text-muted-foreground" aria-hidden />
                </Link>
                <div className="flex items-center justify-between px-1">
                  <span className="text-muted-foreground">Offer status</span>
                  <StatusBadge status={offer.status} />
                </div>
                <div className="flex items-center justify-between px-1">
                  <span className="text-muted-foreground">Agreement</span>
                  <StatusBadge status={contract?.status ?? "draft"} />
                </div>
              </CardBody>
            </Card>
          ) : null}

          <Card>
            <CardHeader title="Payments" action={<ReceiptText className="size-4 text-muted-foreground" aria-hidden />} />
            <CardBody className="pt-4">
              {payments.length === 0 ? (
                <p className="text-[12px] text-muted-foreground">No payments recorded yet.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {payments.slice(0, 4).map((payment) => (
                    <li key={payment.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0">
                      <div className="min-w-0">
                        <p className="text-[11.5px] font-medium capitalize">{payment.payment_type.replaceAll("_", " ")}</p>
                        <p className="text-[10px] text-muted-foreground">{formatDate(payment.created_at)}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-[11.5px]">{formatINR(payment.amount_paise)}</p>
                        <StatusBadge status={payment.status} className="mt-0.5 px-1.5 py-0 text-[9px]" />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              <Link href="/billing" className={buttonStyles({ variant: "outline", size: "sm", className: "mt-3 w-full" })}>
                View billing
              </Link>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Date reference" />
            <CardBody className="space-y-2.5 pt-4 text-[12px]">
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-muted-foreground"><CalendarDays className="size-3.5" aria-hidden /> Start</span>
                <span>{formatDate(project.start_date, "Not started")}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-muted-foreground"><Clock3 className="size-3.5" aria-hidden /> Target</span>
                <span>{formatDate(project.target_date, "Not set")}</span>
              </div>
              {offer?.timeline ? (
                <p className="rounded-[9px] bg-surface-muted px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
                  {offer.timeline}
                </p>
              ) : null}
            </CardBody>
          </Card>

          <Card>
            <CardBody className="flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-secondary text-secondary-foreground">
                <LifeBuoy className="size-4" aria-hidden />
              </span>
              <div>
                <p className="text-[12.5px] font-medium">Need help with this project?</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                  Your project team is one message away.
                </p>
                <Link href="/settings/support" className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-medium text-primary hover:underline">
                  Contact support <ArrowRight className="size-3" aria-hidden />
                </Link>
              </div>
            </CardBody>
          </Card>

          {contract?.status === "executed" ? (
            <Alert tone="success" title="Agreement executed">
              Signed on {formatDateTime(contract.executed_at)}. The executed agreement is immutable.
            </Alert>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
