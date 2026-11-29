import { NextResponse } from "next/server";
import { getClientContext, getSupabaseAdmin } from "@meninges/db/server";
import type { Contract, ContractSignature } from "@meninges/db";
import { generateContractPdf } from "@/lib/contract-pdf";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const ctx = await getClientContext();
  if (!ctx?.client) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const admin = getSupabaseAdmin();
  if (!admin) return NextResponse.json({ error: "Unavailable" }, { status: 503 });

  const { data: contract } = await admin
    .from("contracts")
    .select("*")
    .eq("id", id)
    .eq("client_id", ctx.client.id)
    .maybeSingle<Contract>();
  if (!contract) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { data: signatures } = await admin
    .from("contract_signatures")
    .select("*")
    .eq("contract_id", contract.id)
    .returns<ContractSignature[]>();

  const pdf = await generateContractPdf({
    snapshot: contract.content_snapshot,
    status: contract.status,
    signatures: signatures ?? [],
    contentHash: contract.content_hash,
  });

  const filename = `${contract.contract_number.replace(/[^A-Za-z0-9-]/g, "")}.pdf`;
  const download = new URL(request.url).searchParams.get("download") === "1";

  return new NextResponse(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${filename}"`,
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
