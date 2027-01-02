"use client";

import { useState, useTransition, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { attemptAction } from "@/lib/attempt-action";

import type { deleteOpenNoteAction, updateNoteAction } from "../actions";
import type { Note } from "../service";
import { DeleteNoteDialog } from "./delete-note-dialog";

type NoteEditorProps = {
  note: Pick<Note, "id" | "title" | "content" | "version">;
  saveAction: typeof updateNoteAction;
  deleteAction: typeof deleteOpenNoteAction;
};

export function NoteEditor({
  note,
  saveAction,
  deleteAction,
}: NoteEditorProps) {
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  /** The last known state on the server, which the next save is based on. */
  const [saved, setSaved] = useState(note);
  const [message, setMessage] = useState<string>();
  const [isPending, startTransition] = useTransition();

  const isDirty = title !== saved.title || content !== saved.content;

  function save(event: FormEvent) {
    event.preventDefault();
    if (isPending || !isDirty) return;

    startTransition(async () => {
      const input = { id: note.id, version: saved.version, title, content };
      const result = await attemptAction(() => saveAction(input));
      startTransition(() => {
        if (result.ok) {
          // Not the current fields: they may have been edited since.
          setSaved({ ...input, version: result.data.version });
          setMessage(undefined);
        } else {
          setMessage(
            result.error.code === "conflict"
              ? `${result.error.message} Kopiere deinen Text, bevor du die Seite neu lädst.`
              : result.error.message,
          );
        }
      });
    });
  }

  const status = isPending
    ? "Wird gespeichert …"
    : isDirty
      ? "Nicht gespeichert"
      : "Gespeichert";

  // The fields have no names, so their content can never end up in the URL.
  return (
    <form onSubmit={save} className="flex flex-1 flex-col gap-4">
      <h1 className="sr-only">Notiz bearbeiten</h1>
      <div className="flex flex-col gap-2">
        <Label htmlFor="note-title">Titel</Label>
        <Input
          id="note-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Ohne Titel"
          autoComplete="off"
        />
      </div>
      <div className="flex flex-1 flex-col gap-2">
        <Label htmlFor="note-content">Inhalt (Markdown)</Label>
        <Textarea
          id="note-content"
          value={content}
          onChange={(event) => setContent(event.target.value)}
          className="min-h-[50dvh] flex-1 font-mono"
        />
      </div>
      {message && (
        <p
          id="note-error"
          role="alert"
          className="rounded-md border border-destructive p-3 text-sm text-destructive"
        >
          Nicht gespeichert: {message}
        </p>
      )}
      <div className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t bg-background py-3">
        <Button type="submit" disabled={isPending || !isDirty}>
          Speichern
        </Button>
        <span role="status" className="text-sm text-muted-foreground">
          {status}
        </span>
        <div className="ml-auto">
          <DeleteNoteDialog
            id={note.id}
            title={saved.title}
            action={deleteAction}
          />
        </div>
      </div>
    </form>
  );
}
