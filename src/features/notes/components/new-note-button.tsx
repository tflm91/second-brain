"use client";

import { PlusIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { attemptAction } from "@/lib/attempt-action";

import type { createNoteAction } from "../actions";

/** Creates an empty note and opens it. */
export function NewNoteButton({ action }: { action: typeof createNoteAction }) {
  const router = useRouter();
  const [message, setMessage] = useState<string>();
  const [isPending, startTransition] = useTransition();

  function create() {
    startTransition(async () => {
      const result = await attemptAction(() => action());
      // After an await, updates need a transition of their own.
      startTransition(() => {
        setMessage(result.ok ? undefined : result.error.message);
        if (result.ok) router.push(`/notes/${result.data.id}`);
      });
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <Button onClick={create} disabled={isPending}>
        <PlusIcon aria-hidden />
        {isPending ? "Wird angelegt …" : "Neue Notiz"}
      </Button>
      {message && (
        <p role="alert" className="text-sm text-destructive">
          {message}
        </p>
      )}
    </div>
  );
}
