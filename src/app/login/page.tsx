import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { loginAction } from "@/features/auth/actions";
import { LoginForm } from "@/features/auth/components/login-form";
import { getUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Anmelden – Second Brain" };

export default async function LoginPage() {
  if (await getUser()) redirect("/notes");

  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <h1 className="text-2xl font-semibold tracking-tight">
          Second Brain: Anmelden
        </h1>
        <LoginForm action={loginAction} />
      </div>
    </main>
  );
}
