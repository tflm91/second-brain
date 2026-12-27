import { randomUUID } from "node:crypto";

import { createClient } from "@supabase/supabase-js";

import { getLocalSupabase } from "../../scripts/local-supabase";

/** Creates a throwaway user for this run and removes it afterwards. */
export default async function globalSetup() {
  // The secret key stays in this process: it is passed neither to the app nor
  // to the tests.
  const { url, secretKey } = getLocalSupabase();
  const admin = createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const email = `e2e-${randomUUID()}@example.test`;
  const password = randomUUID();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error) throw error;

  process.env.E2E_EMAIL = email;
  process.env.E2E_PASSWORD = password;

  return async () => {
    await admin.auth.admin.deleteUser(data.user.id);
  };
}
