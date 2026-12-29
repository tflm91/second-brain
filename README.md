# Second Brain

Persönliche Knowledge-Management-Anwendung zum Speichern, Organisieren und Durchsuchen
von Wissen, Ideen und technischen Notizen.

> Status: Projektgrundlage, Datenbankschema, Anmeldung und Datenschicht stehen (Arbeitspakete 1 bis 4).
> Die Oberfläche für Notizen folgt,
> siehe [Roadmap](docs/roadmap.md).

## Tech-Stack

Next.js 16 (App Router) · React 19 · TypeScript 6 · Tailwind CSS 4 · shadcn/ui · Supabase (Postgres, Auth, RLS) ·
Zod · Vitest · Playwright · Vercel

## Dokumentation

- [Anforderungen](docs/requirements.md)
- [Architektur](docs/architecture.md)
- [Architekturentscheidungen (ADRs)](docs/adr/README.md)
- [Roadmap und Arbeitspakete](docs/roadmap.md)
- [Implementierungsplan](docs/implementation-plan.md)
- [Hinweise für Claude Code](CLAUDE.md)

## Entwicklung

### Voraussetzungen

- Node.js 24 LTS (mind. 24.15) oder neuer, siehe `.nvmrc`
- Docker Desktop (für das lokale Supabase)

### Einrichten

```bash
npm ci
npx playwright install chromium
npm run db:start             # lokales Supabase; der erste Start lädt mehrere Docker-Images
npm run db:seed              # zwei Testnutzer mit Beispielnotizen
cp .env.example .env.local   # Werte zeigt `npx supabase status`
```

### Befehle

| Befehl                         | Zweck                                                          |
| ------------------------------ | -------------------------------------------------------------- |
| `npm run dev`                  | Entwicklungsserver auf http://localhost:3000                   |
| `npm run build`                | Production-Build                                               |
| `npm run start`                | Production-Build starten                                       |
| `npm run format`               | Code mit Prettier formatieren                                  |
| `npm run format:check`         | Formatierung prüfen                                            |
| `npm run lint`                 | ESLint (Warnungen gelten als Fehler)                           |
| `npm run typecheck`            | TypeScript-Prüfung inkl. Next.js-Routentypen                   |
| `npm test`                     | Unit- und Komponententests (Vitest)                            |
| `npm run test:integration`     | Datenbanktests gegen das lokale Supabase                       |
| `npm run db:start` / `db:stop` | Lokales Supabase starten / stoppen (Daten bleiben erhalten)    |
| `npm run db:reset`             | Lokale Datenbank leeren und alle Migrationen neu anwenden      |
| `npm run db:seed`              | Testnutzer und Beispielnotizen anlegen                         |
| `npm run db:types`             | `src/lib/database.types.ts` aus der lokalen Datenbank erzeugen |
| `npm run test:e2e`             | E2E-Tests (Playwright) gegen den Production-Build              |
| `npm run check`                | Formatierung, Lint, Typen und Vitest in einem Durchlauf        |

### Arbeitsweise

Jedes Arbeitspaket wird auf einem Branch `wp/NN-…` entwickelt und per Pull Request nach `main`
gemergt. Die CI muss grün sein (siehe [ADR-0012](docs/adr/0012-git-workflow.md)).
