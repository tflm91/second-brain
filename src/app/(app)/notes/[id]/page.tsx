import type { Metadata } from "next";
import { notFound } from "next/navigation";

import {
  deleteOpenNoteAction,
  updateNoteAction,
} from "@/features/notes/actions";
import { NoteEditor } from "@/features/notes/components/note-editor";
import { getNoteById } from "@/features/notes/queries";
import { displayTitle } from "@/features/notes/title";
import { requireUser } from "@/lib/auth";

type Props = PageProps<"/notes/[id]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const result = await getNoteById((await params).id);
  const title =
    result.ok && !result.data.deleted_at
      ? displayTitle(result.data.title)
      : "Notiz";
  return { title: `${title} – Second Brain` };
}

export default async function NotePage({ params }: Props) {
  await requireUser();

  const result = await getNoteById((await params).id);
  if (!result.ok) {
    if (result.error.code === "not_found") notFound();
    throw new Error(`Loading the note failed: ${result.error.code}`);
  }
  const note = result.data;
  // Notes in the trash cannot be edited. WP10 adds a page for them.
  if (note.deleted_at) notFound();

  return (
    <NoteEditor
      key={note.id}
      note={note}
      saveAction={updateNoteAction}
      deleteAction={deleteOpenNoteAction}
    />
  );
}
