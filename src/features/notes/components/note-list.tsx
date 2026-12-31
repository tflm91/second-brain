import { PinIcon } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/format";

import type { NoteListItem, NotePage } from "../service";
import { displayTitle } from "../title";

export function NoteList({
  notes,
  hasMore,
  page,
}: NotePage & { page: number }) {
  return (
    <>
      {notes.length > 0 ? (
        <ul aria-label="Notizen" className="flex flex-col gap-2">
          {notes.map((note) => (
            <Item key={note.id} note={note} />
          ))}
        </ul>
      ) : (
        <p className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
          {page === 1
            ? "Du hast noch keine Notizen. Lege mit „Neue Notiz“ die erste an."
            : "Auf dieser Seite gibt es keine Notizen."}
        </p>
      )}
      {(page > 1 || hasMore) && (
        <nav aria-label="Seiten" className="flex items-center gap-4">
          {page > 1 && (
            <Button asChild variant="outline" size="sm">
              <Link href={`/notes?page=${page - 1}`}>Zurück</Link>
            </Button>
          )}
          <span className="text-sm text-muted-foreground">Seite {page}</span>
          {hasMore && (
            <Button asChild variant="outline" size="sm">
              <Link href={`/notes?page=${page + 1}`}>Weiter</Link>
            </Button>
          )}
        </nav>
      )}
    </>
  );
}

function Item({ note }: { note: NoteListItem }) {
  return (
    <li>
      <Link
        href={`/notes/${note.id}`}
        className="flex flex-col gap-1 rounded-lg border p-4 outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <span className="flex items-center gap-2 font-medium">
          <span className="truncate">{displayTitle(note.title)}</span>
          {note.is_pinned && (
            <PinIcon
              role="img"
              aria-label="Angepinnt"
              className="size-4 shrink-0 text-muted-foreground"
            />
          )}
        </span>
        {note.excerpt && (
          <span className="line-clamp-2 text-sm break-words text-muted-foreground">
            {note.excerpt}
          </span>
        )}
        <time
          dateTime={note.updated_at}
          className="text-xs text-muted-foreground"
        >
          {formatDateTime(note.updated_at)}
        </time>
      </Link>
    </li>
  );
}
