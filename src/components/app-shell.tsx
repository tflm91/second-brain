import { NotebookTextIcon } from "lucide-react";
import type { ReactNode } from "react";

import { MobileNav } from "@/components/mobile-nav";
import { NavLink } from "@/components/nav-link";
import { Button } from "@/components/ui/button";
import { logoutAction } from "@/features/auth/actions";
import { createNoteAction } from "@/features/notes/actions";
import { NewNoteButton } from "@/features/notes/components/new-note-button";

/** Frame of the signed-in area: a sidebar, or a menu on small screens. */
export function AppShell({
  email,
  children,
}: {
  email: string;
  children: ReactNode;
}) {
  const sidebar = (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <NewNoteButton action={createNoteAction} />
      <nav aria-label="Hauptnavigation" className="flex flex-col gap-1">
        <NavLink href="/notes">
          <NotebookTextIcon aria-hidden />
          Notizen
        </NavLink>
      </nav>
      <div className="mt-auto flex flex-col gap-2 border-t pt-4">
        <span className="truncate text-sm text-muted-foreground" title={email}>
          {email}
        </span>
        <form action={logoutAction}>
          <Button type="submit" variant="outline" size="sm" className="w-full">
            Abmelden
          </Button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <header className="sticky top-0 z-10 flex items-center gap-2 border-b bg-background px-2 py-2 md:hidden">
        <MobileNav>{sidebar}</MobileNav>
        <span className="font-semibold">Second Brain</span>
      </header>
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-4 border-r bg-sidebar p-4 md:flex">
        <span className="px-3 font-semibold">Second Brain</span>
        {sidebar}
      </aside>
      <main className="mx-auto flex w-full max-w-4xl min-w-0 flex-1 flex-col gap-6 p-4 md:p-8">
        {children}
      </main>
    </div>
  );
}
