import { apiAdmin, apiError } from "@/lib/api";
import { syncSarvamDeployments } from "@/lib/sarvam-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Pull Sarvam deployments and attach them to previously mapped agents. */
export async function POST() {
  const scope = await apiAdmin();
  if (!scope) return apiError("Unauthorized", 401);

  const result = await syncSarvamDeployments(scope);
  if ("error" in result) return apiError(result.error, 502);
  return Response.json(result, { headers: { "cache-control": "no-store" } });
}
