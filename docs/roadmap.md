# Roadmap – Arbeitspakete

Stand: 2026-12-31

Jedes Arbeitspaket wird auf einem eigenen Branch `wp/NN-…` umgesetzt und per Pull Request
gemergt (siehe [ADR-0012](adr/0012-git-workflow.md)). Ein Paket ist **fertig**, wenn alle
Abnahmekriterien erfüllt sind und die CI grün ist.

Status: ⬜ offen · 🟨 in Arbeit · ✅ erledigt

## MVP

| #   | Paket                                       | Branch                    | Status |
| --- | ------------------------------------------- | ------------------------- | ------ |
| 0   | Anforderungen und Entscheidungen festhalten | `wp/00-anforderungen-adr` | ✅     |
| 1   | Projekt-Setup und CI                        | `wp/01-projekt-setup`     | ✅     |
| 2   | Lokales Supabase, Notes-Schema, RLS         | `wp/02-supabase-schema`   | ✅     |
| 3   | Authentifizierung                           | `wp/03-auth`              | ✅     |
| 4   | Notes-Datenschicht                          | `wp/04-notes-service`     | ✅     |
| 5   | Notes-UI                                    | `wp/05-notes-ui`          | ✅     |
| 6   | Sicheres Markdown-Rendering                 | `wp/06-markdown`          | ⬜     |
| 7   | Tags                                        | `wp/07-tags`              | ⬜     |
| 8   | Volltextsuche                               | `wp/08-suche`             | ⬜     |
| 9   | Autosave und Konflikterkennung              | `wp/09-autosave`          | ⬜     |
| 10  | Papierkorb, Archiv, Anpinnen                | `wp/10-papierkorb-archiv` | ⬜     |
| 11  | Command Palette und Tastenkürzel            | `wp/11-command-palette`   | ⬜     |
| 12  | Export                                      | `wp/12-export`            | ⬜     |
| 13  | Deployment                                  | `wp/13-deployment`        | ⬜     |

**Reihenfolge der Umsetzung:** 1–6, dann 13 (Deployment), dann 7–12
(siehe [ADR-0013](adr/0013-versionen-und-reihenfolge.md)). Die Nummern bleiben unverändert.
Pakete 1–5 ergeben den ersten nutzbaren Kern; mit 6 und 13 ist die App sicher online.
Paket 10 setzt die Spalten aus Paket 2 und die Services aus Paket 4 voraus.

---

### WP 0: Anforderungen und Entscheidungen festhalten

- **Inhalt**: `docs/requirements.md`, `docs/architecture.md`, ADRs 0001–0012, diese Roadmap, `README.md`; Hauptbranch `main`.
- **Abnahme**: Dokumente vom Eigentümer geprüft und freigegeben.

### WP 1: Projekt-Setup und CI

- **Inhalt**: Next.js (App Router, `src/`), TypeScript strict, Tailwind, shadcn/ui-Basis,
  ESLint + Prettier, Vitest (inkl. Beispieltest), Playwright (Smoke-Test der Startseite),
  `src/lib/env.ts` mit Zod, `.env.example`, `.gitignore`, npm-Skripte
  (`lint`, `typecheck`, `test`, `test:e2e`), GitHub-Repository mit Actions-Workflow, Branch-Schutz für `main`.
- **Ergebnis**: umgesetzt wie beschrieben; Versionsentscheidungen in [ADR-0013](adr/0013-versionen-und-reihenfolge.md).
- **Abnahme**: `npm run lint`, `typecheck`, `test` und `test:e2e` laufen lokal und in CI grün.
- **Anforderungen**: NF-MAINT-1, NF-MAINT-3, NF-SEC-5

### WP 2: Lokales Supabase, Notes-Schema, RLS

- **Inhalt**: `supabase init`, `config.jsonc` (`enable_signup = false`, Passwort-Mindestlänge),
  Migration für `notes` inkl. Trigger (`updated_at`), Constraints, Indizes und RLS-Policies, `scripts/seed.ts` mit zwei Testnutzern,
  Typgenerierung nach `src/lib/database.types.ts`, Supabase in CI, Prüfung auf veraltete Typen.
- **Abnahme**: Integrationstests: Nutzer A kann Notizen von B weder lesen noch ändern noch löschen;
  ein `insert` mit fremder `user_id` scheitert; `updated_at` wird gesetzt.
- **Ergebnis**: umgesetzt; Rechte auf Spaltenebene und Umgang mit dem Secret Key in
  [ADR-0014](adr/0014-datenbankrechte-und-lokale-schluessel.md).
- **Anforderungen**: NF-SEC-1, NF-SEC-2, NF-MAINT-2

### WP 3: Authentifizierung

- **Inhalt**: Supabase-Clients (`server`, `proxy`), `proxy.ts`, Prüfung auf `HttpOnly`-Cookies ohne Browser-Client, Login-Seite mit Formular,
  Logout, geschütztes Layout `(app)`, Fehlerzustände (falsches Passwort).
- **Abnahme**: E2E: unangemeldeter Zugriff auf `/notes` leitet nach `/login` um; Login und Logout funktionieren;
  ein falsches Passwort zeigt einen Fehler.
- **Ergebnis**: umgesetzt; Session-Cookies sind `HttpOnly`, es gibt keinen Browser-Client
  ([ADR-0015](adr/0015-session-und-schluessel.md)). `/` leitet auf `/notes` weiter, dort steht bis WP5 ein Platzhalter.
- **Anforderungen**: F-AUTH-1 bis F-AUTH-4

### WP 4: Notes-Datenschicht

- **Inhalt**: `features/notes/schema.ts` (Zod), `service.ts` (create, get, list, update mit `version`,
  pin, archive, softDelete, restore, hardDelete), `queries.ts`, `actions.ts` mit `Result`-Typ und Auth-Prüfung.
- **Abnahme**: Unit-Tests für die Schemas; Integrationstests für alle Service-Funktionen inkl. Versionskonflikt.
- **Ergebnis**: umgesetzt wie beschrieben. Endgültiges Löschen geht schon im Service nur aus dem Papierkorb.
- **Anforderungen**: F-NOTE-1 bis F-NOTE-3, F-NOTE-5, F-NOTE-10 (Datenebene)

### WP 5: Notes-UI

- **Inhalt**: `AppShell`, `NoteList`, Detailseite, Editor (Textarea, Speichern-Button), Neu-Seite,
  Löschen mit Bestätigung, Leerzustände.
- **Abnahme**: E2E: Notiz anlegen, in der Liste sehen, bearbeiten, löschen.
- **Ergebnis**: umgesetzt wie beschrieben, ohne Neu-Seite (siehe Implementierungsplan, Punkt 6). Die Liste blättert in
  Seiten zu 50 Notizen. Bei Konflikt, Verbindungsfehler oder abgelaufener Sitzung bleibt der Text im Editor stehen.
  Eine Warnung beim Verlassen mit ungespeicherten Änderungen kommt erst mit WP 9, die Papierkorb-Ansicht mit WP 10.
- **Anforderungen**: F-NOTE-1 bis F-NOTE-5, F-UX-3

### WP 6: Sicheres Markdown-Rendering

- **Inhalt**: `MarkdownView` mit `react-markdown`, `remark-gfm`, `rehype-sanitize` und Shiki; Vorschau-Umschaltung im Editor; Security-Header inkl. CSP.
- **Abnahme**: Unit-Tests mit XSS-Payloads (`<script>`, `javascript:`-Links, `onerror`-Attribute) bestehen;
  Codeblöcke werden hervorgehoben.
- **Anforderungen**: F-NOTE-4, NF-SEC-3

### WP 7: Tags

- **Inhalt**: Migration für `tags` und `note_tags` mit RLS (inkl. Eigentumsprüfung beim Verknüpfen),
  Service, `TagInput` mit Autovervollständigung, Tag-Liste in der Sidebar, Filter `?tag=`, Umbenennen und Löschen.
- **Abnahme**: RLS-Tests (auch: keine Verknüpfung mit fremden Tags/Notizen), Unit-Tests für die Normalisierung,
  E2E: taggen und filtern.
- **Anforderungen**: F-TAG-1 bis F-TAG-5

### WP 8: Volltextsuche

- **Inhalt**: Migration (`search_vector`, GIN-Indizes, `pg_trgm`, Funktion `search_notes`),
  Such-Service, Suchseite mit Snippets, Suchfeld im Header.
- **Abnahme**: Integrationstests: Ranking (Titel vor Inhalt), Präfixsuche, keine fremden und keine gelöschten Notizen;
  E2E: Suche findet Notiz; Laufzeit mit 5.000 Seed-Notizen gemessen.
- **Anforderungen**: F-SEARCH-1 bis F-SEARCH-4, NF-PERF-1

### WP 9: Autosave und Konflikterkennung

- **Inhalt**: entprelltes Speichern im Editor, Statusanzeige (gespeichert / speichert / Fehler),
  Konflikthinweis bei veralteter `version`, Warnung beim Verlassen mit ungespeicherten Änderungen.
- **Abnahme**: Komponententest für die Statuslogik; E2E: zwei Kontexte bearbeiten dieselbe Notiz, der zweite erhält einen Konflikthinweis.
- **Anforderungen**: F-NOTE-9, F-NOTE-10, NF-DATA-1

### WP 10: Papierkorb, Archiv, Anpinnen

- **Inhalt**: Papierkorb-Seite (wiederherstellen, endgültig löschen), Archivansicht, Anpinnen in der Liste.
- **Abnahme**: E2E für jeden der drei Abläufe.
- **Anforderungen**: F-NOTE-6 bis F-NOTE-8

### WP 11: Command Palette und Tastenkürzel

- **Inhalt**: `CommandPalette` (Cmd/Ctrl+K) mit Notizsuche und Aktionen; Tastenkürzel für neue Notiz, Suche und Speichern.
- **Abnahme**: Komponententest; E2E: Notiz über die Palette öffnen.
- **Anforderungen**: F-UX-1, F-UX-2, NF-A11Y-1

### WP 12: Export

- **Inhalt**: Route Handler `/api/export` erzeugt ein ZIP mit einer Markdown-Datei pro Notiz
  (Frontmatter: Titel, Tags, Daten); Button in den Einstellungen.
- **Abnahme**: Integrationstest prüft Inhalt und Frontmatter; nur eigene Notizen enthalten.
- **Anforderungen**: F-DATA-1, NF-DATA-2

### WP 13: Deployment

- **Inhalt**: Supabase-Projekte (staging, production), Vercel-Projekt, Umgebungsvariablen,
  Migrations-Workflow, Produktionsnutzer anlegen, Smoke-Test gegen Staging.
- **Abnahme**: App läuft unter der Produktions-URL; Login funktioniert; Registrierung ist nicht möglich.
- **Anforderungen**: ADR-0011

## Nach dem MVP

| Paket                    | Inhalt                                                           |
| ------------------------ | ---------------------------------------------------------------- |
| Wiki-Links und Backlinks | `[[Notiz]]`, Tabelle `note_links`, Backlink-Anzeige (eigene ADR) |
| CodeMirror-Editor        | komfortables Markdown-Editing                                    |
| Passwort-Reset           | E-Mail-Versand über eigenen SMTP-Anbieter                        |
| Anhänge                  | Supabase Storage mit RLS                                         |
| Import                   | Markdown-Dateien importieren                                     |
| Dark Mode                | Theme-Umschaltung                                                |
| Semantische Suche        | `pgvector` + Embeddings (eigene ADR)                             |
