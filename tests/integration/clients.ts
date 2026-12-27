import { randomUUID } from "node:crypto";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { inject } from "vitest";

import type { Database } from "@/lib/database.types";

export type Client = SupabaseClient<Database>;
export type TestUser = {
  id: string;
  email: string;
  password: string;
  client: Client;
};

function connect(key: string): Client {
  return createClient<Database>(inject("supabase").url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Bypasses RLS. Only for preparing data and checking the actual state. */
export const createAdminClient = () => connect(inject("supabase").secretKey);

/** Not signed in, like any visitor who knows the publishable key. */
export const createAnonClient = () =>
  connect(inject("supabase").publishableKey);

/** Creates a throwaway user and signs in the way the app does. */
export async function createTestUser(admin: Client): Promise<TestUser> {
  const email = `test-${randomUUID()}@example.test`;
  const password = randomUUID();

  const created = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (created.error) throw created.error;

  const client = createAnonClient();
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;

  return { id: created.data.user.id, email, password, client };
}
