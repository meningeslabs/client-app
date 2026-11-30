import { apiAdmin, apiError } from "@/lib/api";
import { importSarvamInteractions } from "@/lib/sarvam-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Import one agent's interactions for the last N days into call_logs. */
export async function POST(request: Request) {
  const scope = await apiAdmin();
  if (!scope) return apiError("Unauthorized", 401);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("Invalid JSON body.", 400);
  }
  const input = body as { agentId?: unknown; days?: unknown };
  if (typeof input.agentId !== "string" || !/^[0-9a-f-]{36}$/i.test(input.agentId)) {
    return apiError("agentId must be a UUID.", 400);
  }
  const days = Number(input.days ?? 7);
  if (!Number.isFinite(days) || days < 1 || days > 90) return apiError("days must be 1-90.", 400);

  const result = await importSarvamInteractions(scope, { agentId: input.agentId, days });
  if ("error" in result) return apiError(result.error, 502);
  return Response.json(result, { headers: { "cache-control": "no-store" } });
}
