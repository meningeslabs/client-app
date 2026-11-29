import { NextResponse } from "next/server";
import { getSupabaseServer, getSupabaseAdmin } from "@meninges/db/server";
import { safeNextPath } from "@/lib/safe-next";

/**
 * OAuth / magic-link callback. Exchanges the code server-side, then decides
 * between dashboard and onboarding based on real membership records.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = safeNextPath(url.searchParams.get("next"));
  const errorDescription = url.searchParams.get("error_description") ?? url.searchParams.get("error");

  if (errorDescription) {
    return NextResponse.redirect(new URL("/auth/login?error=callback", url.origin));
  }
  if (!code) {
    return NextResponse.redirect(new URL("/auth/login?error=missing_code", url.origin));
  }

  const supabase = await getSupabaseServer();
  if (!supabase) {
    return NextResponse.redirect(new URL("/auth/login?error=not_configured", url.origin));
  }

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) {
    return NextResponse.redirect(new URL("/auth/login?error=exchange_failed", url.origin));
  }

  const { data: membership } = await supabase
    .from("client_members")
    .select("id")
    .eq("user_id", data.user.id)
    .limit(1)
    .maybeSingle();

  if (membership) {
    return NextResponse.redirect(new URL(next, url.origin));
  }

  // A pending invitation or offer may exist for this email but is not yet
  // readable through RLS. Check with the service role only to choose the
  // onboarding destination — no client data is returned.
  const admin = getSupabaseAdmin();
  const email = data.user.email?.toLowerCase();
  if (admin && email) {
    const [{ data: invitation }, { data: offer }] = await Promise.all([
      admin.from("invitations").select("id").eq("email", email).is("accepted_at", null).limit(1).maybeSingle(),
      admin.from("offers").select("id").eq("invited_email", email).is("client_id", null).limit(1).maybeSingle(),
    ]);
    if (offer?.id) {
      return NextResponse.redirect(
        new URL(`/auth/onboarding?offer=${offer.id}`, url.origin),
      );
    }
    if (invitation?.id) {
      return NextResponse.redirect(new URL("/auth/onboarding?invited=1", url.origin));
    }
  }

  return NextResponse.redirect(new URL(`/auth/onboarding?next=${encodeURIComponent(next)}`, url.origin));
}
