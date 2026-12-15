import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

import { safeNextPath } from "@/lib/auth-redirect";

const PROTECTED_PREFIXES = ["/espace-candidat", "/espace-recruteur", "/admin"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  if (!isProtected) {
    return NextResponse.next();
  }

  const sessionCookie = getSessionCookie(request);
  if (sessionCookie) {
    return NextResponse.next();
  }

  const loginUrl = request.nextUrl.clone();
  loginUrl.pathname = "/connexion";
  loginUrl.search = "";
  const next = safeNextPath(`${pathname}${request.nextUrl.search}`);
  if (next) {
    loginUrl.searchParams.set("next", next);
  }
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/espace-candidat/:path*", "/espace-recruteur/:path*", "/admin/:path*"],
};
