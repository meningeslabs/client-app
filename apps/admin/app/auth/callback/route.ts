import { NextResponse } from "next/server";
import { getSupabaseServer, getSupabaseAdmin } from "@meninges/db/server";
import { safeNextPath } from "@/lib/safe-next";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = safeNextPath(url.searchParams.get("next"));
  if (!code) return NextResponse.redirect(new URL("/login?error=missing_code", url.origin));

  const supabase = await getSupabaseServer();
  if (!supabase) return NextResponse.redirect(new URL("/login?error=not_configured", url.origin));

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) {
    return NextResponse.redirect(new URL("/login?error=exchange_failed", url.origin));
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    await supabase.auth.signOut();
    return NextResponse.redirect(new URL("/login?error=not_configured", url.origin));
  }

  const { data: adminRow } = await admin
    .from("admin_users")
    .select("id")
    .eq("id", data.user.id)
    .maybeSingle();

  if (!adminRow) {
    await supabase.auth.signOut();
    return NextResponse.redirect(new URL("/login?error=unauthorized", url.origin));
  }

  return NextResponse.redirect(new URL(next, url.origin));
}
