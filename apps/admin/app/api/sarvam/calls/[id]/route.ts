import { apiAdmin, apiError } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** One stored call with its summary and transcript. Admin-only. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const scope = await apiAdmin();
  if (!scope) return apiError("Unauthorized", 401);

  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return apiError("Invalid call id.", 400);

  const { data } = await scope.db
    .from("call_logs")
    .select(
      "id,client_id,agent_id,call_id,start_time,end_time,duration_seconds,status,outcome,direction,language_name,summary,user_contact_masked,recording_available,transcript,metadata,agents(agent_name,clients(business_name))",
    )
    .eq("id", id)
    .maybeSingle();
  if (!data) return apiError("Call not found.", 404);
  return Response.json(data, { headers: { "cache-control": "no-store" } });
}
