const ENDPOINT = "https://api.deepseek.com/chat/completions";

export type SignatureCheck = {
  isSignature: boolean | null;
  confidence: string | null;
  note: string | null;
};

/**
 * Server-only check that a photo really shows a handwritten signature.
 * Returns isSignature: null when the provider is unconfigured or unreachable,
 * so a provider outage never blocks a client from signing.
 */
export async function verifySignaturePhoto(dataUrl: string): Promise<SignatureCheck> {
  const key = process.env.DEEPSEEK_API_KEY;
  if (!key) return { isSignature: null, confidence: null, note: "not_configured" };

  try {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: "deepseek-flash",
        temperature: 0,
        max_tokens: 200,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              'You verify signature photographs. Reply with JSON only: {"is_signature": boolean, "confidence": "high"|"medium"|"low", "note": string}. A signature is handwritten pen or ink marks forming a name on paper or a document. Screenshots of text, typed names, photos of objects, selfies, or blank pages are not signatures.',
          },
          {
            role: "user",
            content: [
              { type: "text", text: "Is this a photograph of a handwritten signature?" },
              { type: "image_url", image_url: { url: dataUrl } },
            ],
          },
        ],
      }),
      signal: AbortSignal.timeout(20_000),
    });

    if (!response.ok) return { isSignature: null, confidence: null, note: `http_${response.status}` };

    const payload = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const raw = payload.choices?.[0]?.message?.content ?? "{}";
    const parsed = JSON.parse(raw) as { is_signature?: unknown; confidence?: unknown; note?: unknown };
    return {
      isSignature: typeof parsed.is_signature === "boolean" ? parsed.is_signature : null,
      confidence: typeof parsed.confidence === "string" ? parsed.confidence.slice(0, 20) : null,
      note: typeof parsed.note === "string" ? parsed.note.slice(0, 200) : null,
    };
  } catch {
    return { isSignature: null, confidence: null, note: "unavailable" };
  }
}
