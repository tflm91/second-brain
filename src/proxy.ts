import { NextResponse, type NextRequest } from "next/server";

import { refreshSession } from "@/lib/supabase/proxy";

const PUBLIC_PATHS = new Set(["/login"]);

/**
 * Refreshes the session and sends visitors to the login page. This is a
 * convenience, not the access check: every page and every server action calls
 * `requireUser()` itself, and RLS protects the data.
 */
export async function proxy(request: NextRequest) {
  const session = await refreshSession(request);

  if (!session.isSignedIn && !PUBLIC_PATHS.has(request.nextUrl.pathname)) {
    return session.applyTo(
      NextResponse.redirect(new URL("/login", request.url)),
    );
  }

  return session.applyTo(NextResponse.next({ request }));
}

export const config = {
  // Everything except build assets, so new routes are covered by default.
  matcher: ["/((?!_next/static|_next/image|favicon\\.ico$).*)"],
};
