import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex flex-col items-start gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">Nicht gefunden</h1>
      <p className="text-muted-foreground">
        Diese Seite oder Notiz gibt es nicht, oder sie wurde gelöscht.
      </p>
      <Button asChild>
        <Link href="/notes">Zu den Notizen</Link>
      </Button>
    </div>
  );
}
