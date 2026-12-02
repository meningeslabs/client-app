import { NextResponse, type NextRequest } from "next/server";
import { refreshSession } from "@meninges/db/middleware";

const protectedPrefixes = ["/dashboard", "/offers", "/contracts", "/clients", "/calls"];

export async function middleware(request: NextRequest) {
  const { response, user } = await refreshSession(request);
  const { pathname, search } = request.nextUrl;
  const isProtected = protectedPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  if (isProtected && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    url.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  // login/auth are public: keeping them out of middleware lets the CDN serve
  // them instead of paying a serverless cold start before the form renders.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icons|assets|brand|login|auth).*)"],
};
