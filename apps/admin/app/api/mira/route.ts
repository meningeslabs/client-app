import { apiAdmin, apiError } from "@/lib/api";
import { MiraError, miraConfigured, runMira } from "@/lib/mira";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Mira is admin-only: the guard runs before any provider call. */
const MAX_TURNS = 12;

export async function POST(request: Request) {
  const scope = await apiAdmin();
  if (!scope) return apiError("Unauthorized", 401);
  if (!miraConfigured()) return apiError("Mira is not configured. Add DEEPSEEK_API_KEY to the admin project.", 503);

  let body: { messages?: unknown; clientId?: unknown; context?: unknown };
  try {
    body = await request.json();
  } catch {
    return apiError("Invalid JSON body.", 400);
  }

  const raw = Array.isArray(body.messages) ? body.messages.slice(-MAX_TURNS) : [];
  const messages = raw.flatMap((turn) => {
    const record = turn as { role?: unknown; content?: unknown };
    const role = record.role === "assistant" ? "assistant" : record.role === "user" ? "user" : null;
    const content = typeof record.content === "string" ? record.content.trim() : "";
    return role && content && content.length <= 4000 ? [{ role, content }] : [];
  }) as Array<{ role: "user" | "assistant"; content: string }>;

  if (!messages.length || messages[messages.length - 1]?.role !== "user") {
    return apiError("Send a message to Mira first.", 400);
  }

  const clientId = typeof body.clientId === "string" && body.clientId ? body.clientId : undefined;
  const context = typeof body.context === "string" ? body.context.slice(0, 120) : undefined;

  try {
    const result = await runMira(scope, { messages, clientId, context });
    return Response.json(result, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    if (error instanceof MiraError) return apiError(error.message, error.status);
    return apiError("Mira hit an unexpected error. Nothing was created.", 500);
  }
}
