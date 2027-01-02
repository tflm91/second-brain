"use client";

import { Trash2Icon } from "lucide-react";
import { useState, useTransition, type MouseEvent } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { attemptAction } from "@/lib/attempt-action";

import type { deleteOpenNoteAction } from "../actions";
import { displayTitle } from "../title";

type DeleteNoteDialogProps = {
  id: string;
  title: string;
  /** Leaves the page on success. */
  action: typeof deleteOpenNoteAction;
};

export function DeleteNoteDialog({ id, title, action }: DeleteNoteDialogProps) {
  const [message, setMessage] = useState<string>();
  const [isPending, startTransition] = useTransition();

  function remove(event: MouseEvent) {
    // Keep the dialog open until the outcome is known.
    event.preventDefault();
    startTransition(async () => {
      const result = await attemptAction(() => action({ id }));
      startTransition(() => {
        setMessage(result.ok ? undefined : result.error.message);
      });
    });
  }

  return (
    <AlertDialog onOpenChange={() => setMessage(undefined)}>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="outline">
          <Trash2Icon aria-hidden />
          Löschen
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Notiz löschen?</AlertDialogTitle>
          <AlertDialogDescription className="break-words">
            „{displayTitle(title)}“ wird in den Papierkorb verschoben.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {message && (
          <p role="alert" className="text-sm text-destructive">
            {message}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Abbrechen</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={remove}
            disabled={isPending}
          >
            {isPending ? "Wird gelöscht …" : "In den Papierkorb"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
