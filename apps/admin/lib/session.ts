import { redirect } from "next/navigation";
import { requireAdmin } from "@meninges/db/server";

/** Server-side admin guard. Every admin page and action re-checks this. */
export async function requireAdminSession() {
  const session = await requireAdmin();
  if (!session) redirect("/login?error=unauthorized");
  return session;
}
