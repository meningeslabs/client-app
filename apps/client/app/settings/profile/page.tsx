import type { Metadata } from "next";
import { PageHeader, Alert } from "@meninges/ui";
import { requireWorkspace } from "@/lib/session";
import { getSessionUser } from "@meninges/db/server";
import { ProfileForm } from "./profile-form";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const workspace = await requireWorkspace();
  const user = await getSessionUser();

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Profile & account."
        description="Your identity and business details across the workspace."
      />
      {!user?.email_confirmed_at ? (
        <Alert tone="warning" className="mb-4">
          Your email has not been confirmed. Sign in again with a fresh link if you lose access.
        </Alert>
      ) : null}
      <ProfileForm
        defaultValues={{
          fullName: workspace.profile.full_name ?? "",
          phone: workspace.profile.phone ?? "",
          businessName: workspace.client.business_name,
          businessType: workspace.client.business_type ?? "",
          email: workspace.email,
        }}
      />
    </div>
  );
}
