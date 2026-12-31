import "server-only";

import { cache } from "react";
import type { z } from "zod";

import { requireUser } from "@/lib/auth";
import { fail } from "@/lib/result";
import { createClient } from "@/lib/supabase/server";

import { listNotesSchema, noteIdSchema } from "./schema";
import { getNote, listNotes } from "./service";

// Reads for Server Components. The input comes from the URL, so it is
// validated here as well.

/** Cached per request: a page needs the note for its title and its content. */
export const getNoteById = cache(async (id: string) => {
  await requireUser();
  const parsed = noteIdSchema.safeParse({ id });
  if (!parsed.success) {
    return fail("not_found", "Die Notiz wurde nicht gefunden.");
  }
  return getNote(await createClient(), parsed.data.id);
});

export async function getNotePage(input: z.input<typeof listNotesSchema> = {}) {
  await requireUser();
  const parsed = listNotesSchema.safeParse(input);
  if (!parsed.success) {
    return fail("not_found", "Diese Seite gibt es nicht.");
  }
  return listNotes(await createClient(), parsed.data);
}
