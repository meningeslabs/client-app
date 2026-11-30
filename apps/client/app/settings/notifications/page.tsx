import type { Metadata } from "next";
import { BellRing, Save } from "lucide-react";
import { Alert, Card, CardBody, CardHeader, PageHeader, SubmitButton } from "@meninges/ui";
import { requireWorkspace } from "@/lib/session";
import { updateNotificationPreferences } from "./actions";

export const metadata: Metadata = { title: "Notification preferences" };

const options = [
  { key: "project_updates", title: "Project updates", body: "Progress notes, handover readiness and project changes." },
  { key: "offers", title: "Offers & agreements", body: "New proposals and agreement status changes." },
  { key: "payments", title: "Payments", body: "Verified payments, pending balances and receipts." },
  { key: "service_renewals", title: "Service renewals", body: "Subscription renewal reminders and expiry notices." },
];

export default async function NotificationSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string }>;
}) {
  const params = await searchParams;
  const workspace = await requireWorkspace();
  const preferences = workspace.profile.notification_preferences ?? {};

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Notifications."
        description="Choose which workspace updates you want to see. In-app notifications remain part of your audit trail."
      />

      {params.saved ? (
        <Alert tone="success" className="mb-4" title="Preferences saved">
          Your notification settings have been updated.
        </Alert>
      ) : null}

      <form action={updateNotificationPreferences}>
        <Card>
          <CardHeader title="In-app notifications" action={<BellRing className="size-4 text-muted-foreground" aria-hidden />} />
          <CardBody className="divide-y divide-border pt-2">
            {options.map((option) => {
              const enabled = preferences[option.key] !== false;
              return (
                <label key={option.key} className="flex cursor-pointer items-start gap-3 py-3.5 first:pt-1">
                  <input
                    type="checkbox"
                    name={option.key}
                    defaultChecked={enabled}
                    className="mt-0.5 size-4 shrink-0 accent-[#b84b19]"
                  />
                  <span>
                    <span className="block text-[12.5px] font-medium text-foreground">{option.title}</span>
                    <span className="mt-0.5 block text-[11.5px] leading-relaxed text-muted-foreground">{option.body}</span>
                  </span>
                </label>
              );
            })}
          </CardBody>
        </Card>
        <div className="mt-4 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Email delivery depends on your provider configuration. Critical payment and agreement
            notices cannot be disabled.
          </p>
          <SubmitButton pendingLabel="Saving preferences">
            <Save className="size-4" aria-hidden />
            Save preferences
          </SubmitButton>
        </div>
      </form>
    </div>
  );
}
