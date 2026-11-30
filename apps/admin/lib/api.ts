import { requireAdmin } from "@meninges/db/server";

/**
 * API-route variant of the admin guard. Returns 401/403 JSON instead of
 * redirecting, and never exposes whether the caller is a client user.
 */
export async function apiAdmin() {
  const session = await requireAdmin();
  if (!session) return null;
  return session;
}

export function apiError(message: string, status: number) {
  return Response.json({ error: message }, { status, headers: { "cache-control": "no-store" } });
}
