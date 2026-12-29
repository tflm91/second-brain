# Second Brain: Hinweise für Claude Code

@AGENTS.md

Persönliche Wissensverwaltung (Notizen in Markdown, Tags, Suche). Ein Nutzer, aber mit
mehrbenutzerfähigem Datenmodell. Das Repository ist **öffentlich**.

## Einstieg in eine neue Sitzung

1. `docs/roadmap.md`: Stand der Arbeitspakete (WP). Reihenfolge: 1–6, 13, 7–12.
2. `docs/implementation-plan.md`: wie das nächste WP umgesetzt wird.
3. `git status`, `git branch -a` und `gh pr list`: Gibt es ein angefangenes WP oder einen offenen PR?

Weitere Quellen: `docs/requirements.md` (Anforderungen mit IDs), `docs/architecture.md`
(Zielzustand, Datenmodell), `docs/adr/` (Begründungen).

**Bei Widersprüchen gilt der Implementierungsplan.** Ältere ADRs nennen noch `getUser()`, den Anon-Key
und einen Browser-Client. Das ist durch ADR-0015 überholt.

## Zusammenarbeit

- Mit dem Nutzer Deutsch sprechen. Doku auf Deutsch; Code, Kommentare und Commits auf Englisch;
  Oberflächentexte auf Deutsch.
- Immer nur **ein** WP umsetzen, und erst nach Freigabe durch den Nutzer. Danach anhalten.
- Ein Branch `wp/NN-kurzbeschreibung` und ein PR pro WP. Nie direkt auf `main` committen.
  **Den PR prüft und mergt der Nutzer.**
- Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `ci:`, `chore:`, `refactor:`).
- Zu jedem WP gehören Tests, Roadmap-Status und bei Architekturentscheidungen eine neue ADR.
- Abweichungen vom Plan im PR nennen und begründen.
- GitHub-Einstellungen, Cloud-Projekte und Secrets nur nach ausdrücklicher Zustimmung ändern.

## Befehle

```bash
npm ci                                  # Abhängigkeiten installieren
npx playwright install chromium         # einmalig pro Rechner
npm run dev                             # http://localhost:3000
npm run check                           # Format, Lint, Typen, Vitest
npm run db:start                        # lokales Supabase (Docker); db:stop beendet es
npm run db:reset                        # Datenbank leeren, alle Migrationen neu anwenden
npm run db:seed                         # zwei Testnutzer mit Beispielnotizen
npm run db:types                        # DB-Typen nach jeder Migration neu erzeugen
npm run test:integration                # Datenbank- und RLS-Tests, braucht db:start
npm run test:e2e                        # baut und testet auf Port 3100, braucht db:start
npx vitest run src/lib/env.test.ts      # einzelne Testdatei
npx playwright test --project=desktop   # nur Desktop
npm run format                          # Formatierung korrigieren
```

Vor jedem Push müssen `npm run check`, `npm run test:integration` und `npm run test:e2e` grün sein.

## Architekturregeln

- Code nach Feature: `src/features/<feature>/{schema,service,queries,actions}.ts` und `components/`.
  Seiten in `src/app/` bleiben dünn.
- Lesen über Server Components und `queries.ts`, Schreiben nur über Server Actions:
  Zod → `requireUser()` → Service → Revalidierung → typisiertes `Result`.
- Services bekommen den Supabase-Client als Parameter und importieren kein Next.js.
- `"use client"` nur, wo Interaktivität nötig ist.
- `src/components/ui/` stammt von shadcn: neue Komponenten mit `npx shadcn add <name>`.
- Schemaänderungen nur als SQL-Migration in `supabase/migrations/`, danach `npm run db:types`.
  Bereits gemergte Migrationen nie ändern, sondern eine neue anlegen.

## Sicherheit

- Jede Tabelle: RLS aktiv, explizite Rechte (Schreiben pro Spalte, ADR-0014) und RLS-Tests mit zwei Nutzern, alles im selben PR.
- Jede geschützte Seite und jede Server Action ruft `requireUser()` auf. Proxy und Layout genügen nicht.
- Nutzer serverseitig mit `getClaims()` prüfen, nie `getSession()` vertrauen.
- Kein Supabase-Client im Browser: Session-Cookies sind `HttpOnly` (ADR-0015).
- Der Supabase Secret Key gehört nur in Seeds und Tests, nie in die App und nie in `.env.local`.
  `scripts/local-supabase.ts` fragt ihn zur Laufzeit bei der CLI ab.
- Markdown nie mit Raw-HTML rendern (kein `rehype-raw`, kein `dangerouslySetInnerHTML`).
- Keine Geheimnisse, echten Notizen oder privaten Daten committen. `.env.local` bleibt lokal.

## Stolperfallen

- **Versionen exakt festlegen** (`npm install --save-exact`). TypeScript bleibt bei 6.0, solange
  `typescript-eslint` 7 nicht unterstützt. Peer-Warnungen zu ESLint 10 sind bekannt (ADR-0013).
- **„Cannot find native binding“ bei Vitest:** npm-Fehler mit optionalen Paketen. `node_modules` und
  `package-lock.json` löschen, `npm install` ausführen, geänderte Lockdatei committen.
- **`revalidatePath` mit Typ braucht die Route-Gruppe:** `revalidatePath("/(app)", "layout")`. Ohne `(app)`
  bleibt der Aufruf wirkungslos, ohne Fehler.
- **`cacheComponents` nicht einschalten:** verträgt sich nicht mit der Nonce-CSP aus WP6.
- **`supabase migration new` hängt ohne Terminal**, weil es SQL von stdin liest: `< /dev/null` anhängen.
- Port 3100 muss für E2E frei sein. Lokal verwendet Playwright sonst den dort laufenden, womöglich
  veralteten Server.

## Neuer Rechner

1. Node.js 24 LTS (mind. 24.15), Git, GitHub CLI und Docker Desktop installieren.
2. `gh auth login --hostname github.com --git-protocol ssh --web`
3. `git clone git@github.com:tflm91/second-brain.git`
4. Im Projekt die GitHub-noreply-Adresse setzen, **bevor** committet wird, sonst wird eine private
   Adresse öffentlich: `git config user.email "<ID>+<name>@users.noreply.github.com"`
   (steht unter github.com/settings/emails).
5. `npm ci`, `npx playwright install chromium`, dann `npm run check`.
   Mit laufendem Docker: `npm run db:start`, `npm run db:seed`, `npm run test:integration`, `npm run test:e2e`.
6. `.env.local` wird nicht übertragen. Sie wird aus `.env.example` neu angelegt.
