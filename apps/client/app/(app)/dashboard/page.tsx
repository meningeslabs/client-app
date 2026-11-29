import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  CircleDot,
  FileText,
  FolderKanban,
  LifeBuoy,
  MessageSquare,
  ReceiptText,
  Sparkles,
} from "lucide-react";
import {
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
import type { Notification, Payment, Project, Offer, Contract } from "@meninges/db";
import { requireWorkspace } from "@/lib/session";
import { formatDate, greeting, relativeTime } from "@/lib/format";

export const metadata: Metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const workspace = await requireWorkspace();
  const supabase = await getSupabaseServer();
  if (!supabase) throw new Error("Database unavailable");

  const clientId = workspace.client.id;
  const [projectsResult, offersResult, contractsResult, paymentsResult, notificationsResult] =
    await Promise.all([
      supabase
        .from("projects")
        .select("*")
        .eq("client_id", clientId)
        .order("updated_at", { ascending: false })
        .returns<Project[]>(),
      supabase
        .from("offers")
        .select("*")
        .eq("client_id", clientId)
        .in("status", ["sent", "viewed"])
        .returns<Offer[]>(),
      supabase
        .from("contracts")
        .select("*")
        .eq("client_id", clientId)
        .in("status", ["published", "viewed", "awaiting_signature"])
        .returns<Contract[]>(),
      supabase
        .from("payments")
        .select("*, projects(title)")
        .eq("client_id", clientId)
        .in("status", ["pending", "processing"])
        .order("created_at", { ascending: false })
        .limit(4)
        .returns<Array<Payment & { projects: { title: string } | null }>>(),
      supabase
        .from("notifications")
        .select("*")
        .eq("client_id", clientId)
        .order("created_at", { ascending: false })
        .limit(5)
        .returns<Notification[]>(),
    ]);

  const queryError =
    projectsResult.error ||
    offersResult.error ||
    contractsResult.error ||
    paymentsResult.error ||
    notificationsResult.error;
  if (queryError) throw new Error("Unable to load workspace overview");

  const projects = projectsResult.data ?? [];
  const offers = offersResult.data ?? [];
  const contracts = contractsResult.data ?? [];
  const payments = paymentsResult.data ?? [];
  const notifications = notificationsResult.data ?? [];

  const active = projects.filter((project) =>
    ["active", "in_progress", "under_review", "ready_for_handover"].includes(project.status),
  );
  const inProgress = projects.filter((project) =>
    ["in_progress", "under_review"].includes(project.status),
  );
  const pendingActions = offers.length + contracts.length + payments.length;
  const firstName = workspace.profile.full_name?.split(" ")[0] ?? "there";
  const recentProjects = projects.slice(0, 4);

  const stats = [
    { label: "Total projects", value: projects.length, hint: "All engagements", icon: FolderKanban, href: "/projects" },
    { label: "Active projects", value: active.length, hint: "Live or in delivery", icon: CircleDot, href: "/projects" },
    { label: "In progress", value: inProgress.length, hint: "Currently being built", icon: Sparkles, href: "/projects?status=in_progress" },
    { label: "Pending actions", value: pendingActions, hint: "Need your attention", icon: CalendarClock, href: "/offers", accent: pendingActions > 0 },
  ];

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow={formatDate(new Date(), "")}
        title={`${greeting()}, ${firstName}.`}
        description="Here's what's happening with your workspace."
        actions={
          <Link href="/notifications" className={buttonStyles({ variant: "outline", size: "sm" })}>
            <MessageSquare className="size-3.5" aria-hidden />
            Activity
          </Link>
        }
      />

      <section aria-label="Workspace summary" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {stats.map(({ label, value, hint, icon: Icon, href, accent }) => (
          <Link
            key={label}
            href={href}
            className={cn(
              "group relative overflow-hidden rounded-[15px] border bg-surface p-4 shadow-card transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-lift sm:p-5",
              accent ? "border-primary/25" : "border-border",
            )}
          >
            {accent ? (
              <span aria-hidden className="absolute -right-6 -top-6 size-20 rounded-full bg-primary-soft blur-xl" />
            ) : null}
            <div className="relative flex items-start justify-between">
              <p className="text-[11.5px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                {label}
              </p>
              <Icon className={cn("size-4", accent ? "text-primary" : "text-muted-foreground/70")} aria-hidden />
            </div>
            <p className="relative mt-3 font-display text-[34px] leading-none tracking-tight sm:text-[38px]">
              {value}
            </p>
            <p className="relative mt-2 text-[11.5px] text-muted-foreground">{hint}</p>
          </Link>
        ))}
      </section>

      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <section aria-labelledby="projects-heading">
          <div className="mb-3 flex items-end justify-between gap-4">
            <h2 id="projects-heading" className="font-sans text-[13px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
              Your projects
            </h2>
            <Link href="/projects" className="inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline">
              View all <ArrowRight className="size-3" aria-hidden />
            </Link>
          </div>

          {recentProjects.length === 0 ? (
            <EmptyState
              icon={<FolderKanban className="size-5" aria-hidden />}
              title="No projects yet"
              description="When an offer is accepted and your advance is verified, your project will appear here."
              action={
                <Link href="/offers" className={buttonStyles({ variant: "outline", size: "sm" })}>
                  Review offers
                </Link>
              }
            />
          ) : (
            <div className="space-y-3">
              {recentProjects.map((project) => {
                const meta = projectTypeMeta[project.type] ?? projectTypeMeta.other!!;
                const Icon = meta.icon;
                return (
                  <Link
                    key={project.id}
                    href={`/projects/${project.id}`}
                    className="group block rounded-[15px] border border-border bg-surface p-4 shadow-card transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-lift sm:p-5"
                  >
                    <div className="flex items-start gap-3.5">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-[11px] border border-border bg-surface-muted text-secondary transition-colors group-hover:border-primary/20 group-hover:bg-primary-soft group-hover:text-primary">
                        <Icon className="size-[18px]" aria-hidden />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
                          <div className="min-w-0">
                            <p className="truncate text-[14px] font-semibold text-foreground">{project.title}</p>
                            <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                              {meta.label} · Updated {relativeTime(project.updated_at)}
                            </p>
                          </div>
                          <StatusBadge status={project.status} />
                        </div>
                        {project.progress > 0 ? (
                          <div className="mt-3 flex items-center gap-2.5">
                            <Progress value={project.progress} className="max-w-[180px]" />
                            <span className="font-mono text-[10.5px] text-muted-foreground">{project.progress}%</span>
                          </div>
                        ) : null}
                      </div>
                      <ArrowUpRight className="mt-1 hidden size-4 shrink-0 text-muted-foreground/50 transition-colors group-hover:text-primary sm:block" aria-hidden />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <div className="space-y-5">
          <section aria-labelledby="payments-heading">
            <div className="mb-3 flex items-end justify-between gap-4">
              <h2 id="payments-heading" className="font-sans text-[13px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                Upcoming payments
              </h2>
              <Link href="/billing" className="inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline">
                Billing <ArrowRight className="size-3" aria-hidden />
              </Link>
            </div>
            <Card>
              {payments.length === 0 ? (
                <CardBody className="py-8">
                  <div className="flex flex-col items-center text-center">
                    <span className="flex size-10 items-center justify-center rounded-[12px] bg-success-soft text-success">
                      <CheckCircle2 className="size-[18px]" aria-hidden />
                    </span>
                    <p className="mt-3 text-[13px] font-medium">Nothing due right now</p>
                    <p className="mt-1 text-[11.5px] text-muted-foreground">Pending advances and renewals will show here.</p>
                  </div>
                </CardBody>
              ) : (
                <ul className="divide-y divide-border">
                  {payments.map((payment) => (
                    <li key={payment.id}>
                      <Link href={`/billing/${payment.id}`} className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-surface-muted sm:px-5">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-warning-soft text-warning">
                          <ReceiptText className="size-4" aria-hidden />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-medium capitalize">
                            {payment.payment_type.replaceAll("_", " ")} payment
                          </p>
                          <p className="truncate text-[11px] text-muted-foreground">
                            {payment.projects?.title ?? "Workspace"} · {formatDate(payment.created_at)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-mono text-[12.5px] font-medium">{formatINR(payment.amount_paise)}</p>
                          <StatusBadge status={payment.status} className="mt-1 px-1.5 py-0 text-[9px]" />
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </section>

          <section aria-labelledby="activity-heading">
            <div className="mb-3 flex items-end justify-between gap-4">
              <h2 id="activity-heading" className="font-sans text-[13px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                Recent activity
              </h2>
            </div>
            <Card>
              {notifications.length === 0 ? (
                <CardBody className="py-8 text-center">
                  <p className="text-[13px] font-medium">No activity yet</p>
                  <p className="mt-1 text-[11.5px] text-muted-foreground">Updates from Meninges Labs will appear here.</p>
                </CardBody>
              ) : (
                <ul className="divide-y divide-border">
                  {notifications.map((notification) => (
                    <li key={notification.id} className="flex gap-3 px-4 py-3 sm:px-5">
                      <span className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", notification.read_at ? "bg-border-strong" : "bg-primary")} aria-hidden />
                      <div className="min-w-0">
                        <p className="text-[12.5px] font-medium leading-snug">{notification.title}</p>
                        {notification.body ? (
                          <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-relaxed text-muted-foreground">{notification.body}</p>
                        ) : null}
                        <p className="mt-1 text-[10.5px] text-muted-foreground/80">{relativeTime(notification.created_at)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </section>
        </div>
      </div>

      <section aria-labelledby="quick-heading" className="mt-7">
        <h2 id="quick-heading" className="mb-3 font-sans text-[13px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
          Quick actions
        </h2>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {[
            { href: "/offers", label: "Review offers", icon: FileText },
            { href: "/billing", label: "Manage billing", icon: ReceiptText },
            { href: "/projects", label: "Project status", icon: FolderKanban },
            { href: "/settings/support", label: "Contact support", icon: LifeBuoy },
          ].map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-2.5 rounded-[12px] border border-border bg-surface px-3.5 py-3 text-[12.5px] font-medium text-foreground transition-[border-color,transform] hover:-translate-y-0.5 hover:border-border-strong"
            >
              <Icon className="size-4 text-muted-foreground" aria-hidden />
              {label}
            </Link>
          ))}
        </div>
      </section>

      <div className="mt-7 flex items-center gap-3 rounded-[14px] border border-border bg-surface-muted px-4 py-3.5">
        <Badge tone="primary">Tip</Badge>
        <p className="text-[11.5px] leading-relaxed text-muted-foreground">
          Install the workspace to your home screen for faster access to offers and payment updates.
        </p>
      </div>
    </div>
  );
}
