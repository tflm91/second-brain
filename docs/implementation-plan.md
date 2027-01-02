# Implementierungsplan: Second Brain (MVP)

Stand: 2026-12-31 · Status: freigegeben

Die [Roadmap](roadmap.md) sagt, **was** jedes Arbeitspaket liefert und wie weit es ist. Dieser Plan
legt fest, **wie** es umgesetzt wird. Wo er von [architecture.md](architecture.md) oder älteren ADRs
abweicht, gilt dieser Plan, bis das jeweilige Paket die Dokumente nachzieht.

Freigegeben wird immer nur ein Arbeitspaket. Danach wird angehalten, bis der Pull Request geprüft
und gemergt ist.

## Änderungen gegenüber den bisherigen Dokumenten

Die Punkte 1 und 2 stehen in [ADR-0013](adr/0013-versionen-und-reihenfolge.md). Die Punkte 3 bis 5 stehen in [ADR-0015](adr/0015-session-und-schluessel.md).

1. **Deployment vorziehen:** Reihenfolge 1–6, dann 13, dann 7–12. Die App ist so früh im Alltag nutzbar, und Deployment-Probleme zeigen sich früh. WP6 bleibt davor, damit nichts ohne XSS-Schutz und CSP online geht.
2. **Versionen festlegen:** TypeScript **6.0.x** (`typescript-eslint` unterstützt 7 noch nicht) und ESLint **10** (Version 9 ist nicht mehr unterstützt; Details in ADR-0013).
3. **Publishable Key statt Anon-Key:** Supabase stellt `anon` und `service_role` Anfang 2027 ein. Variablen: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`; nur für Tests und Seeds `SUPABASE_SECRET_KEY`.
4. **`getClaims()` statt `getUser()`:** Supabase empfiehlt es inzwischen zum Schutz von Seiten und Daten; es prüft die Token-Signatur. `getSession()` bleibt als Vertrauensbasis tabu.
5. **Kein Browser-Client:** Alle Zugriffe laufen über den Server. Damit können die Session-Cookies `HttpOnly` sein. Ein Test in WP3 bestätigt das.
6. **Kein `/notes/new`:** Eine Seite, die beim Aufruf schreibt, könnte durch Prefetching leere Notizen erzeugen. Stattdessen legt ein Button per Server Action an und leitet weiter.
7. **Explizite Datenbankrechte:** Jede Migration entzieht `anon` und `authenticated` alle Rechte und vergibt nur die nötigen an `authenticated`, zusätzlich zu RLS.

## Durchgehende Regeln

- Ein Branch `wp/NN-…` und ein PR pro Paket, Conventional Commits, Roadmap-Status im selben PR.
- Fertig heißt: Abnahmekriterien der Roadmap erfüllt, `lint`, `typecheck`, `test`, `test:integration`, `test:e2e` grün, lokal und in CI (jeweils ab dem Paket, das sie einführt).
- Jede Server Action: Zod → `requireUser()` → Service → Revalidierung → `Result`. Gemeinsame Bausteine in `src/lib/result.ts` und `src/lib/auth.ts`.
- Services bekommen den Supabase-Client als Parameter und importieren kein Next.js.

## Arbeitspakete

### WP1: Projekt-Setup und CI (umgesetzt)

- Next.js 16 im Scratchpad erzeugen und übernehmen, weil `create-next-app` einen Ordner mit vorhandenem README ablehnt. README und `.gitignore` bleiben erhalten.
- `tsconfig.json`: `strict`, `noUncheckedIndexedAccess`. shadcn/ui mit `button` und `input`.
- `.gitattributes` mit `eol=lf` (Git wandelt hier sonst Zeilenenden um, und Prettier meldet Fehler); `.nvmrc`.
- `vitest.config.ts` mit Projekten `unit` (Node) und `component` (jsdom); `integration` folgt in WP2. `playwright.config.ts` testet den Production-Build.
- `src/lib/env.ts` mit Unit-Test, `.env.example`.
- `.github/workflows/ci.yml`: nur Leserechte, `npm ci`, dann alle Prüfungen.
- **Abnahme:** alle Skripte lokal und in CI grün. Danach aktivierst du den Branch-Schutz mit dem CI-Job als Pflichtprüfung.

### WP2: Lokales Supabase, Schema, RLS (umgesetzt)

- Supabase CLI als Dev-Abhängigkeit, `supabase/config.jsonc` (Standardformat ab CLI 3, statt `config.toml`) mit `auth.enable_signup = false` und `auth.minimum_password_length = 12`. Nicht benötigte Dienste (Realtime, Storage, Edge Functions, Analytics, Mail) sind aus.
- Migration `notes` nach `architecture.md`, ergänzt um:
  - generierte Spalte `excerpt` (erste 200 Zeichen), damit die Liste keine vollständigen Inhalte lädt
  - `unique (id, user_id)` als Ziel für zusammengesetzte Fremdschlüssel in WP7
  - Trigger erhöht `version` und `updated_at` nur bei Änderung von Titel oder Inhalt; Anpinnen verändert also weder Sortierung noch Version
  - `search_vector` und Suchindizes kommen erst in WP8
- `scripts/seed.ts` statt `seed.sql`: legt Testnutzer über die Admin-API an, Passwörter aus `.env.local` oder zufällig. Läuft nur gegen `localhost`. So landen keine Passwörter im öffentlichen Repository.
- `src/lib/database.types.ts` generieren; CI bricht bei Abweichung ab.
- **Abnahme:** RLS-Tests mit zwei Nutzern und ohne Anmeldung, für Lesen, Anlegen, Ändern und Löschen.

### WP3: Authentifizierung (umgesetzt)

- `src/lib/supabase/{server,proxy}.ts`, `src/proxy.ts` (Session-Refresh, Weiterleitung), `src/lib/auth.ts` (`requireUser`).
- Der Proxy ist nur Komfort: Jede Seite und jede Action prüft die Anmeldung selbst.
- `src/app/login/`, Logout-Action, geschütztes Layout `src/app/(app)/`. Einheitliche Fehlermeldung, die nicht verrät, ob ein Konto existiert.
- **Abnahme:** E2E für Weiterleitung, Login, falsches Passwort, Logout; Registrierung scheitert; Cookies sind `HttpOnly`.

### WP4: Notes-Datenschicht (umgesetzt)

- `src/features/notes/{schema,service,queries,actions}.ts` mit allen Funktionen der Roadmap.
- Update mit `where id = ? and version = ?`; bei 0 Zeilen unterscheidet der Service „Konflikt“ und „nicht gefunden“.
- Liste in Seiten zu 50 Einträgen, angepinnte zuerst, ohne `content`.
- **Abnahme:** Unit- und Integrationstests für alle Funktionen, inkl. Konflikt und Größenlimit (256 KB in Byte, auch bei Umlauten).

### WP5: Notes-UI (umgesetzt)

- `AppShell`, `NoteList`, `NoteEditor` (Textarea, Speichern-Button), Löschdialog, Leer-, Lade- und Fehlerzustände; mobil mit einklappbarer Sidebar.
- Client-Komponenten rufen Server Actions über `attemptAction()` auf. Sonst ersetzt ein Verbindungsfehler die Seite durch die Fehlerseite, und ungespeicherter Text geht verloren.
- Löschen leitet in der Action selbst weiter (`deleteOpenNoteAction`), damit die Seite der gelöschten Notiz nicht kurz „Nicht gefunden“ zeigt.
- **Abnahme:** E2E Anlegen → Liste → Bearbeiten → Löschen, einmal in Desktop- und einmal in Mobilgröße.

### WP6: Sicheres Markdown

- `src/components/markdown-view.tsx`: `react-markdown` + `remark-gfm` → `rehype-sanitize` → Shiki. Das Highlighting läuft **nach** dem Sanitizing, sonst würden seine Styles entfernt.
- Shiki mit JavaScript-Regex-Engine und begrenzter Sprachauswahl, damit die Vorschau im Browser kein WebAssembly in der CSP braucht.
- CSP mit Nonce in `src/proxy.ts`. Inline-Styles nur als Attribut (`style-src-attr`), weil Shiki sie nutzt. Externe Bilder sind blockiert, denn sie könnten das Öffnen einer Notiz nach außen melden.
- **Abnahme:** XSS-Unit-Tests; E2E ohne CSP-Verstöße in der Konsole.

### WP13 (vorgezogen): Deployment

- Supabase-Projekte `staging` und `production` in Frankfurt, Vercel-Funktionen in `fra1`, Umgebungsvariablen je Umgebung.
- `.github/workflows/migrate.yml`: manuell gestartet, erst Staging, dann Produktion mit Freigabe. Seeds laufen nie in der Cloud.
- Kontrolle, dass beide Cloud-Projekte asymmetrische Signaturschlüssel verwenden (ADR-0015).
- Kontrolle, dass die Registrierung auch in beiden Cloud-Projekten aus ist. Das ist eine eigene Einstellung und kommt nicht automatisch aus `config.jsonc`.
- **Abnahme:** Smoke-Test gegen Staging; Login in Produktion; Registrierung scheitert.
- **Hinweis:** Bis WP12 gibt es keinen Export. Bis dahin sichern wir Produktion vor jeder Migration mit `supabase db dump`, außerhalb des Repositorys.

### WP7: Tags

- Migration `tags`, `note_tags`. Zusammengesetzte Fremdschlüssel `(note_id, user_id)` und `(tag_id, user_id)` verhindern Verknüpfungen mit fremden Daten schon im Schema, nicht nur per Policy.
- `src/features/tags/`, `TagInput`, Filter `?tag=`, Umbenennen (verständlicher Fehler bei vorhandenem Namen), Löschen.
- **Abnahme:** RLS- und Verknüpfungstests, Unit-Tests für die Normalisierung, E2E Taggen und Filtern.

### WP8: Volltextsuche

- Migration mit `search_vector`, Indizes, `pg_trgm` und `search_notes()` (`security invoker`, fester `search_path`).
- `ts_headline` maskiert kein HTML. Die Funktion liefert daher neutrale Markierungszeichen, und React rendert die Treffer als Text mit `<mark>`.
- **Abnahme:** Ranking, Präfix, Tippfehler im Titel, keine fremden oder gelöschten Notizen, HTML in Notizen bleibt Text, Notiz in Maximalgröße speicherbar, p95 unter 200 ms bei 5.000 Notizen.

### WP9: Autosave und Konflikte

- Statuslogik als reiner Reducer `src/features/notes/autosave.ts`. Es läuft immer nur ein Speichervorgang; Eingaben währenddessen werden danach gespeichert, sonst meldet der Editor Konflikte mit sich selbst.
- Bei einem Konflikt bleibt der eigene Text erhalten, mit der Wahl „Neu laden“ oder „Meine Version speichern“.
- **Abnahme:** Reducer-Tests; E2E mit zwei Browser-Kontexten.

### WP10: Papierkorb, Archiv, Anpinnen

- `/trash`, `?view=archived`, Pin-Schalter. Endgültiges Löschen nur aus dem Papierkorb und mit Bestätigung.
- **Abnahme:** E2E je Ablauf.

### WP11: Command Palette

- shadcn `command` (cmdk) auf Basis der Suche aus WP8. Kürzel, die nicht mit dem Browser kollidieren (Strg+N ist dort belegt).
- **Abnahme:** Komponententest; E2E nur per Tastatur.

### WP12: Export

- `src/app/api/export/route.ts` streamt ein ZIP (`fflate`), Frontmatter über `yaml`. Notizen seitenweise laden, weil die Supabase-API standardmäßig höchstens 1.000 Zeilen liefert.
- Dateinamen für Windows bereinigen, Duplikate eindeutig machen.
- **Abnahme:** Integrationstest mit mehr als 1.000 Notizen, Sonderzeichen und gleichen Titeln; nur eigene Daten.

## Meilensteine

| Meilenstein           | Pakete  | Ergebnis                                       |
| --------------------- | ------- | ---------------------------------------------- |
| M1 Fundament          | 1–3     | Login funktioniert, Datentrennung ist getestet |
| M2 Nutzbar und online | 4–6, 13 | Notizen mit Markdown unter eigener URL         |
| M3 Wiederfinden       | 7, 8    | Tags und Suche                                 |
| M4 MVP fertig         | 9–12    | Autosave, Papierkorb, Palette, Export          |

## Größte Risiken

- **Docker unter Windows:** zeigt sich in WP2. Falls es lokal nicht stabil läuft, ist CI die Referenz.
- **CSP und Next.js:** Nonces erzwingen dynamisches Rendern. Das ist hier unkritisch, weil fast alle Seiten eine Anmeldung brauchen.
- **Suchqualität ohne Wortstammbildung:** nach WP8 mit deinen echten Notizen bewerten.

## Verifikation

Pro Paket, lokal mit laufendem Docker:

1. `npm run lint`, `npm run typecheck`, `npm test`
2. `npx supabase db reset`, dann `npm run test:integration` (Migrationen laufen von null an durch)
3. `npm run build`, dann `npm run test:e2e`
4. Den neuen Ablauf zusätzlich von Hand im Browser durchgehen
5. PR öffnen, CI grün, du prüfst und mergst

Für den MVP insgesamt: jede Anforderung mit Priorität M aus `docs/requirements.md` einem bestandenen Test oder einer manuellen Prüfung zuordnen.
