import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { createClient } from "@/lib/supabase/server";

export type User = { id: string; email: string };

/**
 * The signed-in user, or null. `getClaims()` verifies the token's signature;
 * `getSession()` would trust whatever the cookie contains.
 */
export const getUser = cache(async (): Promise<User | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) return null;
  return { id: data.claims.sub, email: data.claims.email ?? "" };
});

/**
 * Must be called by every protected page and every server action. Layouts are
 * not enough, because they do not run again on client-side navigation.
 */
export async function requireUser(): Promise<User> {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}
