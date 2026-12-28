import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/database.types";
import { fail, ok, type Result } from "@/lib/result";

import type { Credentials } from "./schema";

export type SignInErrorCode =
  "invalid_credentials" | "rate_limited" | "unavailable";

export async function signIn(
  supabase: SupabaseClient<Database>,
  credentials: Credentials,
): Promise<Result<null, SignInErrorCode>> {
  const { error } = await supabase.auth.signInWithPassword(credentials);
  if (!error) return ok(null);

  if (error.status === 429) {
    return fail(
      "rate_limited",
      "Zu viele Anmeldeversuche. Bitte warte ein paar Minuten.",
    );
  }
  // No status means the auth server could not be reached.
  if (!error.status || error.status >= 500) {
    return fail(
      "unavailable",
      "Die Anmeldung ist gerade nicht möglich. Bitte versuche es später erneut.",
    );
  }
  // One message for every other reason, so it does not reveal whether an
  // account exists.
  return fail(
    "invalid_credentials",
    "E-Mail-Adresse oder Passwort ist falsch.",
  );
}

/** Ends the session on this device only. */
export async function signOut(
  supabase: SupabaseClient<Database>,
): Promise<void> {
  await supabase.auth.signOut({ scope: "local" });
}
