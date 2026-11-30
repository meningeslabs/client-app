import type { Metadata } from "next";
import Link from "next/link";
import { Bell, BellOff, Check, ExternalLink } from "lucide-react";
import {
  Badge,
  Card,
  EmptyState,
  PageHeader,
  SubmitButton,
  buttonStyles,
  cn,
} from "@meninges/ui";
import { getSupabaseServer } from "@meninges/db/server";
import type { Notification } from "@meninges/db";
import { requireWorkspace } from "@/lib/session";
import { formatDateTime, relativeTime } from "@/lib/format";
import { markAllNotificationsRead, markNotificationRead } from "./actions";

export const metadata: Metadata = { title: "Notifications" };
export const dynamic = "force-dynamic";

const typeTone: Record<string, string> = {
  offer_received: "bg-info-soft text-info",
  offer_accepted: "bg-success-soft text-success",
  payment_received: "bg-success-soft text-success",
  project_started: "bg-primary-soft text-primary",
  project_updated: "bg-primary-soft text-primary",
  contract_executed: "bg-success-soft text-success",
  balance_due: "bg-warning-soft text-warning",
  recharge_reminder: "bg-warning-soft text-warning",
  subscription_expired: "bg-error-soft text-error",
  workspace_ready: "bg-primary-soft text-primary",
};

function relatedHref(notification: Notification) {
  const id = notification.related_entity_id;
  if (!id) return null;
  switch (notification.related_entity_type) {
    case "project":
      return `/projects/${id}`;
    case "offer":
      return `/offers/${id}`;
    case "payment":
      return `/billing/${id}`;
    case "contract":
      return notification.related_entity_id ? `/offers` : null;
    default:
      return null;
  }
}

export default async function NotificationsPage() {
  const workspace = await requireWorkspace();
  const supabase = await getSupabaseServer();
  if (!supabase) throw new Error("Database unavailable");

  const { data: notifications, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("client_id", workspace.client.id)
    .order("created_at", { ascending: false })
    .limit(100)
    .returns<Notification[]>();
  if (error) throw new Error("Unable to load notifications");

  const rows = notifications ?? [];
  const unread = rows.filter((notification) => !notification.read_at);

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Notifications."
        description="Offers, agreements, payments and project updates from your workspace."
        actions={
          rows.length > 0 ? (
            <div className="flex items-center gap-2">
              <Badge tone={unread.length ? "primary" : "neutral"}>{unread.length} unread</Badge>
              {unread.length > 0 ? (
                <form action={markAllNotificationsRead}>
                  <SubmitButton variant="outline" size="sm" pendingLabel="Updating">
                    <Check className="size-3.5" aria-hidden />
                    Mark all read
                  </SubmitButton>
                </form>
              ) : null}
            </div>
          ) : null
        }
      />

      {rows.length === 0 ? (
        <EmptyState
          icon={<BellOff className="size-5" aria-hidden />}
          title="No notifications yet"
          description="When your project team shares an offer, update or payment request, it will appear here."
        />
      ) : (
        <Card>
          <ul className="divide-y divide-border">
            {rows.map((notification) => {
              const href = relatedHref(notification);
              return (
                <li key={notification.id} className={cn("relative px-4 py-3.5 sm:px-5", !notification.read_at && "bg-primary-soft/20")}>
                  <div className="flex items-start gap-3">
                    <span className={cn("mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-[9px]", typeTone[notification.type] ?? "bg-muted text-muted-foreground")}>
                      <Bell className="size-3.5" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <p className="text-[13px] font-medium leading-snug">{notification.title}</p>
                        <span className="shrink-0 text-[10.5px] text-muted-foreground" title={formatDateTime(notification.created_at)}>
                          {relativeTime(notification.created_at)}
                        </span>
                      </div>
                      {notification.body ? (
                        <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">{notification.body}</p>
                      ) : null}
                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
                        {href ? (
                          <Link href={href} className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline">
                            View details <ExternalLink className="size-3" aria-hidden />
                          </Link>
                        ) : null}
                        {!notification.read_at ? (
                          <form action={markNotificationRead}>
                            <input type="hidden" name="id" value={notification.id} />
                            <SubmitButton
                              variant="ghost"
                              size="sm"
                              className="h-auto px-0 text-[11px] font-medium text-muted-foreground hover:bg-transparent hover:text-foreground"
                              pendingLabel="Marking"
                            >
                              Mark as read
                            </SubmitButton>
                          </form>
                        ) : (
                          <span className="text-[10.5px] text-muted-foreground/70">Read</span>
                        )}
                      </div>
                    </div>
                    {!notification.read_at ? <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" aria-label="Unread" /> : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      <p className="mt-4 text-center text-[10.5px] text-muted-foreground">
        Notifications are generated from real workspace records.
      </p>
    </div>
  );
}
