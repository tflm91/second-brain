import { Button } from "@/components/ui/button";

/**
 * Placeholder start page until the notes UI arrives in WP5.
 * It also proves that Tailwind and shadcn/ui render correctly.
 */
export function Welcome() {
  return (
    <section className="flex max-w-md flex-col items-center gap-4 text-center">
      <h1 className="text-3xl font-semibold tracking-tight">Second Brain</h1>
      <p className="text-muted-foreground">
        Dein persönlicher Wissensspeicher für Notizen, Ideen und technisches
        Wissen. Die Anwendung befindet sich im Aufbau.
      </p>
      <Button asChild variant="outline">
        <a
          href="https://github.com/tflm91/second-brain"
          rel="noopener noreferrer"
        >
          Projekt auf GitHub
        </a>
      </Button>
    </section>
  );
}
