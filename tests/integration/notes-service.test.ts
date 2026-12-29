import { randomUUID } from "node:crypto";

import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { MAX_CONTENT_BYTES } from "@/features/notes/schema";
import {
  createNote,
  getNote,
  hardDeleteNote,
  listNotes,
  NOTES_PER_PAGE,
  restoreNote,
  setNoteArchived,
  setNotePinned,
  softDeleteNote,
  updateNote,
  type Note,
} from "@/features/notes/service";
import type { Database } from "@/lib/database.types";
import type { Result } from "@/lib/result";

import {
  createAdminClient,
  createTestUser,
  type Client,
  type TestUser,
} from "./clients";

const admin = createAdminClient();
let alice: TestUser;
let bob: TestUser;

beforeAll(async () => {
  [alice, bob] = await Promise.all([
    createTestUser(admin),
    createTestUser(admin),
  ]);
});

afterAll(async () => {
  for (const user of [alice, bob]) {
    if (user) await admin.auth.admin.deleteUser(user.id);
  }
});

function unwrap<T>(result: Result<T>): T {
  if (!result.ok) throw new Error(result.error.code);
  return result.data;
}

const add = async (user: TestUser, title = "Title", content = "Content") =>
  unwrap(await createNote(user.client, user.id, { title, content }));

const load = async (user: TestUser, id: string) =>
  unwrap(await getNote(user.client, id));

const failure = (code: string) => ({ ok: false, error: { code } });

describe("createNote and getNote", () => {
  it("store and return a note", async () => {
    const note = await add(alice, "Größe 🧠", "# Inhalt\n");
    expect(note).toMatchObject({
      title: "Größe 🧠",
      content: "# Inhalt\n",
      version: 1,
      is_pinned: false,
      archived_at: null,
      deleted_at: null,
    });
    expect(await load(alice, note.id)).toEqual(note);
  });

  it("report an unknown note as not found", async () => {
    expect(await getNote(alice.client, randomUUID())).toMatchObject(
      failure("not_found"),
    );
  });

  it("agree with the schema on the maximum size", async () => {
    const content = "ä".repeat(MAX_CONTENT_BYTES / 2);
    const note = await add(alice, "🧠".repeat(300), content);
    expect(note.content).toBe(content);
  });
});

describe("updateNote", () => {
  it("saves consecutive edits", async () => {
    const note = await add(alice);
    const second = unwrap(
      await updateNote(alice.client, { ...note, title: "Second" }),
    );
    expect(second).toMatchObject({ title: "Second", version: 2 });

    const third = unwrap(
      await updateNote(alice.client, { ...second, content: "Third" }),
    );
    expect(third).toMatchObject({
      title: "Second",
      content: "Third",
      version: 3,
    });
  });

  it("reports a conflict and keeps the other edit", async () => {
    const note = await add(alice);
    const saved = unwrap(
      await updateNote(alice.client, { ...note, content: "First tab" }),
    );
    expect(
      await updateNote(alice.client, { ...note, content: "Second tab" }),
    ).toMatchObject(failure("conflict"));
    expect(await load(alice, note.id)).toEqual(saved);
  });

  it("lets only one of several simultaneous edits win", async () => {
    const note = await add(alice);
    const results = await Promise.all(
      [1, 2, 3, 4, 5].map((n) =>
        updateNote(alice.client, { ...note, content: `Edit ${n}` }),
      ),
    );
    const winners = results.filter((result) => result.ok);
    expect(winners).toHaveLength(1);
    for (const result of results) {
      if (!result.ok) expect(result.error.code).toBe("conflict");
    }
    expect(await load(alice, note.id)).toEqual(winners[0]?.data);
  });

  it("is not disturbed by pinning in the meantime", async () => {
    const note = await add(alice);
    unwrap(await setNotePinned(alice.client, note.id, true));
    expect(
      unwrap(await updateNote(alice.client, { ...note, title: "Edited" })),
    ).toMatchObject({ title: "Edited", is_pinned: true });
  });

  it("does not find missing notes or notes in the trash", async () => {
    const note = await add(alice);
    expect(
      await updateNote(alice.client, { ...note, id: randomUUID() }),
    ).toMatchObject(failure("not_found"));

    unwrap(await softDeleteNote(alice.client, note.id));
    expect(
      await updateNote(alice.client, { ...note, title: "Edited" }),
    ).toMatchObject(failure("not_found"));
    expect((await load(alice, note.id)).title).toBe(note.title);
  });
});

describe("state changes", () => {
  it("pin and unpin a note", async () => {
    const { id } = await add(alice);
    unwrap(await setNotePinned(alice.client, id, true));
    expect((await load(alice, id)).is_pinned).toBe(true);
    unwrap(await setNotePinned(alice.client, id, false));
    expect((await load(alice, id)).is_pinned).toBe(false);
  });

  it("archive and unarchive a note", async () => {
    const { id } = await add(alice);
    unwrap(await setNoteArchived(alice.client, id, true));
    expect((await load(alice, id)).archived_at).not.toBeNull();
    unwrap(await setNoteArchived(alice.client, id, false));
    expect((await load(alice, id)).archived_at).toBeNull();
  });

  it("restore a note from the trash exactly as it was", async () => {
    const { id } = await add(alice);
    unwrap(await setNotePinned(alice.client, id, true));
    unwrap(await setNoteArchived(alice.client, id, true));
    const before = await load(alice, id);

    unwrap(await softDeleteNote(alice.client, id));
    expect((await load(alice, id)).deleted_at).not.toBeNull();
    expect(await softDeleteNote(alice.client, id)).toMatchObject(
      failure("not_found"),
    );
    expect(await setNotePinned(alice.client, id, false)).toMatchObject(
      failure("not_found"),
    );

    unwrap(await restoreNote(alice.client, id));
    expect(await load(alice, id)).toEqual(before);
    expect(await restoreNote(alice.client, id)).toMatchObject(
      failure("not_found"),
    );
  });

  it("delete a note for good only from the trash", async () => {
    const { id } = await add(alice);
    expect(await hardDeleteNote(alice.client, id)).toMatchObject(
      failure("not_found"),
    );
    await load(alice, id);

    unwrap(await softDeleteNote(alice.client, id));
    unwrap(await hardDeleteNote(alice.client, id));
    expect(await getNote(alice.client, id)).toMatchObject(failure("not_found"));
  });
});

describe("notes of another user", () => {
  it("look like missing notes to every function", async () => {
    const active = await add(alice);
    const trashed = await add(alice);
    unwrap(await softDeleteNote(alice.client, trashed.id));
    const before = [
      await load(alice, active.id),
      await load(alice, trashed.id),
    ];

    const { client } = bob;
    const attempts: Result<Note | null>[] = [
      await getNote(client, active.id),
      await updateNote(client, { ...active, title: "Hijacked" }),
      await setNotePinned(client, active.id, true),
      await setNoteArchived(client, active.id, true),
      await softDeleteNote(client, active.id),
      await restoreNote(client, trashed.id),
      await hardDeleteNote(client, trashed.id),
    ];
    for (const attempt of attempts) {
      expect(attempt).toMatchObject(failure("not_found"));
    }
    expect([
      await load(alice, active.id),
      await load(alice, trashed.id),
    ]).toEqual(before);
  });

  it("do not appear in any list", async () => {
    for (const view of ["active", "archived", "trash"] as const) {
      expect(unwrap(await listNotes(bob.client, { view, page: 1 }))).toEqual({
        notes: [],
        hasMore: false,
      });
    }
  });
});

describe("listNotes", () => {
  let carol: TestUser;
  const titles = async (view: "active" | "archived" | "trash", page = 1) =>
    unwrap(await listNotes(carol.client, { view, page })).notes.map(
      (note) => note.title,
    );

  beforeAll(async () => {
    carol = await createTestUser(admin);
  });
  afterAll(async () => {
    if (carol) await admin.auth.admin.deleteUser(carol.id);
  });

  it("separates the views and sorts them", async () => {
    const notes = new Map<string, Note>();
    for (const title of ["a", "b", "c", "d", "e", "f", "g"]) {
      notes.set(title, await add(carol, title));
    }
    const id = (title: string) => notes.get(title)!.id;

    // An edit moves a note up, pinning puts it above all others.
    unwrap(
      await updateNote(carol.client, { ...notes.get("a")!, content: "New" }),
    );
    unwrap(await setNotePinned(carol.client, id("b"), true));
    unwrap(await setNoteArchived(carol.client, id("d"), true));
    unwrap(await softDeleteNote(carol.client, id("f")));
    unwrap(await softDeleteNote(carol.client, id("e")));
    // In the trash, being archived no longer matters.
    unwrap(await setNoteArchived(carol.client, id("g"), true));
    unwrap(await softDeleteNote(carol.client, id("g")));

    expect(await titles("active")).toEqual(["b", "a", "c"]);
    expect(await titles("archived")).toEqual(["d"]);
    expect(await titles("trash")).toEqual(["g", "e", "f"]);
  });

  it("returns an excerpt instead of the content", async () => {
    await add(carol, "long", "x".repeat(5000));
    const { notes } = unwrap(
      await listNotes(carol.client, { view: "active", page: 1 }),
    );
    const note = notes.find(({ title }) => title === "long");
    expect(note?.excerpt).toHaveLength(200);
    expect(note).not.toHaveProperty("content");
  });

  it("splits the list into pages without gaps or duplicates", async () => {
    const dave = await createTestUser(admin);
    try {
      // One statement, so all timestamps are equal: the worst case for paging.
      const total = 2 * NOTES_PER_PAGE;
      const { error } = await dave.client.from("notes").insert(
        Array.from({ length: total }, (_, n) => ({
          user_id: dave.id,
          title: String(n),
        })),
      );
      if (error) throw error;

      const pages = [];
      for (const page of [1, 2, 3]) {
        pages.push(
          unwrap(await listNotes(dave.client, { view: "active", page })),
        );
      }
      expect(pages.map(({ notes }) => notes.length)).toEqual([50, 50, 0]);
      expect(pages.map(({ hasMore }) => hasMore)).toEqual([true, false, false]);
      const ids = pages.flatMap(({ notes }) => notes.map((note) => note.id));
      expect(new Set(ids).size).toBe(total);
    } finally {
      await admin.auth.admin.deleteUser(dave.id);
    }
  });
});

describe("failing database", () => {
  it("is reported without internal details", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    // Port 1 is never in use, so the connection is refused.
    const offline: Client = createClient<Database>("http://127.0.0.1:1", "key");
    const result = await createNote(offline, alice.id, {
      title: "Secret title",
      content: "",
    });
    expect(result).toEqual({
      ok: false,
      error: {
        code: "unavailable",
        message: "Das hat nicht geklappt. Bitte versuche es später erneut.",
      },
    });
    expect(JSON.stringify(log.mock.calls)).not.toContain("Secret title");
  });
});
