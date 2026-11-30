import { handleSarvamWebhook } from "@meninges/db/sarvam-webhook";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Sarvam call webhook. Public by design; authenticity comes from the HMAC. */
export async function POST(request: Request) {
  return handleSarvamWebhook(request);
}
