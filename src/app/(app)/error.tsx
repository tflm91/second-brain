"use client";

import { Button } from "@/components/ui/button";

/** The cause is in the server log; its details never reach the browser. */
export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <div className="flex flex-col items-start gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">
        Das hat nicht geklappt
      </h1>
      <p className="text-muted-foreground">
        Die Seite konnte nicht geladen werden. Deine gespeicherten Notizen sind
        davon nicht betroffen.
      </p>
      <Button onClick={() => retry()}>Erneut versuchen</Button>
    </div>
  );
}
