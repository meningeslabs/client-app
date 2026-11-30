import { NextResponse, type NextRequest } from "next/server";
import { refreshSession } from "@meninges/db/middleware";

const protectedPrefixes = ["/dashboard", "/mira", "/offers", "/contracts", "/clients", "/calls"];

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
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icons|assets).*)"],
};
