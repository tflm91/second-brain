import { describe, expect, it } from "vitest";

import {
  createNoteSchema,
  listNotesSchema,
  MAX_CONTENT_BYTES,
  noteIdSchema,
  updateNoteSchema,
} from "./schema";

const id = "3f0c1c0e-8a55-4a39-9d0b-0a5c1b8d7e21";
const accepts = (input: unknown) => createNoteSchema.safeParse(input).success;

describe("createNoteSchema", () => {
  it("defaults to an empty note", () => {
    expect(createNoteSchema.parse({})).toEqual({ title: "", content: "" });
  });

  it("does not alter the text", () => {
    const note = { title: "  Title ", content: "\n\tcode\r\n" };
    expect(createNoteSchema.parse(note)).toEqual(note);
  });

  it.each(["a", "ä", "🧠"])("allows 300 times %s in the title", (character) => {
    expect(accepts({ title: character.repeat(300) })).toBe(true);
    expect(accepts({ title: character.repeat(301) })).toBe(false);
  });

  it.each([
    ["a", 1],
    ["ä", 2],
    ["🧠", 4],
  ])("measures the content in bytes: %s takes %i", (character, bytes) => {
    const content = character.repeat(MAX_CONTENT_BYTES / bytes);
    expect(accepts({ content })).toBe(true);
    expect(accepts({ content: `${content}a` })).toBe(false);
  });

  it.each(["a\0b", "\ud83e"])("rejects %j, which cannot be stored", (value) => {
    expect(accepts({ title: value })).toBe(false);
    expect(accepts({ content: value })).toBe(false);
  });

  it("drops fields the user must not set", () => {
    expect(
      createNoteSchema.parse({ title: "A", user_id: id, version: 9 }),
    ).toEqual({ title: "A", content: "" });
  });
});

describe("updateNoteSchema", () => {
  const valid = { id, version: 1, title: "", content: "" };

  it("accepts a complete edit", () => {
    expect(updateNoteSchema.parse(valid)).toEqual(valid);
  });

  it.each([
    { id: "1" },
    { version: 0 },
    { version: 1.5 },
    { version: "1" },
    { title: undefined },
    { content: undefined },
  ])("rejects %o", (change) => {
    expect(updateNoteSchema.safeParse({ ...valid, ...change }).success).toBe(
      false,
    );
  });
});

describe("noteIdSchema", () => {
  it.each(["", "1", `${id}'--`, null])("rejects %j", (value) => {
    expect(noteIdSchema.safeParse({ id: value }).success).toBe(false);
  });
});

describe("listNotesSchema", () => {
  it("defaults to the first page of active notes", () => {
    expect(listNotesSchema.parse({})).toEqual({ view: "active", page: 1 });
  });

  it.each([{ view: "all" }, { page: 0 }, { page: 1.5 }, { page: 1e9 }])(
    "rejects %o",
    (input) => {
      expect(listNotesSchema.safeParse(input).success).toBe(false);
    },
  );
});
