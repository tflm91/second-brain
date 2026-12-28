import { createServerClient, type SetAllCookies } from "@supabase/ssr";
import type { NextRequest, NextResponse } from "next/server";

import { getEnv } from "@/lib/env";

import { sessionCookieOptions } from "./cookie-options";

type CookiesToSet = Parameters<SetAllCookies>[0];

/**
 * Verifies the session of a request and refreshes it if it has expired.
 *
 * Refreshed cookies are written to `request` right away, so the page rendered
 * for this request sees them. `applyTo` hands them to the browser and must be
 * called on whatever response is sent, otherwise the user is signed out.
 */
export async function refreshSession(request: NextRequest) {
  const env = getEnv();
  const cookiesToSet: CookiesToSet = [];
  const responseHeaders = new Map<string, string>();

  const supabase = createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookieOptions: sessionCookieOptions,
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookies, headers) {
          for (const cookie of cookies) {
            request.cookies.set(cookie.name, cookie.value);
            cookiesToSet.push(cookie);
          }
          // Keeps caches from storing a response that carries a session.
          for (const [name, value] of Object.entries(headers)) {
            responseHeaders.set(name, value);
          }
        },
      },
    },
  );

  const { data } = await supabase.auth.getClaims();

  return {
    isSignedIn: Boolean(data?.claims),
    applyTo<T extends NextResponse>(response: T): T {
      for (const { name, value, options } of cookiesToSet) {
        response.cookies.set(name, value, options);
      }
      for (const [name, value] of responseHeaders) {
        response.headers.set(name, value);
      }
      return response;
    },
  };
}
