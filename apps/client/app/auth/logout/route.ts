import { NextResponse } from "next/server";
import { getSupabaseServer } from "@meninges/db/server";

export async function POST(request: Request) {
  const supabase = await getSupabaseServer();
  if (supabase) await supabase.auth.signOut();
  return NextResponse.redirect(new URL("/auth/login", request.url), { status: 303 });
}
