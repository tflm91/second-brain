import { randomUUID } from "node:crypto";

import { revalidatePath } from "next/cache";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import * as actions from "@/features/notes/actions";
import { getNoteById, getNotePage } from "@/features/notes/queries";

import {
  createAdminClient,
  createAnonClient,
  createTestUser,
  type Client,
  type TestUser,
} from "./clients";

// Only Next.js is replaced: there is no request here to read cookies from. The
// clients and the database are real.
const request = vi.hoisted(() => ({ client: undefined as unknown }));
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => request.client as Client,
}));

const admin = createAdminClient();
let alice: TestUser;

beforeAll(async () => {
  alice = await createTestUser(admin);
});
afterAll(async () => {
  if (alice) await admin.auth.admin.deleteUser(alice.id);
});
beforeEach(() => {
  request.client = alice.client;
  vi.mocked(revalidatePath).mockClear();
});

const id = randomUUID();
const calls: [string, () => Promise<unknown>][] = [
  ["createNoteAction", () => actions.createNoteAction()],
  [
    "updateNoteAction",
    () => actions.updateNoteAction({ id, version: 1, title: "", content: "" }),
  ],
  ["pinNoteAction", () => actions.pinNoteAction({ id, pinned: true })],
  [
    "archiveNoteAction",
    () => actions.archiveNoteAction({ id, archived: true }),
  ],
  ["softDeleteNoteAction", () => actions.softDeleteNoteAction({ id })],
  ["deleteOpenNoteAction", () => actions.deleteOpenNoteAction({ id })],
  ["restoreNoteAction", () => actions.restoreNoteAction({ id })],
  ["hardDeleteNoteAction", () => actions.hardDeleteNoteAction({ id })],
];

describe("without a session", () => {
  it("covers every action", () => {
    expect(calls.map(([name]) => name).sort()).toEqual(
      Object.keys(actions).sort(),
    );
  });

  it.each([
    ...calls,
    ["getNoteById", () => getNoteById(id)] as const,
    ["getNotePage", () => getNotePage()] as const,
  ])("%s leads to the login page", async (_name, call) => {
    request.client = createAnonClient();
    await expect(call()).rejects.toThrow("redirect:/login");
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe("signed in", () => {
  it("runs a note through its whole life", async () => {
    const created = await actions.createNoteAction({ title: "Draft" });
    if (!created.ok) throw new Error(created.error.code);
    const note = created.data;

    const edit = { id: note.id, title: "Final", content: "Text" };
    expect(
      await actions.updateNoteAction({ ...edit, version: 1 }),
    ).toMatchObject({ ok: true, data: { version: 2 } });
    expect(
      await actions.updateNoteAction({ ...edit, title: "Late", version: 1 }),
    ).toMatchObject({ ok: false, error: { code: "conflict" } });

    const done = { ok: true, data: null };
    const { pinNoteAction, archiveNoteAction } = actions;
    expect(await pinNoteAction({ id: note.id, pinned: true })).toEqual(done);
    expect(await archiveNoteAction({ id: note.id, archived: true })).toEqual(
      done,
    );
    expect(await getNoteById(note.id)).toMatchObject({
      ok: true,
      data: { title: "Final", is_pinned: true },
    });
    expect(await getNotePage({ view: "archived" })).toMatchObject({
      ok: true,
      data: { notes: [{ id: note.id }], hasMore: false },
    });

    expect(await actions.softDeleteNoteAction({ id: note.id })).toEqual(done);
    expect(await actions.restoreNoteAction({ id: note.id })).toEqual(done);
    expect(await actions.softDeleteNoteAction({ id: note.id })).toEqual(done);
    expect(await actions.hardDeleteNoteAction({ id: note.id })).toEqual(done);
    expect(await getNoteById(note.id)).toMatchObject({
      ok: false,
      error: { code: "not_found" },
    });

    // Once per successful change, not for the conflict.
    expect(revalidatePath).toHaveBeenCalledTimes(8);
    expect(revalidatePath).toHaveBeenCalledWith("/(app)", "layout");
  });

  it("leaves the page only if the open note was deleted", async () => {
    const created = await actions.createNoteAction();
    if (!created.ok) throw new Error(created.error.code);
    const input = { id: created.data.id };

    await expect(actions.deleteOpenNoteAction(input)).rejects.toThrow(
      "redirect:/notes",
    );
    expect(await getNoteById(input.id)).toMatchObject({
      ok: true,
      data: { deleted_at: expect.any(String) },
    });
    expect(await actions.deleteOpenNoteAction(input)).toMatchObject({
      ok: false,
      error: { code: "not_found" },
    });
  });

  it("rejects invalid input before touching the database", async () => {
    const results = [
      await actions.createNoteAction({ title: "x".repeat(301) }),
      await actions.softDeleteNoteAction({ id: "1" }),
      // What an attacker could send despite the types.
      await actions.pinNoteAction({ id, pinned: "yes" } as never),
      await actions.updateNoteAction(null as never),
    ];
    for (const result of results) {
      expect(result).toMatchObject({
        ok: false,
        error: { code: "invalid_input" },
      });
    }
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("treats malformed URLs as not found", async () => {
    const missing = { ok: false, error: { code: "not_found" } };
    expect(await getNoteById("does-not-exist")).toMatchObject(missing);
    expect(await getNotePage({ page: 0 })).toMatchObject(missing);
  });
});
