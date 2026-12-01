import { getSupabaseAdmin } from "@meninges/db/server";
import { miraConfigured } from "@/lib/mira";
import { MiraDock } from "./mira-dock";

export async function MiraDockLoader() {
  const db = getSupabaseAdmin();
  if (!db) return <MiraDock clients={[]} configured={false} />;

  const { data } = await db
    .from("clients")
    .select("id, business_name")
    .order("business_name", { ascending: true });

  return <MiraDock clients={data ?? []} configured={miraConfigured()} />;
}
