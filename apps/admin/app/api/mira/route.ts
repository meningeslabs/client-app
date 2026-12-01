import { apiAdmin, apiError } from "@/lib/api";
import { MiraError, miraConfigured, runMira } from "@/lib/mira";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Mira is admin-only: the guard runs before any provider call. */
const MAX_TURNS = 12;
/** A downscaled 1280px JPEG is well under this; anything bigger is not from our composer. */
const MAX_IMAGE_CHARS = 3_500_000;

const IMAGE_PREFIX = /^data:image\/(jpeg|png|webp);base64,/;

/** Only the newest turn may carry bytes, so old photos are never re-sent. */
function lastImage(raw: unknown) {
  if (!Array.isArray(raw) || !raw.length) return undefined;
  const value = (raw[raw.length - 1] as { image?: unknown } | null)?.image;
  if (typeof value !== "string" || value.length > MAX_IMAGE_CHARS) return undefined;
  return IMAGE_PREFIX.test(value) ? value : undefined;
}

export async function POST(request: Request) {
  const scope = await apiAdmin();
  if (!scope) return apiError("Unauthorized", 401);
  const db = scope.db;
  if (!miraConfigured()) return apiError("Mira is not configured. Add DEEPSEEK_API_KEY to the admin project.", 503);

  let body: { messages?: unknown; clientId?: unknown; context?: unknown };
  try {
    body = await request.json();
  } catch {
    return apiError("Invalid JSON body.", 400);
  }

  const image = lastImage(body.messages);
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

  /** Keep a private copy in the `images` bucket. A storage miss must never block the reply. */
  async function archive() {
    if (!image) return null;
    const path = `mira/${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.jpg`;
    const { error } = await db.storage
      .from("images")
      .upload(path, Buffer.from(image.split(",")[1] ?? "", "base64"), { contentType: "image/jpeg" });
    return error ? null : path;
  }

  try {
    const [result, imagePath] = await Promise.all([runMira(scope, { messages, clientId, context, image }), archive()]);
    return Response.json({ ...result, imagePath }, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    if (error instanceof MiraError) return apiError(error.message, error.status);
    return apiError("Mira hit an unexpected error. Nothing was created.", 500);
  }
}
