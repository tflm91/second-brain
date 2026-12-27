import { Button } from "@/components/ui/button";
import { logoutAction } from "@/features/auth/actions";
import { requireUser } from "@/lib/auth";

/** Frame of the signed-in area. WP5 replaces it with the full app shell. */
export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();

  return (
    <>
      <header className="flex items-center justify-between gap-4 border-b px-6 py-3">
        <span className="font-semibold">Second Brain</span>
        <div className="flex min-w-0 items-center gap-4">
          <span className="truncate text-sm text-muted-foreground">
            {user.email}
          </span>
          <form action={logoutAction}>
            <Button type="submit" variant="outline" size="sm">
              Abmelden
            </Button>
          </form>
        </div>
      </header>
      {children}
    </>
  );
}
