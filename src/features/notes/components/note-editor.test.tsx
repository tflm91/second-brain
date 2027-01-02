import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { fail, ok } from "@/lib/result";

import type { updateNoteAction } from "../actions";
import type { Note } from "../service";
import { NoteEditor } from "./note-editor";

const note: Note = {
  id: "6d3c1f0e-0000-4000-8000-000000000001",
  title: "Alt",
  content: "Text",
  version: 3,
  is_pinned: false,
  archived_at: null,
  deleted_at: null,
  created_at: "2026-01-05T11:30:00+00:00",
  updated_at: "2026-01-05T11:30:00+00:00",
};

function setUp() {
  const saveAction = vi.fn<typeof updateNoteAction>();
  const deleteAction = vi.fn(async () =>
    fail("not_found", "Die Notiz wurde nicht gefunden."),
  );
  render(
    <NoteEditor
      note={note}
      saveAction={saveAction}
      deleteAction={deleteAction}
    />,
  );
  return { saveAction, deleteAction };
}

const titleField = () => screen.getByLabelText("Titel");
const saveButton = () => screen.getByRole("button", { name: "Speichern" });
const type = (value: string) =>
  fireEvent.change(titleField(), { target: { value } });

describe("NoteEditor", () => {
  it("bases each save on the version returned by the previous one", async () => {
    const { saveAction } = setUp();
    expect(saveButton()).toBeDisabled();

    saveAction.mockResolvedValueOnce(ok({ ...note, version: 4 }));
    type("Neu");
    expect(screen.getByRole("status")).toHaveTextContent("Nicht gespeichert");
    fireEvent.click(saveButton());
    expect(await screen.findByText("Gespeichert")).toBeVisible();

    saveAction.mockResolvedValueOnce(ok({ ...note, version: 5 }));
    type("Neuer");
    fireEvent.click(saveButton());
    expect(await screen.findByText("Gespeichert")).toBeVisible();

    const { id, content } = note;
    expect(saveAction.mock.calls).toEqual([
      [{ id, content, title: "Neu", version: 3 }],
      [{ id, content, title: "Neuer", version: 4 }],
    ]);
  });

  it("does not report text typed during a save as saved", async () => {
    const { saveAction } = setUp();
    let finish = () => {};
    saveAction.mockReturnValueOnce(
      new Promise((resolve) => {
        finish = () => resolve(ok({ ...note, version: 4 }));
      }),
    );
    type("Neu");
    fireEvent.click(saveButton());
    expect(await screen.findByText("Wird gespeichert …")).toBeVisible();
    type("Neu und mehr");
    await act(async () => finish());

    expect(titleField()).toHaveValue("Neu und mehr");
    expect(screen.getByRole("status")).toHaveTextContent("Nicht gespeichert");
    expect(saveButton()).toBeEnabled();
  });

  it.each([
    [
      "a conflict",
      async () => fail("conflict", "Inzwischen geändert."),
      "Kopiere deinen Text",
    ],
    [
      "a lost connection",
      async () => {
        throw new TypeError("Failed to fetch");
      },
      "Der Server hat nicht geantwortet",
    ],
  ])("keeps the text after %s", async (_name, outcome, message) => {
    const { saveAction } = setUp();
    saveAction.mockImplementationOnce(outcome);
    type("Mein Text");
    fireEvent.click(saveButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(titleField()).toHaveValue("Mein Text");
    expect(saveButton()).toBeEnabled();
  });

  it("deletes only after confirmation and shows a failure", async () => {
    const { deleteAction } = setUp();
    fireEvent.click(screen.getByRole("button", { name: "Löschen" }));
    expect(screen.getByRole("alertdialog")).toHaveTextContent("„Alt“");
    fireEvent.click(screen.getByRole("button", { name: "Abbrechen" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(deleteAction).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Löschen" }));
    fireEvent.click(screen.getByRole("button", { name: "In den Papierkorb" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Die Notiz wurde nicht gefunden.",
    );
    expect(deleteAction).toHaveBeenCalledExactlyOnceWith({ id: note.id });
  });
});
