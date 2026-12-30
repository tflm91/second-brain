import type { PostgrestError, SupabaseClient } from "@supabase/supabase-js";

import type { Database, Tables } from "@/lib/database.types";
import { fail, ok, type Result } from "@/lib/result";

import type {
  CreateNoteInput,
  ListNotesInput,
  UpdateNoteInput,
} from "./schema";

// Every function acts as the user behind the given client. RLS limits all
// queries to that user's notes, so notes of others look like missing ones.

type Client = SupabaseClient<Database>;

export type Note = Omit<Tables<"notes">, "user_id" | "excerpt">;
export type NoteListItem = Omit<
  Tables<"notes">,
  "user_id" | "content" | "version" | "created_at"
>;
export type NotePage = { notes: NoteListItem[]; hasMore: boolean };

export type NoteErrorCode = "not_found" | "conflict" | "unavailable";
type NoteResult<T> = Result<T, NoteErrorCode>;

export const NOTES_PER_PAGE = 50;

const NOTE_COLUMNS =
  "id, title, content, is_pinned, archived_at, deleted_at, version, created_at, updated_at";
// Without the content, which can be up to 256 KB per note.
const LIST_COLUMNS =
  "id, title, excerpt, is_pinned, archived_at, deleted_at, updated_at";

const notFound = () =>
  fail("not_found", "Die Notiz wurde nicht gefunden oder bereits gelöscht.");

function unavailable(error: PostgrestError) {
  // Only the code: message and details can contain parts of the note.
  console.error("Notes query failed", { code: error.code });
  return fail(
    "unavailable",
    "Das hat nicht geklappt. Bitte versuche es später erneut.",
  );
}

export async function createNote(
  supabase: Client,
  userId: string,
  { title, content }: CreateNoteInput,
): Promise<NoteResult<Note>> {
  const { data, error } = await supabase
    .from("notes")
    .insert({ user_id: userId, title, content })
    .select(NOTE_COLUMNS)
    .single();
  return error ? unavailable(error) : ok(data);
}

/** Also returns archived notes and notes in the trash. */
export async function getNote(
  supabase: Client,
  id: string,
): Promise<NoteResult<Note>> {
  const { data, error } = await supabase
    .from("notes")
    .select(NOTE_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error) return unavailable(error);
  return data ? ok(data) : notFound();
}

/**
 * One page of notes. The trash is sorted by deletion date, the other views by
 * last edit with pinned notes first.
 */
export async function listNotes(
  supabase: Client,
  { view, page }: ListNotesInput,
): Promise<NoteResult<NotePage>> {
  let query = supabase.from("notes").select(LIST_COLUMNS);
  if (view === "trash") {
    query = query
      .not("deleted_at", "is", null)
      .order("deleted_at", { ascending: false });
  } else {
    query = query.is("deleted_at", null);
    query =
      view === "archived"
        ? query.not("archived_at", "is", null)
        : query.is("archived_at", null);
    query = query
      .order("is_pinned", { ascending: false })
      .order("updated_at", { ascending: false });
  }

  const from = (page - 1) * NOTES_PER_PAGE;
  const { data, error } = await query
    // Tie-breaker, so equal timestamps cannot shift notes between pages.
    .order("id")
    // One more than needed, to know whether there is a next page.
    .range(from, from + NOTES_PER_PAGE);
  if (error) return unavailable(error);

  return ok({
    notes: data.slice(0, NOTES_PER_PAGE),
    hasMore: data.length > NOTES_PER_PAGE,
  });
}

/**
 * Saves an edit only if the note is still at the version the edit is based on.
 * The database increases the version, but not if nothing has changed.
 */
export async function updateNote(
  supabase: Client,
  { id, version, title, content }: UpdateNoteInput,
): Promise<NoteResult<Note>> {
  const { data, error } = await supabase
    .from("notes")
    .update({ title, content })
    .eq("id", id)
    .eq("version", version)
    .is("deleted_at", null)
    .select(NOTE_COLUMNS)
    .maybeSingle();
  if (error) return unavailable(error);
  if (data) return ok(data);

  // Nothing was updated: find out why.
  const current = await getNote(supabase, id);
  if (!current.ok) return current;
  if (current.data.deleted_at) return notFound();
  return fail(
    "conflict",
    "Die Notiz wurde inzwischen an anderer Stelle geändert.",
  );
}

type StateChange = Partial<
  Pick<Tables<"notes">, "is_pinned" | "archived_at" | "deleted_at">
>;

/** Changes the state of a note that is, or is not, in the trash. */
async function changeState(
  supabase: Client,
  id: string,
  change: StateChange,
  { inTrash }: { inTrash: boolean },
): Promise<NoteResult<null>> {
  const query = supabase.from("notes").update(change).eq("id", id);
  const { data, error } = await (
    inTrash ? query.not("deleted_at", "is", null) : query.is("deleted_at", null)
  )
    .select("id")
    .maybeSingle();
  if (error) return unavailable(error);
  return data ? ok(null) : notFound();
}

export function setNotePinned(supabase: Client, id: string, pinned: boolean) {
  return changeState(supabase, id, { is_pinned: pinned }, { inTrash: false });
}

export function setNoteArchived(
  supabase: Client,
  id: string,
  archived: boolean,
) {
  const archived_at = archived ? new Date().toISOString() : null;
  return changeState(supabase, id, { archived_at }, { inTrash: false });
}

/** Moves a note to the trash. */
export function softDeleteNote(supabase: Client, id: string) {
  const deleted_at = new Date().toISOString();
  return changeState(supabase, id, { deleted_at }, { inTrash: false });
}

/** Takes a note out of the trash. It stays pinned or archived if it was. */
export function restoreNote(supabase: Client, id: string) {
  return changeState(supabase, id, { deleted_at: null }, { inTrash: true });
}

/** Deletes a note for good. Only works for notes in the trash. */
export async function hardDeleteNote(
  supabase: Client,
  id: string,
): Promise<NoteResult<null>> {
  const { data, error } = await supabase
    .from("notes")
    .delete()
    .eq("id", id)
    .not("deleted_at", "is", null)
    .select("id")
    .maybeSingle();
  if (error) return unavailable(error);
  return data ? ok(null) : notFound();
}
