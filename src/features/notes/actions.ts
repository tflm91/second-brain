"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { z } from "zod";

import { requireUser, type User } from "@/lib/auth";
import { fail, type Result } from "@/lib/result";
import { createClient } from "@/lib/supabase/server";

import {
  archiveNoteSchema,
  createNoteSchema,
  noteIdSchema,
  pinNoteSchema,
  updateNoteSchema,
} from "./schema";
import {
  createNote,
  hardDeleteNote,
  restoreNote,
  setNoteArchived,
  setNotePinned,
  softDeleteNote,
  updateNote,
  type NoteErrorCode,
} from "./service";

type Client = Awaited<ReturnType<typeof createClient>>;
type ActionResult<T> = Result<T, NoteErrorCode | "invalid_input">;

/**
 * The sequence every action follows. Actions are public endpoints: the types
 * of their parameters are not enforced at runtime, hence the validation.
 */
async function run<Schema extends z.ZodType, T>(
  schema: Schema,
  input: unknown,
  operation: (
    supabase: Client,
    data: z.output<Schema>,
    user: User,
  ) => Promise<Result<T, NoteErrorCode>>,
): Promise<ActionResult<T>> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return fail(
      "invalid_input",
      parsed.error.issues[0]?.message ?? "Die Eingabe ist ungültig.",
    );
  }

  const user = await requireUser();
  const result = await operation(await createClient(), parsed.data, user);
  // All signed-in pages. With a type, the path must include the route group.
  if (result.ok) revalidatePath("/(app)", "layout");
  return result;
}

export async function createNoteAction(
  input: z.input<typeof createNoteSchema> = {},
) {
  return run(createNoteSchema, input, (supabase, data, user) =>
    createNote(supabase, user.id, data),
  );
}

export async function updateNoteAction(
  input: z.input<typeof updateNoteSchema>,
) {
  return run(updateNoteSchema, input, updateNote);
}

export async function pinNoteAction(input: z.input<typeof pinNoteSchema>) {
  return run(pinNoteSchema, input, (supabase, { id, pinned }) =>
    setNotePinned(supabase, id, pinned),
  );
}

export async function archiveNoteAction(
  input: z.input<typeof archiveNoteSchema>,
) {
  return run(archiveNoteSchema, input, (supabase, { id, archived }) =>
    setNoteArchived(supabase, id, archived),
  );
}

export async function softDeleteNoteAction(
  input: z.input<typeof noteIdSchema>,
) {
  return run(noteIdSchema, input, (supabase, { id }) =>
    softDeleteNote(supabase, id),
  );
}

/**
 * Moves the note on the current page to the trash and leaves the page. The
 * redirect is part of the action, because the refreshed page would otherwise
 * briefly report the note as missing.
 */
export async function deleteOpenNoteAction(
  input: z.input<typeof noteIdSchema>,
) {
  const result = await softDeleteNoteAction(input);
  if (result.ok) redirect("/notes", "replace");
  return result;
}

export async function restoreNoteAction(input: z.input<typeof noteIdSchema>) {
  return run(noteIdSchema, input, (supabase, { id }) =>
    restoreNote(supabase, id),
  );
}

export async function hardDeleteNoteAction(
  input: z.input<typeof noteIdSchema>,
) {
  return run(noteIdSchema, input, (supabase, { id }) =>
    hardDeleteNote(supabase, id),
  );
}
