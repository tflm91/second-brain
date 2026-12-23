# 0002: Frontend-Stack: Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui

- Status: Akzeptiert
- Datum: 2026-12-14
- Ergänzt durch: [ADR-0013](0013-versionen-und-reihenfolge.md)

## Kontext

Benötigt wird eine Webanwendung mit serverseitigem Datenzugriff, guter Performance
und hoher Typsicherheit, die von einer Person wartbar bleibt. Ein separates Backend
soll vermieden werden.

## Entscheidung

- **Next.js** mit **App Router**, React Server Components und Server Actions
- **TypeScript** im `strict`-Modus (zusätzlich `noUncheckedIndexedAccess`)
- **Tailwind CSS** für das Styling
- **shadcn/ui** (Radix-basiert) als Komponentenbasis; die Komponenten liegen als Code in `src/components/ui/`
- **Zod** zur Validierung an allen Vertrauensgrenzen
- Feature-basierte Ordnerstruktur unter `src/features/<feature>/`

## Begründung

- Server Components lesen Daten direkt auf dem Server. Es braucht keine eigene REST- oder GraphQL-Schicht, und der Client-Bundle bleibt klein.
- Server Actions bieten typsichere Mutationen mit eingebautem CSRF-Schutz.
- shadcn/ui ist keine Laufzeitabhängigkeit: Die Komponenten gehören dem Projekt, sind anpassbar und dank Radix zugänglich (a11y).
- Die feature-basierte Struktur hält Änderungen lokal und Features isoliert testbar.

## Betrachtete Alternativen

- **Vite + React SPA mit separatem Backend**: mehr Infrastruktur, eine zusätzliche API-Schicht und kein SSR.
- **Pages Router**: veraltetes Datenmodell, keine Server Components.
- **Remix/React Router v7, SvelteKit**: ebenfalls geeignet, entsprechen aber nicht der Technologiepräferenz und bieten keinen klaren Vorteil.
- **tRPC**: redundant zu Server Actions in einer einzelnen Next.js-App.

## Konsequenzen

- Positiv: ein Deployment, durchgehende Typen, wenig Boilerplate.
- Negativ: Das Caching- und Revalidierungsmodell des App Routers ist komplex; Fehler zeigen sich als veraltete Anzeigen. Gegenmaßnahme: explizites `revalidatePath` und E2E-Tests.
- Die Grenze zwischen Client und Server muss bewusst gezogen werden (`"use client"` nur, wo nötig).
