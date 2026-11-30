import { apiAdmin, apiError } from "@/lib/api";
import { getCallAnalytics } from "@/lib/sarvam-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Call analytics from our own call_logs table for the last N days. */
export async function GET(request: Request) {
  const scope = await apiAdmin();
  if (!scope) return apiError("Unauthorized", 401);

  const days = Number(new URL(request.url).searchParams.get("days") ?? "30");
  if (!Number.isFinite(days) || days < 1 || days > 365) return apiError("days must be 1-365.", 400);

  const analytics = await getCallAnalytics(scope.db, days);
  return Response.json(analytics, { headers: { "cache-control": "no-store" } });
}
