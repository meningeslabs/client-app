import { handleSarvamWebhook } from "@meninges/db/sarvam-webhook";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Kept so an existing Sarvam deployment pointed at app.meninges.com keeps
 * working. New deployments should use admin.meninges.com/api/webhooks/sarvam.
 */
export async function POST(request: Request) {
  return handleSarvamWebhook(request);
}
