import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

    // 1. Allow public auth endpoints, service worker, PDF.js worker, and web app manifest
    if (
      pathname.startsWith("/api/auth/") ||
      pathname === "/sw.js" ||
      pathname === "/pdf.worker.min.mjs" ||
      pathname === "/manifest.webmanifest" ||
      pathname === "/manifest.json"
    ) {
      return NextResponse.next();
    }

    const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    const { valid } = await verifySessionToken(token);

    // 2. Login page handling
    if (pathname === "/login") {
      if (valid) {
        // If user is already authenticated, redirect away from login page to dashboard
        const redirectUrl = new URL("/", request.url);
        return NextResponse.redirect(redirectUrl);
      }
      return NextResponse.next();
    }

    // 3. Protected routes: redirect to login if session is invalid
    if (!valid) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json(
          { error: "Unauthorized. Please log in to continue." },
          { status: 401 }
        );
      }

      const loginUrl = new URL("/login", request.url);
      if (pathname !== "/") {
        loginUrl.searchParams.set("from", pathname);
      }
      return NextResponse.redirect(loginUrl);
    }

    return NextResponse.next();
  }

  export const config = {
    matcher: [
      /*
       * Match all request paths except for the ones starting with:
       * - _next/static (static files)
       * - _next/image (image optimization files)
       * - favicon.ico, sw.js, manifest.json, manifest.webmanifest
       * - static images and assets
       */
      "/((?!_next/static|_next/image|favicon\\.ico|sw\\.js|pdf\\.worker\\.min\\.mjs|manifest\\.webmanifest|manifest\\.json|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|webmanifest|json|mjs)$).*)",
    ],
  };

