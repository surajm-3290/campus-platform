import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

// Coarse-grained gate: is the visitor logged in at all, and are they
// hitting a route reserved for a role tier. Fine-grained checks (specific
// role arrays per API route) live in each route handler via requireRole(),
// since that's where we have the real session + can return a typed 403.
const ADMIN_ONLY = ["/dashboard/admin"];
const STAFF_ONLY = ["/dashboard/faculty", "/dashboard/coordinator"];

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const isLoggedIn = !!req.auth?.user;
  const role = req.auth?.user?.role;

  const isProtected =
    pathname.startsWith("/dashboard") || pathname.startsWith("/api/");
  const isAuthRoute = pathname.startsWith("/api/auth");

  if (!isProtected || isAuthRoute) return NextResponse.next();

  if (!isLoggedIn) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (ADMIN_ONLY.some((p) => pathname.startsWith(p)) && role !== "ADMIN") {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  if (
    STAFF_ONLY.some((p) => pathname.startsWith(p)) &&
    !["FACULTY", "COORDINATOR", "ADMIN"].includes(role ?? "")
  ) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/dashboard/:path*", "/api/:path*"],
};
