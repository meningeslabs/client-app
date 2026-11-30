import type { Metadata } from "next";
import { Alert, PageHeader } from "@meninges/ui";
import { requireAdminSession } from "@/lib/session";
import { miraConfigured } from "@/lib/mira";
import { MiraChat } from "@/components/mira-chat";

export const metadata: Metadata = { title: "Mira" };
export const dynamic = "force-dynamic";

export default async function MiraPage() {
  const { db } = await requireAdminSession();
  const { data: clients } = await db
    .from("clients")
    .select("id,business_name")
    .order("business_name")
    .returns<Array<{ id: string; business_name: string }>>();

  const configured = miraConfigured();

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow="Admin assistant"
        title="Mira."
        description="Describe an offer in plain language. Mira drafts it and saves it as a draft you review before sending."
      />
      {configured ? null : (
        <Alert tone="warning" className="mb-4" title="Mira is not configured">
          Add `DEEPSEEK_API_KEY` to the admin project (or `apps/admin/.env.local`) and redeploy. Until then
          the assistant returns a configuration error and creates nothing.
        </Alert>
      )}
      <MiraChat clients={clients ?? []} />
    </div>
  );
}
