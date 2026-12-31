"use client";

import { MenuIcon } from "lucide-react";
import { usePathname } from "next/navigation";
import { useState, type MouseEvent, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

/** Shows the sidebar as a panel on small screens. */
export function MobileNav({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [lastPathname, setLastPathname] = useState(pathname);

  // Close after every navigation, however it was triggered.
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setIsOpen(false);
  }

  // A link to the current page does not change the path.
  function closeOnLink(event: MouseEvent) {
    if ((event.target as Element).closest("a")) setIsOpen(false);
  }

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Menü öffnen">
          <MenuIcon />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="left"
        className="bg-sidebar p-4 pt-12"
        onClick={closeOnLink}
      >
        <SheetTitle className="sr-only">Menü</SheetTitle>
        <SheetDescription className="sr-only">
          Navigation und Konto
        </SheetDescription>
        {children}
      </SheetContent>
    </Sheet>
  );
}
