import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { User } from "@supabase/supabase-js";

/**
 * Refreshes the Supabase session on every matched request and returns the
 * current user. Route guards remain the responsibility of each application.
 */
export async function refreshSession(request: NextRequest): Promise<{
  response: NextResponse;
  user: User | null;
}> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return { response: NextResponse.next({ request }), user: null };
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  // getSession() reads the JWT from cookies and only calls the network when the
  // token actually needs refreshing. Real authorization is enforced by
  // requireWorkspace/requireAdmin and RLS, so no round trip is lost here.
  // shortcut: middleware trusts the cookie's signature-free payload for the
  // redirect decision; re-check with getUser() if middleware ever becomes the
  // sole authorization layer.
  const { data } = await supabase.auth.getSession();
  return { response, user: data.session?.user ?? null };
}
