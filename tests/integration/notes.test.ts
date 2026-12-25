import { randomUUID } from "node:crypto";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  createAdminClient,
  createAnonClient,
  createTestUser,
  type TestUser,
} from "./clients";

const PERMISSION_DENIED = "42501"; // also raised for RLS violations on write
const CHECK_VIOLATION = "23514";

const admin = createAdminClient();
const anon = createAnonClient();
let alice: TestUser;
let bob: TestUser;

beforeAll(async () => {
  alice = await createTestUser(admin);
  bob = await createTestUser(admin);
});

afterAll(async () => {
  for (const user of [alice, bob]) {
    if (user) await admin.auth.admin.deleteUser(user.id);
  }
});

async function createNote(
  user: TestUser,
  values: { title?: string; content?: string } = {},
) {
  const { data, error } = await user.client
    .from("notes")
    .insert({ user_id: user.id, title: "Title", content: "Content", ...values })
    .select()
    .single();
  if (error) throw error;
  return data;
}

/** The stored row, regardless of RLS. */
async function stored(id: string) {
  const { data, error } = await admin
    .from("notes")
    .select()
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

describe("owner", () => {
  it("can create, read, update and delete a note", async () => {
    const note = await createNote(alice);
    expect(note).toMatchObject({
      user_id: alice.id,
      version: 1,
      is_pinned: false,
      archived_at: null,
      deleted_at: null,
    });

    const read = await alice.client.from("notes").select().eq("id", note.id);
    expect(read.data).toEqual([note]);

    const updated = await alice.client
      .from("notes")
      .update({ title: "Changed" })
      .eq("id", note.id)
      .select()
      .single();
    expect(updated.data?.title).toBe("Changed");

    const deleted = await alice.client.from("notes").delete().eq("id", note.id);
    expect(deleted.error).toBeNull();
    expect(await stored(note.id)).toBeNull();
  });
});

describe("another user", () => {
  it("cannot read the note", async () => {
    const note = await createNote(alice);
    const byId = await bob.client.from("notes").select().eq("id", note.id);
    expect(byId.error).toBeNull();
    expect(byId.data).toEqual([]);

    const own = await createNote(bob);
    const all = await bob.client.from("notes").select();
    expect(all.data?.map((row) => row.id)).toEqual([own.id]);
  });

  it("cannot change the note", async () => {
    const note = await createNote(alice);
    const { data, error } = await bob.client
      .from("notes")
      .update({ title: "Hijacked" })
      .eq("id", note.id)
      .select();
    expect(error).toBeNull();
    expect(data).toEqual([]);
    expect(await stored(note.id)).toEqual(note);
  });

  it("cannot delete the note", async () => {
    const note = await createNote(alice);
    const { data, error } = await bob.client
      .from("notes")
      .delete()
      .eq("id", note.id)
      .select();
    expect(error).toBeNull();
    expect(data).toEqual([]);
    expect(await stored(note.id)).toEqual(note);
  });

  it("cannot create a note in someone else's name", async () => {
    const title = `forged-${randomUUID()}`;
    const { error } = await bob.client
      .from("notes")
      .insert({ user_id: alice.id, title });
    expect(error?.code).toBe(PERMISSION_DENIED);
    expect(error?.message).toContain("row-level security");

    const { data } = await admin.from("notes").select().eq("title", title);
    expect(data).toEqual([]);
  });

  it("cannot receive a note through a changed owner", async () => {
    const note = await createNote(alice);
    const { error } = await alice.client
      .from("notes")
      .update({ user_id: bob.id })
      .eq("id", note.id);
    expect(error?.code).toBe(PERMISSION_DENIED);
    expect(await stored(note.id)).toEqual(note);
  });
});

describe("visitor without a session", () => {
  it("has no access to the table at all", async () => {
    const note = await createNote(alice);
    const results = [
      await anon.from("notes").select(),
      await anon.from("notes").insert({ user_id: alice.id, title: "Anon" }),
      await anon.from("notes").update({ title: "Anon" }).eq("id", note.id),
      await anon.from("notes").delete().eq("id", note.id),
    ];
    for (const { data, error } of results) {
      expect(data).toBeNull();
      expect(error?.code).toBe(PERMISSION_DENIED);
      // Rejected by missing privileges, before RLS is even evaluated.
      expect(error?.message).toContain("permission denied for table");
    }
    expect(await stored(note.id)).toEqual(note);
  });
});

describe("version and updated_at", () => {
  it("change with the title and the content", async () => {
    const note = await createNote(alice);
    for (const [change, version] of [
      [{ title: "New title" }, 2],
      [{ content: "New content" }, 3],
    ] as const) {
      const before = await stored(note.id);
      await alice.client.from("notes").update(change).eq("id", note.id);
      const after = await stored(note.id);
      expect(after?.version).toBe(version);
      expect(Date.parse(after!.updated_at)).toBeGreaterThan(
        Date.parse(before!.updated_at),
      );
    }
    expect((await stored(note.id))?.created_at).toBe(note.created_at);
  });

  it("stay the same when nothing is edited", async () => {
    const note = await createNote(alice);
    const now = new Date().toISOString();
    for (const change of [
      { is_pinned: true },
      { archived_at: now },
      { deleted_at: now },
      { title: note.title, content: note.content },
    ]) {
      const { error } = await alice.client
        .from("notes")
        .update(change)
        .eq("id", note.id);
      expect(error).toBeNull();
    }
    expect(await stored(note.id)).toMatchObject({
      is_pinned: true,
      version: note.version,
      updated_at: note.updated_at,
    });
  });

  it("cannot be set by the user", async () => {
    const note = await createNote(alice);
    for (const change of [
      { version: 99 },
      { updated_at: "2000-01-01T00:00:00Z" },
      { created_at: "2000-01-01T00:00:00Z" },
    ]) {
      const { error } = await alice.client
        .from("notes")
        .update(change)
        .eq("id", note.id);
      expect(error?.code).toBe(PERMISSION_DENIED);
    }
    expect(await stored(note.id)).toEqual(note);
  });
});

describe("constraints", () => {
  it("limit the title to 300 characters", async () => {
    const title = "ä".repeat(300);
    expect((await createNote(alice, { title })).title).toBe(title);

    const { error } = await alice.client
      .from("notes")
      .insert({ user_id: alice.id, title: `${title}x` });
    expect(error?.code).toBe(CHECK_VIOLATION);
  });

  it("limit the content to 256 KB in bytes, not characters", async () => {
    // "ä" takes two bytes in UTF-8.
    const content = "ä".repeat(131_072);
    const note = await createNote(alice, { content });
    expect(note.content).toHaveLength(131_072);

    const { error } = await alice.client
      .from("notes")
      .insert({ user_id: alice.id, content: `${content}x` });
    expect(error?.code).toBe(CHECK_VIOLATION);
  });

  it("derive the excerpt from the first 200 characters", async () => {
    const note = await createNote(alice, { content: "ü".repeat(250) });
    expect(note.excerpt).toBe("ü".repeat(200));
  });
});

describe("accounts", () => {
  it("cannot be created by visitors", async () => {
    const { data, error } = await anon.auth.signUp({
      email: `signup-${randomUUID()}@example.test`,
      password: randomUUID(),
    });
    expect(error?.code).toBe("signup_disabled");
    expect(data.user).toBeNull();
  });

  it("need a password of at least 12 characters", async () => {
    const { error } = await alice.client.auth.updateUser({
      password: "elevenchars",
    });
    expect(error?.code).toBe("weak_password");
  });

  it("take their notes with them when deleted", async () => {
    const user = await createTestUser(admin);
    const note = await createNote(user);
    const { error } = await admin.auth.admin.deleteUser(user.id);
    expect(error).toBeNull();
    expect(await stored(note.id)).toBeNull();
  });
});
