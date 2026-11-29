import { redirect } from "next/navigation";
import { getSessionUser } from "@meninges/db/server";

export const dynamic = "force-dynamic";

export default async function RootPage() {
  const user = await getSessionUser();
  redirect(user ? "/dashboard" : "/login");
}
