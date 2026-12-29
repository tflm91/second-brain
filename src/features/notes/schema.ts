import { z } from "zod";

// The limits mirror the check constraints of the "notes" table.
export const MAX_TITLE_CHARACTERS = 300;
export const MAX_CONTENT_BYTES = 256 * 1024;

/** Postgres cannot store NUL characters or incomplete surrogate pairs. */
const text = z
  .string()
  .refine((value) => !value.includes("\0") && value.isWellFormed(), {
    error: "Der Text enthält ungültige Zeichen.",
    abort: true,
  });

const title = text.refine(
  // Counts code points like Postgres does, so an emoji is one character.
  (value) => Array.from(value).length <= MAX_TITLE_CHARACTERS,
  `Der Titel darf höchstens ${MAX_TITLE_CHARACTERS} Zeichen lang sein.`,
);

const content = text.refine(
  (value) => new TextEncoder().encode(value).length <= MAX_CONTENT_BYTES,
  "Die Notiz ist zu groß. Erlaubt sind höchstens 256 KB.",
);

const id = z.uuid("Die Notiz-ID ist ungültig.");

export const noteIdSchema = z.object({ id });

export const createNoteSchema = z.object({
  title: title.default(""),
  content: content.default(""),
});

export const updateNoteSchema = z.object({
  id,
  /** The version the edit is based on. */
  version: z.int().positive(),
  title,
  content,
});

export const pinNoteSchema = z.object({ id, pinned: z.boolean() });

export const archiveNoteSchema = z.object({ id, archived: z.boolean() });

export const listNotesSchema = z.object({
  view: z.enum(["active", "archived", "trash"]).default("active"),
  page: z.int().positive().max(100_000).default(1),
});

export type CreateNoteInput = z.output<typeof createNoteSchema>;
export type UpdateNoteInput = z.output<typeof updateNoteSchema>;
export type ListNotesInput = z.output<typeof listNotesSchema>;
