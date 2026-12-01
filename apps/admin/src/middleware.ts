import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // The login page is available under /admin/login.
  const isLoginPage =
    pathname === "/login" ||
    pathname === "/admin/login";

  const token = request.cookies.get("atlas_auth")?.value;

  if (isLoginPage) {
    return NextResponse.next();
  }

  if (!token) {
    const url = new URL("/admin/login", request.url);
    url.searchParams.set("redirect", pathname);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
