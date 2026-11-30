import { redirect } from "next/navigation";
import { getSessionUser } from "@meninges/db/server";

export const dynamic = "force-dynamic";

/** The client app is a portal, not a marketing site: sign in, or go to the dashboard. */
export default async function RootPage() {
  const user = await getSessionUser();
  redirect(user ? "/dashboard" : "/auth/login");
}
