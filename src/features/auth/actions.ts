"use server";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

import { credentialsSchema } from "./schema";
import { signIn, signOut } from "./service";

export type LoginState = {
  /** Sent back so the field keeps its value after a failed attempt. */
  email: string;
  message?: string;
};

export async function loginAction(
  _previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "");

  const parsed = credentialsSchema.safeParse({
    email,
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { email, message: parsed.error.issues[0]?.message };
  }

  const result = await signIn(await createClient(), parsed.data);
  if (!result.ok) return { email, message: result.error.message };

  redirect("/notes");
}

/** Needs no `requireUser()`: signing out without a session does nothing. */
export async function logoutAction(): Promise<void> {
  await signOut(await createClient());
  redirect("/login");
}
