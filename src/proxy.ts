import { NextResponse, type NextRequest } from "next/server";

/*
 * Fast, cookie-presence gate for protected areas. The real session validation
 * (database lookup, role checks) happens in layouts, pages and server actions.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/api/admin")) {
    if (!request.cookies.has("admin_session")) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.next();
  }

  if (pathname.startsWith("/admin") && pathname !== "/admin/login" && !request.cookies.has("admin_session")) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }

  if (pathname === "/account" && !request.cookies.has("member_session")) {
    return NextResponse.redirect(new URL("/account/login?next=/account", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*", "/account"],
};
