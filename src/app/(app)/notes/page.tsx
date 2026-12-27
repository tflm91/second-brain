import type { Metadata } from "next";

import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Notizen – Second Brain" };

/** Placeholder until the notes UI arrives in WP5. */
export default async function NotesPage() {
  await requireUser();

  return (
    <main className="flex flex-1 flex-col gap-2 p-6">
      <h1 className="text-2xl font-semibold tracking-tight">Notizen</h1>
      <p className="text-muted-foreground">
        Du bist angemeldet. Hier erscheinen bald deine Notizen.
      </p>
    </main>
  );
}
