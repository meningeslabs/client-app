import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Building2 } from "lucide-react";
import { EmptyState, PageHeader, buttonStyles } from "@meninges/ui";
import { requireAdminSession } from "@/lib/session";
import { OfferForm } from "./offer-form";

export const metadata: Metadata = { title: "New offer" };
export const dynamic = "force-dynamic";

export default async function NewOfferPage() {
  const { db: admin } = await requireAdminSession();
  const { data: clients } = await admin
    .from("clients")
    .select("id,business_name")
    .order("business_name", { ascending: true })
    .returns<Array<{ id: string; business_name: string }>>();

  return (
    <div className="animate-fade-up">
      <PageHeader
        back={<Link href="/offers" className="inline-flex items-center gap-1 text-[12px] text-muted-foreground hover:text-foreground"><ArrowLeft className="size-3.5" aria-hidden /> Offers</Link>}
        title="New offer."
        description="Build the proposal and its agreement configuration. You can review and publish the agreement after saving."
      />

      {!clients?.length ? (
        <EmptyState
          icon={<Building2 className="size-5" aria-hidden />}
          title="Add a client first"
          description="Every offer must belong to a client workspace. Create the client, then invite their sign-in email."
          action={<Link href="/clients" className={buttonStyles({ size: "sm" })}>Manage clients</Link>}
        />
      ) : (
        <OfferForm clients={clients} />
      )}
    </div>
  );
}
