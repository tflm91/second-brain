// Creates two test users with sample notes in the local Supabase.
// Usage: npm run db:seed (safe to run repeatedly)
import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";

import { createClient } from "@supabase/supabase-js";

import type { Database } from "../src/lib/database.types.ts";
import { getLocalSupabase } from "./local-supabase.ts";

const USERS = [
  { email: "alice@example.test", passwordVariable: "SEED_ALICE_PASSWORD" },
  { email: "bob@example.test", passwordVariable: "SEED_BOB_PASSWORD" },
];

const NOTES = [
  {
    title: "Willkommen",
    content: "# Willkommen\n\nDies ist eine **Beispielnotiz** in Markdown.",
    is_pinned: true,
  },
  {
    title: "Codebeispiel",
    content: '```ts\nconst greeting = "Hallo";\n```',
    is_pinned: false,
  },
];

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const { url, secretKey } = getLocalSupabase();
const admin = createClient<Database>(url, secretKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const { data: existing, error: listError } = await admin.auth.admin.listUsers({
  perPage: 1000,
});
if (listError) throw listError;

for (const { email, passwordVariable } of USERS) {
  const configured = process.env[passwordVariable];
  const password = configured || randomBytes(18).toString("base64url");

  const known = existing.users.find((user) => user.email === email);
  const { data, error } = known
    ? await admin.auth.admin.updateUserById(known.id, { password })
    : await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });
  if (error) throw error;
  const userId = data.user.id;

  const { count, error: countError } = await admin
    .from("notes")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);
  if (countError) throw countError;

  if (count === 0) {
    const { error: insertError } = await admin
      .from("notes")
      .insert(NOTES.map((note) => ({ ...note, user_id: userId })));
    if (insertError) throw insertError;
  }

  // A random password is shown once; a configured one is never printed.
  const source = configured
    ? `password from ${passwordVariable}`
    : `new random password: ${password}`;
  process.stdout.write(`${email} (${source})\n`);
}
