import type { CookieOptionsWithName } from "@supabase/ssr";

/**
 * The session is only ever read on the server. HttpOnly keeps the tokens out
 * of reach of scripts, which is why there is no browser client (ADR-0015).
 */
export const sessionCookieOptions: CookieOptionsWithName = {
  httpOnly: true,
  // Browsers accept Secure cookies on http://localhost as well.
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
};
