import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { NoteList } from "@/features/notes/components/note-list";
import { getNotePage } from "@/features/notes/queries";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Notizen – Second Brain" };

export default async function NotesPage({ searchParams }: PageProps<"/notes">) {
  await requireUser();
  const page = Number((await searchParams).page ?? 1);

  const result = await getNotePage({ page });
  if (!result.ok) {
    if (result.error.code === "not_found") notFound();
    throw new Error(`Loading the notes failed: ${result.error.code}`);
  }

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Notizen</h1>
      <NoteList {...result.data} page={page} />
    </>
  );
}
